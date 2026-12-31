
import { AnimatePresence, motion } from 'motion/react';
import { ArrowUpRight, Check, Film } from 'lucide-react';

import heroFrameA from '../assets/hero-frame-a.jpg';
import heroFrameB from '../assets/hero-frame-b.jpg';
import stripMoment1 from '../assets/strip-moment-1.jpg';
import editorialStill from '../assets/editorial-still.jpg';

import type { PhotoboothTemplate } from '../types/template';

interface TemplateShowcaseSectionProps {
  templates: PhotoboothTemplate[];
  selectedTemplate: PhotoboothTemplate | null;
  onSelectTemplate: (template: PhotoboothTemplate) => void;
  onStartWithTemplate: () => void;
  isLoading: boolean;
  error: string | null;
}

const PREVIEW_FRAMES = [
  {
    src: heroFrameA,
    alt: 'Morning sunlit portrait in Seoul',
    code: '01A',
  },
  {
    src: heroFrameB,
    alt: 'Evening lamplight portrait in Paris',
    code: '01B',
  },
  {
    src: stripMoment1,
    alt: 'Playful candid photobooth pose',
    code: '02A',
  },
  {
    src: editorialStill,
    alt: 'Editorial photobooth still life',
    code: '02B',
  },
];

function isVerticalLayout(layout: string): boolean {
  return ['vertical-4', 'vertical-strip'].includes(layout);
}

