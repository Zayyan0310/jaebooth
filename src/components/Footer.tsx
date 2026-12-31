
import { ArrowUpRight, Camera, Film } from 'lucide-react';

export function Footer() {
  return (
    <footer className="border-t border-parchment bg-charcoal text-ivory">
      <div className="mx-auto max-w-7xl px-5 py-14 md:px-10 md:py-16">
        <div className="grid gap-12 md:grid-cols-12 md:items-end">
          {/* Brand identity */}
          <div className="md:col-span-6">
            <div className="flex flex-wrap items-center gap-3">
              <Camera className="h-5 w-5 text-tomato" />

              <span className="font-sans text-3xl font-black uppercase tracking-[-0.06em] text-ivory md:text-4xl">
                JAÉBOOTH<span className="ml-1 text-sm align-top text-tomato">®</span>
              </span>
            </div>

            <p className="mt-2 font-mono text-[9px] uppercase tracking-[0.2em] text-analog-yellow">
              Analog feelings. Digital memories.
            </p>

            <p className="mt-5 max-w-md text-sm leading-relaxed text-ivory/65">
              A playful photobooth experience made for capturing little
              moments, sharing smiles, and keeping memories close.
            </p>
          </div>

          {/* Navigation */}
          <nav
            aria-label="Footer navigation"
            className="flex flex-col gap-4 md:col-span-6 md:items-end"
          >
            <span className="mb-1 font-mono text-[9px] uppercase tracking-[0.2em] text-tomato">
              Explore the experience
            </span>

            <a
              href="#how-it-works"
              className="group inline-flex items-center gap-2 text-sm text-ivory/70 transition-colors hover:text-analog-yellow"
            >
              How it works
              <ArrowUpRight className="h-3.5 w-3.5 opacity-0 transition-all group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:opacity-100" />
            </a>

            <a
              href="#templates"
              className="group inline-flex items-center gap-2 text-sm text-ivory/70 transition-colors hover:text-analog-yellow"
            >
              Print collection
              <ArrowUpRight className="h-3.5 w-3.5 opacity-0 transition-all group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:opacity-100" />
            </a>

            <a
              href="#closing"
              className="group inline-flex items-center gap-2 text-sm text-ivory/70 transition-colors hover:text-analog-yellow"
            >
              The last frame
              <ArrowUpRight className="h-3.5 w-3.5 opacity-0 transition-all group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:opacity-100" />
            </a>
          </nav>
        </div>

        {/* Film strip divider */}
        <div className="relative my-12 overflow-hidden border-y border-ivory/15 py-3">
          <div className="flex items-center justify-between gap-4">
            {Array.from({ length: 18 }, (_, index) => (
              <span
                key={index}
                className="h-2.5 w-4 shrink-0 border border-ivory/20 bg-ivory/10"
              />
            ))}
          </div>
        </div>

        {/* Bottom metadata */}
        <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3">
            <Film className="h-4 w-4 text-tomato" />

            <p className="font-mono text-[9px] uppercase tracking-[0.15em] text-ivory/50">
              35MM Digital Archive · Made to be remembered
            </p>
          </div>

          <p className="font-mono text-[9px] uppercase tracking-[0.12em] text-ivory/50">
            © {new Date().getFullYear()} JAÉBOOTH®. All memories reserved.
          </p>
        </div>
      </div>
    </footer>
  );
}
