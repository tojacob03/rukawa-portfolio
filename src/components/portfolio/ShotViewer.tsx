import { useEffect, useRef, type KeyboardEvent } from "react";
import { ChevronLeft, ChevronRight, X } from "lucide-react";
import { getLenis } from "@/lib/smoothScroll";

export interface Shot {
  src: string;
  alt: string;
  /** Where a picture wider than the screen begins: at its left edge (tables, text) or in the middle. */
  start: "left" | "middle";
}

interface Props {
  shots: Shot[];
  /** The open picture, or null when the viewer is closed. */
  index: number | null;
  onIndex: (index: number | null) => void;
  copy: { close: string; previous: string; next: string };
}

const BUTTON =
  "inline-flex h-11 w-11 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-muted hover:text-foreground";

/**
 * A case study's screenshots in full size. The native dialog brings the focus trap, Escape and the
 * way back to the picture that was tapped. On a wide screen the picture fits the window; on a phone
 * it stays wide enough to read and is moved with the finger, starting where the picture says.
 */
const ShotViewer = ({ shots, index, onIndex, copy }: Props) => {
  const dialog = useRef<HTMLDialogElement>(null);
  const area = useRef<HTMLDivElement>(null);
  const open = index !== null;

  useEffect(() => {
    const el = dialog.current;
    if (!el || !open) return;
    if (!el.open) el.showModal();
    // The page behind must not scroll along, neither natively nor through Lenis.
    const root = document.documentElement;
    const before = root.style.overflow;
    root.style.overflow = "hidden";
    getLenis()?.stop();
    return () => {
      if (el.open) el.close();
      root.style.overflow = before;
      getLenis()?.start();
    };
  }, [open]);

  const place = (start: Shot["start"]) => {
    const el = area.current;
    if (el) el.scrollTo({ left: start === "left" ? 0 : (el.scrollWidth - el.clientWidth) / 2, top: 0, behavior: "instant" });
  };

  const step = (by: number) => {
    if (index !== null) onIndex((index + by + shots.length) % shots.length);
  };

  const onKeyDown = (e: KeyboardEvent) => {
    if (shots.length < 2) return;
    // With the picture itself focused on a small screen, the arrow keys move it.
    const el = area.current;
    if (el && e.target === el && el.scrollWidth > el.clientWidth) return;
    if (e.key === "ArrowLeft") step(-1);
    else if (e.key === "ArrowRight") step(1);
    else return;
    e.preventDefault();
  };

  const shot = index === null ? null : shots[index];

  return (
    <dialog
      ref={dialog}
      aria-label={shot?.alt}
      onClose={() => onIndex(null)}
      onKeyDown={onKeyDown}
      data-lenis-prevent
      className="m-0 h-dvh max-h-none w-screen max-w-none flex-col bg-background p-0 text-foreground open:flex motion-safe:open:animate-in motion-safe:open:fade-in"
    >
      {shot && index !== null && (
        <>
          <div className="flex items-center justify-end gap-1 px-3 py-2 sm:px-5">
            {shots.length > 1 && (
              <>
                <span className="tabular-stat mr-auto pl-2 text-sm text-muted-foreground" aria-live="polite">
                  {index + 1} / {shots.length}
                </span>
                <button type="button" className={BUTTON} onClick={() => step(-1)} aria-label={copy.previous}>
                  <ChevronLeft className="h-5 w-5" aria-hidden="true" />
                </button>
                <button type="button" className={BUTTON} onClick={() => step(1)} aria-label={copy.next}>
                  <ChevronRight className="h-5 w-5" aria-hidden="true" />
                </button>
              </>
            )}
            <button type="button" className={BUTTON} onClick={() => onIndex(null)} aria-label={copy.close}>
              <X className="h-5 w-5" aria-hidden="true" />
            </button>
          </div>
          <div
            ref={area}
            tabIndex={0}
            className="case-viewer min-h-0 flex-1 overflow-auto overscroll-contain"
            onClick={(e) => e.target === e.currentTarget && onIndex(null)}
          >
            <img key={shot.src} src={shot.src} alt={shot.alt} onLoad={() => place(shot.start)} />
          </div>
          <p className="case-viewer-caption mx-auto max-w-4xl px-5 py-3 text-center text-xs leading-relaxed text-muted-foreground sm:text-sm" aria-hidden="true">
            {shot.alt}
          </p>
        </>
      )}
    </dialog>
  );
};

export default ShotViewer;
