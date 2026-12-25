import { useEffect, useRef, useState } from "react";
import { Play } from "lucide-react";
import type { CaseStudyLead } from "@/lib/caseStudyHtml";

/**
 * The tour at the top of a case study. Until it runs, a button says how long it is and a click
 * anywhere on the poster starts it; then the browser's own controls take over. The button sticks
 * to the lower edge of the window as long as the poster reaches below it, so it is on the first
 * screen of a laptop as well. Without JavaScript the prerendered page shows <video controls>.
 */
const LeadVideo = ({ lead, label }: { lead: CaseStudyLead; label: string }) => {
  const box = useRef<HTMLDivElement>(null);
  const [started, setStarted] = useState(false);

  useEffect(() => {
    const video = box.current?.querySelector("video");
    if (!video) return;
    // The native controls would put a second play button under ours.
    video.controls = false;
    const onPlay = () => {
      video.controls = true;
      setStarted(true);
    };
    video.addEventListener("play", onPlay);
    return () => video.removeEventListener("play", onPlay);
  }, []);

  const start = () => {
    const video = box.current?.querySelector("video");
    if (!video) return;
    video.controls = true;
    setStarted(true);
    // The button that had the focus is gone now; space and the arrow keys should reach the video.
    video.focus({ preventScroll: true });
    // A refused or interrupted start leaves the controls on the page to press.
    video.play().catch(() => undefined);
  };

  return (
    <figure className="case-wide mt-10">
      {/* The button has no handler of its own: its click arrives here, like one on the poster. */}
      <div className={`case-frame group relative ${started ? "" : "cursor-pointer"}`} onClick={started ? undefined : start}>
        <div ref={box} dangerouslySetInnerHTML={{ __html: lead.video }} />
        {!started && (
          <div className="pointer-events-none absolute inset-0 flex items-end p-4 sm:p-6">
            <button
              type="button"
              className="pointer-events-auto sticky bottom-4 inline-flex min-h-11 items-center gap-2.5 rounded-md bg-clash-gold px-4 text-sm font-medium text-background shadow-lg transition-transform duration-200 active:scale-100 motion-safe:group-hover:scale-[1.03] sm:bottom-6 sm:px-5 sm:text-base"
            >
              <Play className="h-4 w-4 fill-current" aria-hidden="true" />
              {label}
              {lead.length && <span className="tabular-stat">{lead.length}</span>}
            </button>
          </div>
        )}
      </div>
      {lead.caption && (
        <figcaption className="mt-3 text-sm text-muted-foreground" dangerouslySetInnerHTML={{ __html: lead.caption }} />
      )}
    </figure>
  );
};

export default LeadVideo;
