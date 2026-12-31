
import { useState } from 'react';
import { Menu, X, ArrowUpRight } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';

interface NavbarProps {
  onStartBooth: () => void;
}

const NAV_LINKS = [
  { label: 'How it works', href: '#how-it-works' },
  { label: 'Templates', href: '#templates' },
  { label: 'The Ritual', href: '#closing' },
];

export function Navbar({ onStartBooth }: NavbarProps) {
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleLinkClick = () => {
    setMobileOpen(false);
  };

  return (
    <header className="sticky top-0 z-40 border-b border-parchment bg-ivory/95 backdrop-blur-sm">
      <nav
        aria-label="Primary navigation"
        className="mx-auto flex max-w-7xl items-center justify-between px-5 py-4 md:px-10 md:py-5"
      >
        {/* Brand */}
        <a
          href="/"
          aria-label="JAÉBOOTH home"
          className="group flex flex-col text-charcoal focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-tomato"
        >
          <span className="font-sans text-[1.65rem] font-black leading-none tracking-[-0.085em] md:text-[1.9rem]">
            JAÉ<span className="text-tomato">BOOTH</span>
            <sup className="ml-0.5 align-top text-[9px] tracking-normal">®</sup>
          </span>

          <span className="mt-1.5 font-mono text-[8px] font-medium uppercase tracking-[0.19em] text-stone md:text-[9px]">
            Analog photo experience
          </span>
        </a>

        {/* Desktop navigation */}
        <div className="hidden items-center gap-9 md:flex">
          <ul className="flex items-center gap-8">
            {NAV_LINKS.map((link) => (
              <li key={link.href}>
                <a
                  href={link.href}
                  className="relative text-[11px] font-bold uppercase tracking-[0.12em] text-charcoal-muted transition-colors duration-200 hover:text-tomato focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-tomato"
                >
                  {link.label}
                </a>
              </li>
            ))}
          </ul>

          <button
            type="button"
            onClick={onStartBooth}
            className="group inline-flex cursor-pointer items-center gap-3 border border-tomato bg-tomato px-5 py-3 text-[11px] font-bold uppercase tracking-[0.12em] text-ivory transition-all duration-200 hover:-translate-y-0.5 hover:bg-burgundy-deep focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-tomato"
          >
            <span>Start a Booth</span>
            <ArrowUpRight
              className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
              aria-hidden="true"
            />
          </button>
        </div>

        {/* Mobile menu button */}
        <button
          type="button"
          onClick={() => setMobileOpen((prev) => !prev)}
          aria-expanded={mobileOpen}
          aria-controls="mobile-nav-menu"
          aria-label={
            mobileOpen ? 'Close navigation menu' : 'Open navigation menu'
          }
          className="inline-flex cursor-pointer items-center justify-center border border-parchment p-2.5 text-charcoal transition-colors hover:border-tomato hover:text-tomato focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-tomato md:hidden"
        >
          {mobileOpen ? (
            <X className="h-5 w-5" aria-hidden="true" />
          ) : (
            <Menu className="h-5 w-5" aria-hidden="true" />
          )}
        </button>
      </nav>

      {/* Mobile navigation */}
      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            id="mobile-nav-menu"
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.22, ease: 'easeOut' }}
            className="overflow-hidden border-t border-parchment bg-ivory md:hidden"
          >
            <div className="flex flex-col gap-1 px-5 py-5">
              <div className="mb-3 flex items-center justify-between">
                <span className="font-mono text-[9px] uppercase tracking-[0.2em] text-stone">
                  Explore JAÉBOOTH
                </span>
                <span className="font-mono text-[9px] text-tomato">
                  VOL. 01
                </span>
              </div>

              {NAV_LINKS.map((link, index) => (
                <a
                  key={link.href}
                  href={link.href}
                  onClick={handleLinkClick}
                  className="flex items-center justify-between border-b border-parchment/70 py-3.5 font-serif text-xl text-charcoal transition-colors hover:text-tomato"
                >
                  <span>{link.label}</span>
                  <span className="font-mono text-[9px] text-stone">
                    0{index + 1}
                  </span>
                </a>
              ))}

              <button
                type="button"
                onClick={() => {
                  setMobileOpen(false);
                  onStartBooth();
                }}
                className="mt-5 inline-flex w-full cursor-pointer items-center justify-center gap-2 bg-tomato px-5 py-3.5 text-[11px] font-bold uppercase tracking-[0.12em] text-ivory transition-colors hover:bg-burgundy-deep focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-tomato"
              >
                <span>Start a Booth</span>
                <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}
