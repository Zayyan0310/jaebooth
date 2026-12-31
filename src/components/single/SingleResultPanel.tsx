
import {
    Download,
    Check,
    Aperture,
} from "lucide-react";

interface SingleResultPanelProps {
    finalImage: string;
    onDownload: () => void;
}

export function SingleResultPanel({
    finalImage,
    onDownload,
}: SingleResultPanelProps) {
    return (
        <section className="mt-14 border-t border-parchment pt-10">
            <div className="mx-auto max-w-xl text-center">
                {/* DEVELOPED STATUS */}
                <div className="mb-3 flex items-center justify-center gap-2">
                    <span className="flex h-5 w-5 items-center justify-center rounded-full bg-film-green text-ivory">
                        <Check size={12} />
                    </span>

                    <p className="font-mono text-[9px] tracking-[0.25em] text-film-green">
                        YOUR PRINT HAS DEVELOPED
                    </p>
                </div>

                {/* HEADING */}
                <h3 className="mb-2 font-display text-3xl uppercase tracking-tight text-charcoal">
                    A moment to keep.
                </h3>

                <p className="mb-8 text-sm text-charcoal-muted">
                    One little memory, made yours forever.
                </p>

                {/* DEVELOPED PHOTO PRINT */}
                <div className="relative mx-auto max-w-sm">
                    <div className="absolute inset-0 translate-x-2 translate-y-2 bg-charcoal/10" />

                    <div className="relative border border-parchment bg-ivory p-3 pb-5 shadow-[0_12px_40px_rgba(41,35,33,0.10)]">
                        <div className="overflow-hidden bg-parchment">
                            <img
                                src={finalImage}
                                alt="Your final JAÉBOOTH photobooth"
                                className="h-auto w-full"
                            />
                        </div>

                        {/* PRINT SIGNATURE */}
                        <div className="mt-4 flex items-end justify-between px-1">
                            <div className="text-left">
                                <p className="font-display text-sm uppercase tracking-wider text-charcoal">
                                    JAÉBOOTH®
                                </p>

                                <p className="mt-1 font-mono text-[8px] tracking-[0.18em] text-charcoal-muted">
                                    A MOMENT TO KEEP
                                </p>
                            </div>

                            <Aperture
                                size={21}
                                strokeWidth={1.3}
                                className="text-tomato"
                            />
                        </div>
                    </div>
                </div>

                {/* DOWNLOAD ACTION */}
                <button
                    type="button"
                    onClick={onDownload}
                    className="group mt-8 inline-flex w-full max-w-sm items-center justify-center gap-3 border border-tomato bg-tomato px-8 py-4 text-ivory transition hover:border-charcoal hover:bg-charcoal"
                >
                    <Download
                        size={17}
                        className="transition-transform group-hover:translate-y-0.5"
                    />

                    <span className="font-display text-sm tracking-[0.12em]">
                        DOWNLOAD YOUR PRINT
                    </span>
                </button>

                <p className="mt-3 font-mono text-[9px] tracking-widest text-charcoal-muted">
                    MADE WITH LOVE · PRINTED WITH JAÉBOOTH
                </p>
            </div>
        </section>
    );
}
