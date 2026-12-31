
import type { PhotoboothTemplate } from "../../types/template";

import {
    Check,
    LoaderCircle,
    RefreshCw,
    Printer,
    Film,
} from "lucide-react";

interface SingleTemplatePanelProps {
    templates: PhotoboothTemplate[];
    selectedTemplate: PhotoboothTemplate | null;
    onSelectTemplate: (template: PhotoboothTemplate) => void;
    loadingTemplates: boolean;
    completedPhotos: number;
    totalSlots: number;
    generating: boolean;
    onGenerate: () => void;
}

export function SingleTemplatePanel({
    templates,
    selectedTemplate,
    onSelectTemplate,
    loadingTemplates,
    completedPhotos,
    totalSlots,
    generating,
    onGenerate,
}: SingleTemplatePanelProps) {
    const allPhotosReady = completedPhotos === totalSlots;

    const compatibleTemplates = templates.filter((template) => {
        const hybrid = template.configuration.hybrid;

        if (hybrid?.enabled) {
            const singleMode = hybrid.modes.single;

            return Boolean(
                singleMode &&
                singleMode.width > 0 &&
                singleMode.height > 0 &&
                singleMode.photoFrames.length === totalSlots
            );
        }

        return template.configuration.photoSlots === totalSlots;
    });

    return (
        <section className="space-y-5">
            {/* SECTION HEADER */}
            <div className="flex items-end justify-between border-b border-parchment pb-3">
                <div>
                    <div className="mb-1 flex items-center gap-2">
                        <Film size={13} className="text-tomato" />
                        <span className="font-mono text-[9px] tracking-[0.2em] text-charcoal-muted">
                            PRINT COLLECTION
                        </span>
                    </div>

                    <h3 className="font-display text-xl uppercase tracking-tight text-charcoal">
                        Choose your frame
                    </h3>
                </div>

                <span className="font-mono text-[10px] tracking-widest text-tomato">
                    STEP 03
                </span>
            </div>

            {/* TEMPLATE COLLECTION */}
            {loadingTemplates ? (
                <div className="flex items-center justify-center gap-3 border border-dashed border-parchment bg-cream/50 py-12">
                    <LoaderCircle
                        size={17}
                        className="animate-spin text-tomato"
                    />
                    <span className="font-mono text-[10px] tracking-widest text-charcoal-muted">
                        DEVELOPING COLLECTION...
                    </span>
                </div>
            ) : compatibleTemplates.length === 0 ? (
                <div className="border border-dashed border-parchment bg-cream/50 px-4 py-12 text-center">
                    <Film
                        size={24}
                        className="mx-auto mb-3 text-charcoal-muted"
                    />
                    <p className="font-display text-sm uppercase text-charcoal">
                        No prints available
                    </p>
                    <p className="mt-1 text-xs text-charcoal-muted">
                        No templates available for this photo layout.
                    </p>
                </div>
            ) : (
                <div className="grid grid-cols-2 gap-4">
                    {compatibleTemplates.map((template, index) => {
                        const isSelected =
                            selectedTemplate?.id === template.id;

                        return (
                            <button
                                key={template.id}
                                type="button"
                                onClick={() => onSelectTemplate(template)}
                                aria-pressed={isSelected}
                                className={`group relative text-left transition-all duration-200 ${
                                    isSelected
                                        ? "bg-analog-yellow/10"
                                        : "bg-cream hover:bg-parchment/40"
                                }`}
                            >
                                {/* PRINT PAPER */}
                                <div
                                    className={`relative border p-2 pb-3 transition-all duration-200 ${
                                        isSelected
                                            ? "border-tomato shadow-[3px_3px_0px_#D9533D]"
                                            : "border-parchment group-hover:border-charcoal-muted"
                                    }`}
                                >
                                    {/* PRINT IMAGE */}
                                    <div className="relative aspect-[3/4] overflow-hidden bg-parchment">
                                        {template.previewUrl ? (
                                            <img
                                                src={template.previewUrl}
                                                alt={template.name}
                                                className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                                            />
                                        ) : (
                                            <div className="flex h-full flex-col items-center justify-center gap-2 text-charcoal-muted">
                                                <Film size={22} />
                                                <span className="font-mono text-[9px] tracking-widest">
                                                    NO PREVIEW
                                                </span>
                                            </div>
                                        )}

                                        {/* FILM NUMBER */}
                                        <div className="absolute bottom-2 left-2 bg-charcoal/85 px-2 py-1">
                                            <span className="font-mono text-[8px] tracking-widest text-ivory">
                                                JB — {String(index + 1).padStart(2, "0")}
                                            </span>
                                        </div>

                                        {/* SELECTED MARK */}
                                        {isSelected && (
                                            <div className="absolute right-2 top-2 flex h-7 w-7 items-center justify-center rounded-full bg-tomato text-white shadow-sm">
                                                <Check size={15} strokeWidth={2.5} />
                                            </div>
                                        )}
                                    </div>

                                    {/* PRINT CAPTION */}
                                    <div className="px-1 pt-3">
                                        <p className="truncate font-display text-xs uppercase tracking-wide text-charcoal">
                                            {template.name}
                                        </p>

                                        <div className="mt-2 flex items-center justify-between">
                                            <span className="font-mono text-[8px] tracking-widest text-charcoal-muted">
                                                JAÉBOOTH PRINT
                                            </span>

                                            {isSelected && (
                                                <span className="font-mono text-[8px] font-bold tracking-widest text-tomato">
                                                    SELECTED
                                                </span>
                                            )}
                                        </div>
                                    </div>
                                </div>
                            </button>
                        );
                    })}
                </div>
            )}

            {/* SELECTION STATUS */}
            {selectedTemplate && (
                <div className="flex items-center gap-3 border border-film-green/30 bg-film-green/10 px-3 py-3">
                    <div className="flex h-8 w-8 shrink-0 items-center justify-center bg-film-green text-ivory">
                        <Check size={16} />
                    </div>

                    <div className="min-w-0">
                        <p className="font-mono text-[9px] tracking-widest text-film-green">
                            YOUR SELECTED PRINT
                        </p>
                        <p className="truncate font-display text-sm uppercase text-charcoal">
                            {selectedTemplate.name}
                        </p>
                    </div>
                </div>
            )}

            {/* PRINT ACTION */}
            <button
                type="button"
                onClick={onGenerate}
                disabled={
                    !selectedTemplate ||
                    !allPhotosReady ||
                    generating ||
                    loadingTemplates
                }
                className="group flex w-full items-center justify-center gap-3 border border-tomato bg-tomato px-5 py-4 text-ivory transition-all duration-200 hover:bg-charcoal hover:border-charcoal disabled:cursor-not-allowed disabled:border-charcoal-muted disabled:bg-charcoal-muted disabled:opacity-50"
            >
                {generating ? (
                    <>
                        <LoaderCircle
                            size={17}
                            className="animate-spin"
                        />
                        <span className="font-mono text-[10px] tracking-[0.18em]">
                            DEVELOPING YOUR PHOTO...
                        </span>
                    </>
                ) : (
                    <>
                        <Printer size={17} />
                        <span className="font-display text-sm tracking-[0.12em]">
                            PRINT MY MEMORIES
                        </span>
                        <RefreshCw
                            size={14}
                            className="transition-transform group-hover:rotate-180"
                        />
                    </>
                )}
            </button>

            {!allPhotosReady && (
                <p className="text-center font-mono text-[9px] tracking-wide text-charcoal-muted">
                    COMPLETE ALL {totalSlots} PHOTO SLOTS TO CONTINUE.
                </p>
            )}
        </section>
    );
}
