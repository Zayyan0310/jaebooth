
import { ArrowUpRight, Camera, Heart, Sparkles } from 'lucide-react';
import { motion } from 'motion/react';

interface ModeSelectionSectionProps {
    onStartSingle: () => void;
    onStartLdr: () => void;
}

export function ModeSelectionSection({
    onStartSingle,
    onStartLdr,
}: ModeSelectionSectionProps) {
    return (
        <section className="relative overflow-hidden border-b border-parchment bg-cream py-20 text-charcoal md:py-28">
            <div className="mx-auto max-w-7xl px-5 md:px-10">
                {/* Section heading */}
                <motion.div
                    initial={{ opacity: 0, y: 18 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true, amount: 0.3 }}
                    transition={{ duration: 0.6 }}
                    className="flex flex-col justify-between gap-7 md:flex-row md:items-end"
                >
                    <div>
                        <div className="flex items-center gap-3 font-mono text-[10px] uppercase tracking-[0.22em] text-tomato">
                            <span className="h-px w-7 bg-tomato" />
                            <span>Pick your experience · 001</span>
                        </div>

                        <h2 className="mt-5 max-w-2xl font-sans text-4xl font-black uppercase leading-[0.95] tracking-[-0.06em] sm:text-5xl md:text-6xl">
                            Good times,
                            <span className="block font-serif font-normal italic normal-case tracking-[-0.04em] text-tomato">
                                your way.
                            </span>
                        </h2>
                    </div>

                    <p className="max-w-sm text-sm leading-relaxed text-charcoal-muted md:pb-2 md:text-base">
                        One little booth, two ways to make memories.
                        Come as you are and capture something worth keeping.
                    </p>
                </motion.div>

                {/* Mode cards */}
                <div className="mt-12 grid gap-5 md:mt-16 md:grid-cols-2 md:gap-7">
                    {/* Single Mode */}
                    <motion.button
                        type="button"
                        onClick={onStartSingle}
                        whileHover={{ y: -5 }}
                        whileTap={{ scale: 0.985 }}
                        className="group relative cursor-pointer overflow-hidden border border-parchment bg-ivory p-6 text-left transition-colors duration-300 hover:border-tomato sm:p-9"
                    >
                        <div className="flex items-start justify-between">
                            <div className="flex h-14 w-14 items-center justify-center border border-charcoal/20 bg-cream transition-colors group-hover:border-tomato group-hover:text-tomato">
                                <Camera className="h-6 w-6" strokeWidth={1.5} />
                            </div>

                            <span className="font-mono text-[10px] uppercase tracking-[0.15em] text-stone">
                                No. 01 / Solo
                            </span>
                        </div>

                        <div className="mt-12">
                            <p className="font-mono text-[9px] uppercase tracking-[0.2em] text-tomato">
                                One person · One moment
                            </p>

                            <h3 className="mt-3 font-sans text-4xl font-black uppercase tracking-[-0.06em] sm:text-5xl">
                                Single
                                <span className="ml-2 font-serif font-normal italic normal-case text-tomato">
                                    mode.
                                </span>
                            </h3>

                            <p className="mt-4 max-w-sm text-sm leading-relaxed text-charcoal-muted">
                                Your own little photo session. Get in front
                                of the camera, try a new look, and capture
                                a moment exactly how you like it.
                            </p>
                        </div>

                        <div className="mt-9 flex items-center justify-between border-t border-parchment pt-5">
                            <span className="text-[10px] font-bold uppercase tracking-[0.15em] text-charcoal">
                                Enter single booth
                            </span>

                            <span className="flex h-10 w-10 items-center justify-center border border-charcoal/20 transition-all duration-300 group-hover:border-tomato group-hover:bg-tomato group-hover:text-ivory">
                                <ArrowUpRight className="h-4 w-4" />
                            </span>
                        </div>

                        <span className="pointer-events-none absolute -bottom-10 right-20 rotate-[-12deg] font-serif text-[110px] italic leading-none text-tomato/[0.045]">
                            01
                        </span>
                    </motion.button>

                    {/* LDR Mode */}
                    <motion.button
                        type="button"
                        onClick={onStartLdr}
                        whileHover={{ y: -5 }}
                        whileTap={{ scale: 0.985 }}
                        className="group relative cursor-pointer overflow-hidden border border-charcoal bg-charcoal p-6 text-ivory transition-colors duration-300 hover:border-tomato sm:p-9"
                    >
                        <div className="flex items-start justify-between">
                            <div className="flex h-14 w-14 items-center justify-center border border-ivory/30 text-ivory transition-colors group-hover:border-tomato group-hover:text-tomato">
                                <Heart className="h-6 w-6" strokeWidth={1.5} />
                            </div>

                            <span className="font-mono text-[10px] uppercase tracking-[0.15em] text-ivory/50">
                                No. 02 / Together
                            </span>
                        </div>

                        <div className="mt-12">
                            <p className="font-mono text-[9px] uppercase tracking-[0.2em] text-analog-yellow">
                                Two people · Two devices
                            </p>

                            <h3 className="mt-3 font-sans text-4xl font-black uppercase tracking-[-0.06em] sm:text-5xl">
                                LDR
                                <span className="ml-2 font-serif font-normal italic normal-case text-analog-yellow">
                                    mode.
                                </span>
                            </h3>

                            <p className="mt-4 max-w-sm text-sm leading-relaxed text-ivory/65">
                                Miles apart, inside one frame. Invite your
                                favorite person, connect your cameras, and
                                create a shared photobooth memory together.
                            </p>
                        </div>

                        <div className="mt-9 flex items-center justify-between border-t border-ivory/20 pt-5">
                            <span className="text-[10px] font-bold uppercase tracking-[0.15em] text-ivory">
                                Enter LDR booth
                            </span>

                            <span className="flex h-10 w-10 items-center justify-center border border-ivory/30 transition-all duration-300 group-hover:border-tomato group-hover:bg-tomato group-hover:text-ivory">
                                <ArrowUpRight className="h-4 w-4" />
                            </span>
                        </div>

                        <span className="pointer-events-none absolute -bottom-10 right-20 rotate-[-12deg] font-serif text-[110px] italic leading-none text-ivory/[0.045]">
                            02
                        </span>
                    </motion.button>
                </div>

                {/* Footer note */}
                <div className="mt-9 flex flex-wrap items-center justify-between gap-3 border-t border-parchment pt-5">
                    <div className="flex items-center gap-2">
                        <Sparkles className="h-3.5 w-3.5 text-tomato" />
                        <span className="font-mono text-[9px] uppercase tracking-[0.16em] text-stone">
                            Every moment deserves a print
                        </span>
                    </div>

                    <span className="font-mono text-[9px] uppercase tracking-[0.16em] text-stone">
                        JAÉBOOTH® · Make it a memory
                    </span>
                </div>
            </div>
        </section>
    );
}
