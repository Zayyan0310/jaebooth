
import { ArrowRight, ArrowDown, Sparkles } from 'lucide-react';
import { motion } from 'motion/react';
import heroFrameA from '../assets/hero-frame-a.jpg';
import heroFrameB from '../assets/hero-frame-b.jpg';

interface HeroSectionProps {
  onStartBooth: () => void;
}

export function HeroSection({ onStartBooth }: HeroSectionProps) {
  return (
    <section className="relative overflow-hidden border-b border-parchment bg-ivory">
      <div className="mx-auto max-w-7xl px-5 pb-20 pt-14 md:px-10 md:pb-28 md:pt-20">
        <div className="grid items-center gap-14 lg:grid-cols-12 lg:gap-10">
          {/* Editorial headline */}
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
            className="lg:col-span-5"
          >
            <div className="flex items-center gap-3 font-mono text-[10px] uppercase tracking-[0.2em] text-tomato md:text-[11px]">
              <span
                className="inline-block h-px w-7 bg-tomato"
                aria-hidden="true"
              />
              <span>Independent Photo Studio · Est. 2026</span>
            </div>

            <h1 className="mt-7 font-sans text-[3.6rem] font-black uppercase leading-[0.88] tracking-[-0.075em] text-charcoal sm:text-7xl lg:text-[5.4rem]">
              Not just
              <br />
              a picture.
              <br />
              <span className="text-tomato">A little</span>
              <br />
              <span className="font-serif font-normal italic normal-case tracking-[-0.055em]">
                memory.
              </span>
            </h1>

            <p className="mt-7 max-w-md text-base leading-relaxed text-charcoal-muted md:text-[1.0625rem]">
              Your own little photo booth, wherever you are. Capture the
              spontaneous, the silly, and the moments worth keeping — together
              or on your own.
            </p>

            <div className="mt-9 flex flex-wrap items-center gap-5">
              <button
                type="button"
                onClick={onStartBooth}
                className="group inline-flex cursor-pointer items-center gap-3 bg-tomato px-7 py-4 text-[11px] font-bold uppercase tracking-[0.13em] text-ivory transition-all duration-200 hover:-translate-y-0.5 hover:bg-burgundy-deep focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-tomato"
              >
                <span>Enter the Booth</span>
                <ArrowRight
                  className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-1"
                  aria-hidden="true"
                />
              </button>

              <a
                href="#templates"
                className="inline-flex items-center gap-2 border-b border-charcoal/30 pb-1 text-xs font-bold uppercase tracking-[0.1em] text-charcoal transition-colors hover:border-tomato hover:text-tomato"
              >
                <span>Explore Templates</span>
                <ArrowDown className="h-3.5 w-3.5" aria-hidden="true" />
              </a>
            </div>

            {/* Studio details */}
            <div className="mt-12 grid max-w-sm grid-cols-2 gap-6 border-t border-parchment pt-6">
              <div>
                <span className="font-mono text-[9px] uppercase tracking-[0.18em] text-stone">
                  The experience
                </span>
                <p className="mt-2 font-serif text-lg text-charcoal">
                  Digital Photobooth
                </p>
              </div>

              <div>
                <span className="font-mono text-[9px] uppercase tracking-[0.18em] text-stone">
                  The memories
                </span>
                <p className="mt-2 font-serif text-lg text-charcoal">
                  Made to Keep
                </p>
              </div>
            </div>
          </motion.div>

          {/* Analog photo composition */}
          <div className="lg:col-span-7">
            <div className="relative mx-auto max-w-2xl">
              {/* Decorative studio stamp */}
              <div className="absolute -right-1 -top-7 z-10 flex h-[76px] w-[76px] rotate-12 flex-col items-center justify-center rounded-full border border-tomato text-tomato sm:-right-3 sm:-top-5 sm:h-[94px] sm:w-[94px]">
                <Sparkles className="mb-1 h-4 w-4" aria-hidden="true" />
                <span className="font-mono text-[8px] font-bold uppercase tracking-[0.12em]">
                  Keep it
                </span>
                <span className="font-mono text-[8px] font-bold uppercase tracking-[0.12em]">
                  Forever
                </span>
              </div>

              <div className="relative grid grid-cols-12 items-start gap-3 sm:gap-6">
                {/* Photo A */}
                <motion.figure
                  initial={{ opacity: 0, y: 22, rotate: -3 }}
                  animate={{ opacity: 1, y: 0, rotate: -3 }}
                  transition={{
                    duration: 0.75,
                    delay: 0.08,
                    ease: [0.22, 1, 0.36, 1],
                  }}
                  className="col-span-7 border border-parchment bg-cream p-2.5 shadow-sm sm:p-3.5"
                >
                  <div className="aspect-[3/4] overflow-hidden bg-parchment">
                    <img
                      src={heroFrameA}
                      alt="Warm analog-style portrait by a sunlit window"
                      className="h-full w-full object-cover object-center transition-transform duration-700 hover:scale-[1.04]"
                    />
                  </div>

                  <figcaption className="mt-3 flex items-center justify-between gap-1 font-mono text-[8px] uppercase tracking-[0.12em] text-stone sm:text-[10px]">
                    <span>Memory No. 001</span>
                    <span>35 MM</span>
                  </figcaption>
                </motion.figure>

                {/* Photo B */}
                <motion.figure
                  initial={{ opacity: 0, y: 28, rotate: 3 }}
                  animate={{ opacity: 1, y: 0, rotate: 3 }}
                  transition={{
                    duration: 0.75,
                    delay: 0.2,
                    ease: [0.22, 1, 0.36, 1],
                  }}
                  className="col-span-5 mt-14 border border-parchment bg-cream p-2 shadow-sm sm:mt-20 sm:p-3"
                >
                  <div className="aspect-[3/4] overflow-hidden bg-parchment">
                    <img
                      src={heroFrameB}
                      alt="Warm analog-style portrait in evening lamplight"
                      className="h-full w-full object-cover object-center transition-transform duration-700 hover:scale-[1.04]"
                    />
                  </div>

                  <figcaption className="mt-2.5 flex flex-col gap-0.5 font-mono text-[8px] uppercase tracking-[0.1em] text-stone sm:text-[10px]">
                    <span>Memory No. 002</span>
                    <span>Captured together</span>
                  </figcaption>
                </motion.figure>
              </div>

              {/* Film note */}
              <div className="mt-7 flex items-center justify-between border-t border-parchment pt-4">
                <span className="font-mono text-[9px] uppercase tracking-[0.15em] text-stone">
                  A little imperfect. A little unforgettable.
                </span>
                <span className="font-mono text-[9px] font-bold uppercase tracking-[0.15em] text-tomato">
                  JAÉBOOTH®
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