export function TemplateShowcaseSection({
  templates,
  selectedTemplate,
  onSelectTemplate,
  onStartWithTemplate,
  isLoading,
  error,
}: TemplateShowcaseSectionProps) {
  const configuration = selectedTemplate?.configuration;

  const frames = configuration
    ? PREVIEW_FRAMES.slice(0, configuration.photoSlots)
    : [];

  const vertical = configuration
    ? isVerticalLayout(configuration.layout)
    : false;

  return (
    <section
      id="templates"
      className="relative overflow-hidden border-b border-parchment bg-ivory py-20 md:py-28"
    >
      <div className="mx-auto max-w-7xl px-5 md:px-10">
        {/* Editorial heading */}
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.25 }}
          transition={{ duration: 0.6 }}
          className="mb-12 flex flex-col justify-between gap-6 border-b border-parchment pb-10 md:mb-16 md:flex-row md:items-end"
        >
          <div>
            <div className="flex items-center gap-3 font-mono text-[10px] uppercase tracking-[0.2em] text-tomato">
              <Film className="h-4 w-4" />
              <span>JAÉBOOTH · Print archive 003</span>
            </div>

            <h2 className="mt-5 font-sans text-4xl font-black uppercase leading-[0.95] tracking-[-0.06em] text-charcoal sm:text-5xl md:text-6xl">
              Pick your
              <span className="block font-serif font-normal italic normal-case tracking-[-0.04em] text-tomato">
                kind of print.
              </span>
            </h2>
          </div>

          <p className="max-w-md text-sm leading-relaxed text-charcoal-muted md:pb-2 md:text-base">
            Every memory deserves its own frame. Explore our collection
            of photobooth editions and find the look that feels like you.
          </p>
        </motion.div>

        {isLoading ? (
          <div
            className="mt-12 flex min-h-72 flex-col items-center justify-center gap-4"
            role="status"
          >
            <Film className="h-7 w-7 animate-pulse text-tomato" />
            <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-stone">
              Developing the collection...
            </p>
          </div>
        ) : error ? (
          <div
            className="mt-12 border border-tomato/30 bg-cream p-6"
            role="alert"
          >
            <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-tomato">
              Collection unavailable
            </p>
            <p className="mt-3 text-sm text-charcoal">
              {error}
            </p>
          </div>
        ) : templates.length === 0 ? (
          <div className="mt-12 border border-parchment bg-cream/50 p-10 text-center">
            <Film className="mx-auto h-8 w-8 text-tomato" />

            <p className="mt-5 font-serif text-2xl text-charcoal">
              No editions available yet.
            </p>

            <p className="mt-2 text-sm text-charcoal-muted">
              Our collection is being prepared.
            </p>
          </div>
        ) : (
          <div className="grid items-start gap-12 lg:grid-cols-12 lg:gap-12">
            {/* Template collection */}
            <div className="lg:col-span-5">
              <div className="mb-5 flex items-center justify-between">
                <span className="font-mono text-[10px] uppercase tracking-[0.17em] text-stone">
                  Available editions
                </span>

                <span className="font-mono text-[10px] text-tomato">
                  {String(templates.length).padStart(2, '0')} PRINTS
                </span>
              </div>

              <div
                role="tablist"
                aria-label="Photostrip paper editions"
                className="divide-y divide-parchment border-y border-parchment"
              >
                {templates.map((template, index) => {
                  const isSelected =
                    template.id === selectedTemplate?.id;

                  return (
                    <motion.button
                      key={template.id}
                      type="button"
                      role="tab"
                      aria-selected={isSelected}
                      onClick={() => onSelectTemplate(template)}
                      whileTap={{ scale: 0.99 }}
                      className={`group flex w-full cursor-pointer items-start justify-between gap-4 px-3 py-6 text-left transition-colors ${
                        isSelected
                          ? 'bg-cream'
                          : 'hover:bg-cream/50'
                      }`}
                    >
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-3">
                          <span className="font-mono text-[10px] tracking-[0.12em] text-tomato">
                            {String(index + 1).padStart(2, '0')}
                          </span>

                          <span
                            className="h-3.5 w-3.5 border border-charcoal/20"
                            style={{
                              backgroundColor:
                                template.configuration.background,
                            }}
                            aria-hidden="true"
                          />

                          <span className="font-mono text-[9px] uppercase tracking-[0.16em] text-stone">
                            {template.configuration.edition}
                          </span>
                        </div>

                        <h3
                          className={`mt-3 font-sans text-xl font-black uppercase tracking-[-0.04em] transition-colors md:text-2xl ${
                            isSelected
                              ? 'text-tomato'
                              : 'text-charcoal group-hover:text-tomato'
                          }`}
                        >
                          {template.name}
                        </h3>

                        <p className="mt-2 max-w-sm text-sm leading-relaxed text-charcoal-muted">
                          {template.description}
                        </p>
                      </div>

                      <div className="flex shrink-0 items-center justify-center pt-1">
                        {isSelected ? (
                          <span className="flex h-8 w-8 items-center justify-center bg-tomato text-ivory">
                            <Check className="h-4 w-4" />
                          </span>
                        ) : (
                          <ArrowUpRight className="h-5 w-5 text-stone transition-transform group-hover:-translate-y-1 group-hover:translate-x-1 group-hover:text-tomato" />
                        )}
                      </div>
                    </motion.button>
                  );
                })}
              </div>

              {selectedTemplate && (
                <motion.div
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="mt-7"
                >
                  <div className="flex flex-wrap items-center justify-between gap-3 border-b border-parchment pb-5">
                    <div>
                      <p className="font-mono text-[9px] uppercase tracking-[0.16em] text-stone">
                        Print format
                      </p>

                      <p className="mt-1 text-sm font-medium text-charcoal">
                        {selectedTemplate.configuration.aspectNote}
                      </p>
                    </div>

                    <span className="border border-parchment px-3 py-2 font-mono text-[9px] uppercase tracking-[0.12em] text-stone">
                      Selected edition
                    </span>
                  </div>

                  <button
                    type="button"
                    onClick={onStartWithTemplate}
                    className="mt-5 inline-flex w-full cursor-pointer items-center justify-between gap-3 bg-tomato px-5 py-4 text-ivory transition-colors hover:bg-burgundy-deep"
                  >
                    <span className="text-sm font-bold uppercase tracking-[0.08em]">
                      Preview this edition
                    </span>

                    <ArrowUpRight
                      className="h-5 w-5"
                      aria-hidden="true"
                    />
                  </button>
                </motion.div>
              )}
            </div>

            {/* Analog print preview */}
            <div className="lg:col-span-7">
              <div className="mb-5 flex items-center justify-between">
                <span className="font-mono text-[10px] uppercase tracking-[0.17em] text-stone">
                  In the darkroom
                </span>

                <span className="font-mono text-[9px] uppercase tracking-[0.14em] text-tomato">
                  Live preview
                </span>
              </div>

              <div className="relative flex min-h-[540px] items-center justify-center overflow-hidden border border-parchment bg-cream p-6 sm:p-10 md:p-14">
                {/* Decorative film markings */}
                <div className="pointer-events-none absolute inset-x-0 top-0 flex justify-between border-b border-parchment/80 px-4 py-2">
                  <span className="font-mono text-[8px] uppercase tracking-[0.16em] text-stone">
                    JAÉBOOTH · 35MM
                  </span>

                  <span className="font-mono text-[8px] uppercase tracking-[0.16em] text-stone">
                    FRAME 001
                  </span>
                </div>

                <div className="pointer-events-none absolute bottom-3 left-4 font-mono text-[8px] uppercase tracking-[0.15em] text-stone">
                  ANALOG / PRINT / MEMORY
                </div>

                <div className="pointer-events-none absolute bottom-3 right-4 font-mono text-[8px] uppercase tracking-[0.15em] text-stone">
                  EST. 2026
                </div>

                {selectedTemplate && configuration && (
                  <AnimatePresence mode="wait">
                    <motion.div
                      key={selectedTemplate.id}
                      initial={{
                        opacity: 0,
                        y: 14,
                        rotate: -1.5,
                      }}
                      animate={{
                        opacity: 1,
                        y: 0,
                        rotate: 0,
                      }}
                      exit={{
                        opacity: 0,
                        y: -10,
                        rotate: 1,
                      }}
                      transition={{
                        duration: 0.35,
                        ease: [0.22, 1, 0.36, 1],
                      }}
                      style={{
                        backgroundColor: configuration.background,
                        borderColor: configuration.frameBorder,
                      }}
                      className={`relative border p-4 shadow-[0_12px_35px_rgba(41,37,31,0.16)] sm:p-5 ${
                        vertical
                          ? 'w-full max-w-[270px]'
                          : 'w-full max-w-[440px]'
                      }`}
                    >
                      {/* Print label */}
                      <div className="mb-3 flex items-center justify-between gap-2">
                        <span
                          className="font-mono text-[8px] uppercase tracking-[0.15em]"
                          style={{
                            color: configuration.mutedInkColor,
                          }}
                        >
                          JAÉBOOTH ORIGINAL
                        </span>

                        <span
                          className="font-mono text-[8px] uppercase tracking-[0.12em]"
                          style={{
                            color: configuration.accentColor,
                          }}
                        >
                          {configuration.edition}
                        </span>
                      </div>

                      <div
                        className={`grid gap-2.5 sm:gap-3 ${
                          vertical
                            ? 'grid-cols-1'
                            : 'grid-cols-2'
                        }`}
                      >
                        {frames.map((frame) => (
                          <div key={frame.code} className="relative">
                            <div
                              className={`overflow-hidden border ${
                                vertical
                                  ? 'aspect-[4/3]'
                                  : 'aspect-[3/4]'
                              }`}
                              style={{
                                borderColor: configuration.frameBorder,
                              }}
                            >
                              <img
                                src={frame.src}
                                alt={frame.alt}
                                className="h-full w-full object-cover object-center transition-transform duration-500 hover:scale-[1.03]"
                              />
                            </div>

                            <span
                              className="mt-1 block font-mono text-[8px] uppercase tracking-[0.16em]"
                              style={{
                                color: configuration.mutedInkColor,
                              }}
                            >
                              {frame.code}
                            </span>
                          </div>
                        ))}
                      </div>

                      {/* Print footer */}
                      <div
                        className="mt-4 flex items-end justify-between gap-3 border-t pt-3"
                        style={{
                          borderColor: configuration.frameBorder,
                        }}
                      >
                        <div>
                          <p
                            className="font-sans text-lg font-black uppercase tracking-[-0.04em] sm:text-xl"
                            style={{
                              color: configuration.inkColor,
                            }}
                          >
                            JAÉBOOTH
                          </p>

                          <p
                            className="mt-0.5 font-mono text-[8px] uppercase tracking-[0.14em]"
                            style={{
                              color: configuration.mutedInkColor,
                            }}
                          >
                            Seoul — Paris
                          </p>
                        </div>

                        <span
                          className="max-w-[45%] truncate font-mono text-[8px] uppercase tracking-[0.13em]"
                          style={{
                            color: configuration.accentColor,
                          }}
                        >
                          {selectedTemplate.slug}
                        </span>
                      </div>
                    </motion.div>
                  </AnimatePresence>
                )}
              </div>

              <div className="mt-4 flex items-center justify-between gap-4">
                <p className="font-mono text-[9px] uppercase tracking-[0.14em] text-stone">
                  Each print tells a different story.
                </p>

                <span className="font-mono text-[9px] uppercase tracking-[0.14em] text-tomato">
                  Keep the moment.
                </span>
              </div>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
