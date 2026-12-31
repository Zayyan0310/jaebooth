
import {
    ImagePlus,
    Trash2,
    Check,
    Film,
} from "lucide-react";

interface SingleLayoutOption {
    totalSlots: number;
    columns: number;
    rows: number;
    label: string;
}

interface SinglePhotoSlotsProps {
    photos: (string | null)[];
    totalSlots: number;
    activeSlot: number;
    completedPhotos: number;
    layoutOptions: readonly SingleLayoutOption[];
    selectedLayoutIndex: number;
    onSelectSlot: (index: number) => void;
    onRemovePhoto: (index: number) => void;
    onChangeLayout: (layoutIndex: number) => void;
}

export function SinglePhotoSlots({
    photos,
    totalSlots,
    activeSlot,
    completedPhotos,
    layoutOptions,
    selectedLayoutIndex,
    onSelectSlot,
    onRemovePhoto,
    onChangeLayout,
}: SinglePhotoSlotsProps) {
    const progress = Math.round(
        (completedPhotos / totalSlots) * 100,
    );

    return (
        <section className="space-y-5">
            {/* Section heading */}
            <div className="flex items-end justify-between border-b border-parchment pb-3">
                <div>
                    <p className="mb-1 font-mono text-[9px] uppercase tracking-[0.2em] text-tomato">
                        Photo archive / 02
                    </p>
                    <h3 className="font-serif text-2xl text-charcoal">
                        Your moments
                    </h3>
                </div>

                <span className="font-mono text-[9px] uppercase tracking-wider text-stone">
                    {String(completedPhotos).padStart(2, "0")} /{" "}
                    {String(totalSlots).padStart(2, "0")}
                </span>
            </div>

            {/* Layout selection */}
            <div className="space-y-3">
                <div className="flex items-center justify-between">
                    <p className="font-mono text-[9px] uppercase tracking-[0.18em] text-stone">
                        Choose your contact sheet
                    </p>
                    <Film size={15} className="text-tomato" />
                </div>

                <div className="grid grid-cols-2 gap-2">
                    {layoutOptions.map((option, index) => {
                        const isSelected =
                            selectedLayoutIndex === index;

                        return (
                            <button
                                key={`${option.totalSlots}-${option.columns}-${option.rows}`}
                                type="button"
                                onClick={() => onChangeLayout(index)}
                                className={`relative border p-3 text-left transition ${
                                    isSelected
                                        ? "border-charcoal bg-charcoal text-ivory"
                                        : "border-parchment bg-cream text-charcoal hover:border-tomato"
                                }`}
                            >
                                <div className="flex items-center justify-between">
                                    <span className="font-display text-xl">
                                        {String(option.totalSlots).padStart(2, "0")}
                                    </span>

                                    {isSelected && (
                                        <Check
                                            size={14}
                                            className="text-analog-yellow"
                                        />
                                    )}
                                </div>

                                <span
                                    className={`mt-1 block font-mono text-[8px] uppercase tracking-wider ${
                                        isSelected
                                            ? "text-ivory/60"
                                            : "text-stone"
                                    }`}
                                >
                                    {option.columns} COLUMN
                                    {option.columns > 1 ? "S" : ""}
                                    {" × "}
                                    {option.rows} ROWS
                                </span>

                                <span
                                    className={`mt-2 block text-[10px] ${
                                        isSelected
                                            ? "text-analog-yellow"
                                            : "text-charcoal-muted"
                                    }`}
                                >
                                    {option.label}
                                </span>
                            </button>
                        );
                    })}
                </div>
            </div>

            {/* Contact sheet */}
            <div className="border border-charcoal bg-charcoal p-3">
                <div className="mb-3 flex items-center justify-between">
                    <span className="font-mono text-[8px] uppercase tracking-[0.18em] text-ivory/60">
                        JAÉBOOTH / NEGATIVE ARCHIVE
                    </span>

                    <span className="font-mono text-[8px] text-analog-yellow">
                        35MM
                    </span>
                </div>

                <div
                    className="grid gap-3"
                    style={{
                        gridTemplateColumns: `repeat(${Math.min(totalSlots, 3)}, minmax(0, 1fr))`,
                    }}
                >
                    {photos.map((photo, index) => (
                        <div
                            key={index}
                            onClick={() => onSelectSlot(index)}
                            className={`group relative aspect-[4/5] cursor-pointer overflow-hidden border-2 transition ${
                                activeSlot === index
                                    ? "border-analog-yellow"
                                    : "border-transparent hover:border-ivory/40"
                            }`}
                        >
                            {photo ? (
                                <img
                                    src={photo}
                                    alt={`Photo slot ${index + 1}`}
                                    className="h-full w-full object-cover"
                                />
                            ) : (
                                <div className="flex h-full flex-col items-center justify-center gap-3 bg-[#37322B] text-ivory/40">
                                    <ImagePlus
                                        size={24}
                                        strokeWidth={1.2}
                                    />

                                    <span className="font-mono text-[8px] uppercase tracking-wider">
                                        Empty frame
                                    </span>
                                </div>
                            )}

                            {/* Frame number */}
                            <div className="absolute left-2 top-2 flex h-6 min-w-6 items-center justify-center bg-charcoal/85 px-1.5 font-mono text-[9px] text-ivory">
                                {String(index + 1).padStart(2, "0")}
                            </div>

                            {/* Remove photo */}
                            {photo && (
                                <button
                                    type="button"
                                    onClick={(event) => {
                                        event.stopPropagation();
                                        onRemovePhoto(index);
                                    }}
                                    className="absolute right-2 top-2 flex h-7 w-7 items-center justify-center bg-charcoal/80 text-ivory transition hover:bg-tomato"
                                    aria-label={`Remove photo ${index + 1}`}
                                >
                                    <Trash2 size={13} />
                                </button>
                            )}

                            {/* Active slot indicator */}
                            {activeSlot === index && (
                                <div className="absolute inset-x-0 bottom-0 flex items-center justify-center gap-1.5 bg-charcoal/90 py-2 font-mono text-[8px] uppercase tracking-wider text-analog-yellow">
                                    <span className="h-1.5 w-1.5 rounded-full bg-analog-yellow" />
                                    Selected frame
                                </div>
                            )}

                            {/* Completed marker */}
                            {photo && activeSlot !== index && (
                                <div className="absolute bottom-2 right-2 flex h-5 w-5 items-center justify-center rounded-full bg-film-green text-ivory">
                                    <Check size={11} />
                                </div>
                            )}
                        </div>
                    ))}
                </div>

                <div className="mt-3 flex items-center justify-between border-t border-ivory/15 pt-3">
                    <span className="font-mono text-[8px] uppercase tracking-wider text-ivory/45">
                        Select a frame to edit
                    </span>

                    <span className="font-mono text-[8px] text-analog-yellow">
                        JB / {totalSlots} CUTS
                    </span>
                </div>
            </div>

            {/* Progress */}
            <div className="space-y-2 border-t border-parchment pt-4">
                <div className="flex items-center justify-between">
                    <span className="font-mono text-[9px] uppercase tracking-wider text-charcoal-muted">
                        Development progress
                    </span>

                    <span className="font-mono text-xs text-tomato">
                        {progress}%
                    </span>
                </div>

                <div className="h-2 overflow-hidden bg-parchment">
                    <div
                        className="h-full bg-tomato transition-all duration-300"
                        style={{ width: `${progress}%` }}
                    />
                </div>

                <div className="flex items-center justify-between">
                    <span className="text-[10px] text-charcoal-muted">
                        {completedPhotos} of {totalSlots} photos ready
                    </span>

                    <span className="font-mono text-[8px] uppercase tracking-wider text-stone">
                        {completedPhotos === totalSlots
                            ? "READY TO PRINT"
                            : "IN DEVELOPMENT"}
                    </span>
                </div>
            </div>
        </section>
    );
}
