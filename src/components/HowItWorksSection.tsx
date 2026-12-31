
import { motion } from 'motion/react';
import { ArrowDown, Sparkles } from 'lucide-react';
import editorialStill from '../assets/editorial-still.jpg';
import { RITUAL_STEPS } from '../data/landingData';

export function HowItWorksSection() {
  return (
    <section
      id="how-it-works"
      className="relative overflow-hidden border-b border-parchment bg-cream/55 py-20 md:py-28"
    >
      <div className="mx-auto max-w-7xl px-5 md:px-10">
        {/* Section heading */}
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.3 }}
          transition={{ duration: 0.6 }}
          className="mb-12 flex flex-col justify-between gap-6 md:mb-16 md:flex-row md:items-end"
        >
          <div>
            <div className="flex items-center gap-3 font-mono text-[10px] uppercase tracking-[0.22em] text-tomato">
              <span className="h-px w-7 bg-tomato" />
              <span>Behind the memories · 002</span>
            </div>

            <h2 className="mt-5 font-sans text-4xl font-black uppercase leading-[0.95] tracking-[-0.06em] text-charcoal sm:text-5xl md:text-6xl">
              The photo
              <span className="block font-serif font-normal italic normal-case tracking-[-0.04em] text-tomato">
                ritual.
              </span>
            </h2>
          </div>

          <p className="max-w-sm text-sm leading-relaxed text-charcoal-muted md:pb-2 md:text-base">
            No complicated setup. Just a little time, a little creativity,
            and a moment you will want to keep.
          </p>
        </motion.div>

        <div className="grid gap-12 lg:grid-cols-12 lg:items-start lg:gap-12">
          {/* Editorial still-life */}
          <motion.div
            initial={{ opacity: 0, y: 18, rotate: -2 }}
            whileInView={{ opacity: 1, y: 0, rotate: -2 }}
            viewport={{ once: true, amount: 0.25 }}
            transition={{
              duration: 0.65,
              ease: [0.22, 1, 0.36, 1],
            }}
            className="relative lg:col-span-5"
          >
            <div className="absolute -left-3 -top-4 z-10 bg-tomato px-3 py-2 font-mono text-[9px] font-bold uppercase tracking-[0.14em] text-ivory">
              A moment in time
            </div>

            <figure className="border border-parchment bg-ivory p-3 shadow-sm sm:p-4">
              <div className="aspect-[4/5] overflow-hidden bg-parchment">
                <img
                  src={editorialStill}
                  alt="Analog photobooth keepsake and warm editorial still life"
                  className="h-full w-full object-cover object-center transition-transform duration-700 hover:scale-[1.03]"
                />
              </div>

              <figcaption className="mt-4 flex items-center justify-between gap-2 font-mono text-[9px] uppercase tracking-[0.13em] text-stone sm:text-[10px]">
                <span>Archival Keepsake · No. 04</span>
                <span>35 MM</span>
              </figcaption>
            </figure>

            <div className="mt-6 flex items-center justify-between border-t border-parchment pt-4">
              <span className="font-mono text-[9px] uppercase tracking-[0.16em] text-stone">
                Made to be remembered
              </span>
              <Sparkles className="h-4 w-4 text-tomato" />
            </div>
          </motion.div>

          {/* Ritual steps */}
          <div className="lg:col-span-7 lg:pt-2">
            <div className="mb-5 flex items-center justify-between">
              <span className="font-mono text-[9px] uppercase tracking-[0.18em] text-stone">
                From first click to final print
              </span>
              <span className="font-mono text-[9px] text-tomato">
                03 STEPS
              </span>
            </div>

            <div className="divide-y divide-parchment border-y border-parchment">
              {RITUAL_STEPS.map((step, index) => (
                <motion.article
                  key={step.number}
                  initial={{ opacity: 0, y: 16 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.25 }}
                  transition={{
                    duration: 0.55,
                    delay: index * 0.08,
                    ease: [0.22, 1, 0.36, 1],
                  }}
                  className="group grid gap-4 py-8 sm:grid-cols-12 sm:gap-6 md:py-10"
                >
                  <div className="flex items-start justify-between sm:col-span-2 sm:block">
                    <span className="font-serif text-4xl italic text-tomato transition-colors group-hover:text-burgundy md:text-5xl">
                      {step.number}
                    </span>

                    <span className="font-mono text-[9px] uppercase tracking-[0.12em] text-stone sm:hidden">
                      Frame {step.number}
                    </span>
                  </div>

                  <div className="sm:col-span-10">
                    <div className="flex flex-wrap items-baseline justify-between gap-2">
                      <h3 className="font-sans text-2xl font-black uppercase tracking-[-0.04em] text-charcoal md:text-[1.75rem]">
                        {step.title}
                      </h3>

                      <span className="font-mono text-[9px] uppercase tracking-[0.15em] text-stone">
                        {step.subtitle}
                      </span>
                    </div>

                    <p className="mt-3 max-w-xl text-sm leading-relaxed text-charcoal-muted md:text-base">
                      {step.description}
                    </p>

                    <div className="mt-5 flex items-center gap-2">
                      <span className="h-px w-5 bg-tomato" />
                      <p className="font-mono text-[9px] uppercase tracking-[0.16em] text-tomato">
                        {step.detail}
                      </p>
                    </div>
                  </div>
                </motion.article>
              ))}
            </div>

            <div className="mt-6 flex items-center justify-between">
              <span className="font-mono text-[9px] uppercase tracking-[0.15em] text-stone">
                Take your time. Make it yours.
              </span>
              <ArrowDown className="h-4 w-4 text-tomato" />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
