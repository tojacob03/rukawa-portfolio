import { Link } from "react-router-dom";
import Terminal from "@/components/portfolio/Terminal";
import { useToast } from "@/hooks/use-toast";

const Footer = () => {
  const currentYear = new Date().getFullYear();
  const { toast } = useToast();

  const handleCopyDiscord = async (username: string) => {
    try {
      await navigator.clipboard.writeText(username);
      toast({
        title: "Copied",
        description: `Discord username "${username}" copied to clipboard.`,
      });
    } catch {
      toast({
        title: "Couldn't copy",
        description: `Copy it manually: ${username}`,
        variant: "destructive",
      });
    }
  };

  return (
    <footer className="border-t border-border/60 px-5 py-12 sm:px-6">
      <div className="mx-auto max-w-7xl">
        <div className="flex flex-col gap-8 md:flex-row md:items-end md:justify-between">
          <div>
            <p className="text-lg font-semibold text-foreground">Rukawa</p>
            <p className="text-sm text-muted-foreground">Till Oscar Jacob, esports analyst. Open for LoL and Brawl Stars teams in 2027.</p>
          </div>
          {/* Links get a 44px tap area; the padding reaches into the gaps. */}
          <nav aria-label="Elsewhere" className="flex flex-wrap gap-x-6 text-sm">
            <a href="mailto:till@rukawaanalytics.com" className="-mx-3 inline-flex min-h-11 items-center px-3 text-muted-foreground transition-colors hover:text-clash-gold">
              Email
            </a>
            <a
              href="https://www.linkedin.com/in/till-oscar-jacob-846403358"
              rel="noopener noreferrer"
              className="-mx-3 inline-flex min-h-11 items-center px-3 text-muted-foreground transition-colors hover:text-clash-gold"
            >
              LinkedIn
            </a>
            <a
              href="https://twitter.com/RukawaAnalyst"
              rel="noopener noreferrer"
              className="-mx-3 inline-flex min-h-11 items-center px-3 text-muted-foreground transition-colors hover:text-clash-gold"
            >
              X
            </a>
            <button
              type="button"
              onClick={() => handleCopyDiscord("rukawa03")}
              className="-mx-3 inline-flex min-h-11 items-center px-3 text-muted-foreground transition-colors hover:text-clash-gold"
              title="Copy Discord username"
            >
              Discord
            </button>
            <a
              href="https://github.com/tojacob03/rukawa-portfolio"
              rel="noopener noreferrer"
              className="-mx-3 inline-flex min-h-11 items-center px-3 text-muted-foreground transition-colors hover:text-clash-gold"
            >
              Source
            </a>
          </nav>
        </div>

        <div className="mt-8 pt-6 border-t border-border/40 space-y-2 text-center md:text-left">
          <p className="text-xs text-muted-foreground">
            Languages: German (native), English C2, Spanish B1, Russian A2, Arabic A2
          </p>
          <p className="text-xs leading-relaxed text-muted-foreground">
            This material is unofficial and is not endorsed by Supercell. For more information see{" "}
            <a
              href="https://www.supercell.com/fan-content-policy"
              className="underline underline-offset-2 hover:text-foreground"
              target="_blank"
              rel="noopener noreferrer"
            >
              Supercell&apos;s Fan Content Policy
            </a>
            .
          </p>
          <p className="flex flex-wrap justify-center gap-x-4 gap-y-1 text-xs text-muted-foreground md:justify-start">
            <span>© {currentYear} Till Oscar Jacob</span>
            <Link to="/impressum" className="underline underline-offset-2 hover:text-foreground">
              Impressum
            </Link>
            <Link to="/datenschutz" className="underline underline-offset-2 hover:text-foreground">
              Datenschutz / Privacy
            </Link>
          </p>
        </div>

        <Terminal />
      </div>
    </footer>
  );
};

export default Footer;
