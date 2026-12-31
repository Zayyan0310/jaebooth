
import { ArrowUpRight, Camera, Star } from 'lucide-react';
import { motion } from 'motion/react';

interface ClosingSectionProps {
  onStartBooth: () => void;
}

export function ClosingSection({ onStartBooth }: ClosingSectionProps) {
  return (
    <section
      id="closing"
      className="relative overflow-hidden bg-burgundy py-24 text-ivory md:py-32"
    >
      {/* Decorative background details */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-16 -top-20 h-72 w-72 rounded-full border border-ivory/10 md:h-96 md:w-96"
      />

      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-24 -left-20 h-64 w-64 rounded-full border border-ivory/10 md:h-80 md:w-80"
      />

      <div className="relative mx-auto max-w-7xl px-5 md:px-10">
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.3 }}
          transition={{
            duration: 0.65,
            ease: [0.22, 1, 0.36, 1],
          }}
        >
          {/* Top label */}
          <div className="flex items-center justify-between border-y border-ivory/20 py-4">
            <div className="flex items-center gap-3">
              <Camera className="h-4 w-4 text-analog-yellow" />

              <span className="font-mono text-[9px] uppercase tracking-[0.2em] text-dusty-rose-soft">
                The last frame · 004
              </span>
            </div>

            <span className="font-mono text-[9px] uppercase tracking-[0.16em] text-dusty-rose-soft">
              JAÉBOOTH®
            </span>
          </div>

          <div className="grid items-center gap-12 py-12 md:py-16 lg:grid-cols-12 lg:gap-10">
            {/* Main message */}
            <div className="lg:col-span-8">
              <p className="flex items-center gap-3 font-mono text-[10px] uppercase tracking-[0.22em] text-analog-yellow">
                <span className="h-px w-8 bg-analog-yellow" />
                Shared across distance
              </p>

              <h2 className="mt-7 max-w-4xl font-sans text-5xl font-black uppercase leading-[0.92] tracking-[-0.065em] text-ivory sm:text-6xl md:text-7xl lg:text-8xl">
                Distance is
                <span className="block font-serif font-normal italic normal-case tracking-[-0.05em] text-analog-yellow">
                  just geography.
                </span>
                <span className="block">Share a frame.</span>
              </h2>

              <p className="mt-8 max-w-xl text-sm leading-relaxed text-dusty-rose-soft md:text-base">
                Whether it is morning coffee in one city or midnight across
                the ocean, keep a tangible strip of the moments you are apart.
              </p>

              <div className="mt-10">
                <button
                  type="button"
                  onClick={onStartBooth}
                  className="group inline-flex cursor-pointer items-center gap-5 bg-ivory px-6 py-4 text-sm font-bold uppercase tracking-[0.08em] text-burgundy transition-colors duration-200 hover:bg-analog-yellow focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ivory md:px-8"
                >
                  <span>Open your booth</span>

                  <ArrowUpRight
                    className="h-5 w-5 transition-transform duration-200 group-hover:-translate-y-1 group-hover:translate-x-1"
                    aria-hidden="true"
                  />
                </button>
              </div>
            </div>

            {/* Analog keepsake composition */}
            <motion.div
              initial={{ opacity: 0, rotate: 5, scale: 0.94 }}
              whileInView={{ opacity: 1, rotate: 3, scale: 1 }}
              viewport={{ once: true, amount: 0.3 }}
              transition={{
                duration: 0.8,
                delay: 0.15,
                ease: [0.22, 1, 0.36, 1],
              }}
              className="relative mx-auto w-full max-w-[280px] lg:col-span-4"
            >
              <div className="absolute -right-3 -top-5 z-10 flex h-12 w-12 items-center justify-center rounded-full bg-analog-yellow text-burgundy shadow-lg">
                <Star className="h-5 w-5 fill-current" />
              </div>

              <div className="border border-charcoal/10 bg-ivory p-3 shadow-[0_20px_50px_rgba(0,0,0,0.22)] sm:p-4">
                <div className="grid grid-cols-2 gap-2">
                  <div className="aspect-[3/4] overflow-hidden bg-parchment">
                    <div className="flex h-full items-end bg-dusty-blue/30 p-2">
                      <span className="font-mono text-[8px] uppercase tracking-[0.12em] text-charcoal">
                        FRAME 01
                      </span>
                    </div>
                  </div>

                  <div className="aspect-[3/4] overflow-hidden bg-parchment">
                    <div className="flex h-full items-end bg-analog-yellow/50 p-2">
                      <span className="font-mono text-[8px] uppercase tracking-[0.12em] text-charcoal">
                        FRAME 02
                      </span>
                    </div>
                  </div>

                  <div className="aspect-[3/4] overflow-hidden bg-parchment">
                    <div className="flex h-full items-end bg-film-green/40 p-2">
                      <span className="font-mono text-[8px] uppercase tracking-[0.12em] text-charcoal">
                        FRAME 03
                      </span>
                    </div>
                  </div>

                  <div className="aspect-[3/4] overflow-hidden bg-parchment">
                    <div className="flex h-full items-end bg-tomato/30 p-2">
                      <span className="font-mono text-[8px] uppercase tracking-[0.12em] text-charcoal">
                        FRAME 04
                      </span>
                    </div>
                  </div>
                </div>

                <div className="mt-4 flex items-end justify-between border-t border-parchment pt-3">
                  <div>
                    <p className="font-sans text-xl font-black uppercase tracking-[-0.05em] text-charcoal">
                      JAÉBOOTH
                    </p>

                    <p className="mt-1 font-mono text-[8px] uppercase tracking-[0.14em] text-stone">
                      A little memory
                    </p>
                  </div>

                  <span className="font-mono text-[8px] uppercase tracking-[0.12em] text-tomato">
                    35 MM
                  </span>
                </div>
              </div>

              <p className="mt-5 text-center font-mono text-[9px] uppercase tracking-[0.18em] text-dusty-rose-soft">
                Keep the moment. Keep each other.
              </p>
            </motion.div>
          </div>

          {/* Bottom signature */}
          <div className="flex flex-col justify-between gap-3 border-t border-ivory/20 pt-5 sm:flex-row sm:items-center">
            <span className="font-mono text-[9px] uppercase tracking-[0.16em] text-dusty-rose-soft">
              Not just a picture. It's a little memory.
            </span>

            <span className="font-mono text-[9px] uppercase tracking-[0.16em] text-analog-yellow">
              End of roll · 004
            </span>
          </div>
        </motion.div>
      </div>
    </section>
  );
}
