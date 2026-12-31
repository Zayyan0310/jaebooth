
import {
    RotateCcw,
    Sparkles,
    WandSparkles,
    Check,
    Palette,
    Aperture,
} from "lucide-react";

export type BackgroundMode = "original" | "remove";

export type PhotoEffect =
    | "original"
    | "vintage"
    | "monochrome"
    | "warm"
    | "cool"
    | "soft-glow"
    | "bright"
    | "contrast";

export interface BackdropOption {
    id: string;
    name: string;
    color: string;
}

export const BACKDROP_OPTIONS: BackdropOption[] = [
    { id: "ivory", name: "Ivory", color: "#F4EEE5" },
    { id: "dusty-rose", name: "Dusty Rose", color: "#D9B5B0" },
    { id: "burgundy", name: "Burgundy", color: "#6D2932" },
    { id: "sky-blue", name: "Sky Blue", color: "#B9D2E2" },
    { id: "sage", name: "Sage", color: "#AAB8A0" },
    { id: "warm-beige", name: "Warm Beige", color: "#DCC7AD" },
    { id: "lavender", name: "Lavender", color: "#C9BEDB" },
    { id: "charcoal", name: "Charcoal", color: "#393638" },
];

const EFFECT_OPTIONS: {
    id: PhotoEffect;
    name: string;
    description: string;
}[] = [
    {
        id: "original",
        name: "Original",
        description: "No filter",
    },
    {
        id: "vintage",
        name: "Vintage",
        description: "Classic film",
    },
    {
        id: "monochrome",
        name: "Mono",
        description: "Black & white",
    },
    {
        id: "warm",
        name: "Warm",
        description: "Golden tone",
    },
    {
        id: "cool",
        name: "Cool",
        description: "Cool tone",
    },
    {
        id: "soft-glow",
        name: "Soft Glow",
        description: "Soft & dreamy",
    },
    {
        id: "bright",
        name: "Bright",
        description: "Light & airy",
    },
    {
        id: "contrast",
        name: "Contrast",
        description: "Deep details",
    },
];

interface SingleEffectStudioProps {
    activeSlot: number;
    hasPhoto: boolean;
    backgroundMode: BackgroundMode;
    backdropColor: string;
    effect: PhotoEffect;
    onBackgroundModeChange: (mode: BackgroundMode) => void;
    onBackdropChange: (color: string) => void;
    onEffectChange: (effect: PhotoEffect) => void;
    onApplyToAll: () => void;
    onReset: () => void;
}

export function SingleEffectStudio({
    activeSlot,
    hasPhoto,
    backgroundMode,
    backdropColor,
    effect,
    onBackgroundModeChange,
    onBackdropChange,
    onEffectChange,
    onApplyToAll,
    onReset,
}: SingleEffectStudioProps) {
    return (
        <section className="space-y-6 border-t border-parchment pt-6">
            {/* Studio heading */}
            <div className="flex items-center justify-between">
                <div>
                    <p className="font-mono text-[9px] uppercase tracking-[0.2em] text-tomato">
                        Darkroom / 04
                    </p>

                    <h3 className="mt-1 font-serif text-2xl text-charcoal">
                        Film development
                    </h3>

                    <p className="mt-1 text-xs text-charcoal-muted">
                        Give every frame its own character.
                    </p>
                </div>

                <div className="flex h-11 w-11 items-center justify-center border border-parchment bg-cream">
                    <Aperture
                        size={22}
                        strokeWidth={1.3}
                        className="text-tomato"
                    />
                </div>
            </div>

            {/* Active photo information */}
            <div className="flex items-center justify-between border border-parchment bg-cream px-4 py-3">
                <div>
                    <span className="block font-mono text-[8px] uppercase tracking-wider text-stone">
                        Currently developing
                    </span>

                    <span className="mt-1 block font-display text-lg text-charcoal">
                        FRAME {String(activeSlot + 1).padStart(2, "0")}
                    </span>
                </div>

                <div className="flex items-center gap-2">
                    <span
                        className={`h-2 w-2 rounded-full ${
                            hasPhoto ? "bg-film-green" : "bg-stone/50"
                        }`}
                    />

                    <span className="font-mono text-[8px] uppercase tracking-wider text-charcoal-muted">
                        {hasPhoto ? "PHOTO READY" : "EMPTY SLOT"}
                    </span>
                </div>
            </div>

            {/* Background mode */}
            <div className="space-y-3">
                <div className="flex items-center justify-between">
                    <p className="font-mono text-[9px] uppercase tracking-[0.18em] text-stone">
                        01 / Background treatment
                    </p>

                    <span className="font-mono text-[8px] text-stone">
                        2 MODES
                    </span>
                </div>

                <div className="grid grid-cols-2 gap-2">
                    <button
                        type="button"
                        disabled={!hasPhoto}
                        onClick={() => onBackgroundModeChange("original")}
                        className={`border p-3 text-left transition disabled:cursor-not-allowed disabled:opacity-40 ${
                            backgroundMode === "original"
                                ? "border-charcoal bg-charcoal text-ivory"
                                : "border-parchment bg-cream text-charcoal hover:border-tomato"
                        }`}
                    >
                        <span className="block font-mono text-[9px] uppercase tracking-wider">
                            Original
                        </span>

                        <span
                            className={`mt-2 block text-[10px] leading-4 ${
                                backgroundMode === "original"
                                    ? "text-ivory/60"
                                    : "text-stone"
                            }`}
                        >
                            Keep the original background
                        </span>

                        {backgroundMode === "original" && (
                            <span className="mt-3 flex items-center gap-1 font-mono text-[8px] uppercase text-analog-yellow">
                                <Check size={11} />
                                Selected
                            </span>
                        )}
                    </button>

                    <button
                        type="button"
                        disabled={!hasPhoto}
                        onClick={() => onBackgroundModeChange("remove")}
                        className={`border p-3 text-left transition disabled:cursor-not-allowed disabled:opacity-40 ${
                            backgroundMode === "remove"
                                ? "border-charcoal bg-charcoal text-ivory"
                                : "border-parchment bg-cream text-charcoal hover:border-tomato"
                        }`}
                    >
                        <span className="block font-mono text-[9px] uppercase tracking-wider">
                            Remove BG
                        </span>

                        <span
                            className={`mt-2 block text-[10px] leading-4 ${
                                backgroundMode === "remove"
                                    ? "text-ivory/60"
                                    : "text-stone"
                            }`}
                        >
                            Keep only the subject
                        </span>

                        {backgroundMode === "remove" && (
                            <span className="mt-3 flex items-center gap-1 font-mono text-[8px] uppercase text-analog-yellow">
                                <Check size={11} />
                                Selected
                            </span>
                        )}
                    </button>
                </div>
            </div>

            {/* Backdrop colors */}
            <div className="space-y-3">
                <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                        <Palette size={14} className="text-tomato" />

                        <p className="font-mono text-[9px] uppercase tracking-[0.18em] text-stone">
                            02 / Paper backdrop
                        </p>
                    </div>

                    <span className="font-mono text-[8px] text-stone">
                        08 COLORS
                    </span>
                </div>

                <div className="grid grid-cols-4 gap-x-2 gap-y-4">
                    {BACKDROP_OPTIONS.map((option) => {
                        const selected = backdropColor === option.color;

                        return (
                            <button
                                key={option.id}
                                type="button"
                                disabled={
                                    !hasPhoto ||
                                    backgroundMode !== "remove"
                                }
                                onClick={() =>
                                    onBackdropChange(option.color)
                                }
                                className="group flex min-w-0 flex-col items-center gap-2 disabled:cursor-not-allowed disabled:opacity-35"
                                title={option.name}
                            >
                                <span
                                    className={`relative flex h-10 w-10 items-center justify-center border-2 transition ${
                                        selected
                                            ? "border-charcoal ring-2 ring-tomato/20"
                                            : "border-parchment group-hover:border-charcoal"
                                    }`}
                                    style={{
                                        backgroundColor: option.color,
                                    }}
                                >
                                    {selected && (
                                        <Check
                                            size={15}
                                            className={
                                                option.id === "charcoal" ||
                                                option.id === "burgundy"
                                                    ? "text-white"
                                                    : "text-charcoal"
                                            }
                                        />
                                    )}
                                </span>

                                <span
                                    className={`text-center text-[9px] ${
                                        selected
                                            ? "font-semibold text-tomato"
                                            : "text-charcoal-muted"
                                    }`}
                                >
                                    {option.name}
                                </span>
                            </button>
                        );
                    })}
                </div>

                {backgroundMode === "original" && (
                    <p className="border-l-2 border-analog-yellow bg-cream px-3 py-2 text-[10px] leading-5 text-charcoal-muted">
                        Select Remove Background to unlock the paper backdrop
                        collection.
                    </p>
                )}
            </div>

            {/* Photo effects */}
            <div className="space-y-3">
                <div className="flex items-center justify-between">
                    <p className="font-mono text-[9px] uppercase tracking-[0.18em] text-stone">
                        03 / Film character
                    </p>

                    <Sparkles size={14} className="text-tomato" />
                </div>

                <div className="grid grid-cols-2 gap-2">
                    {EFFECT_OPTIONS.map((option, index) => {
                        const selected = effect === option.id;

                        return (
                            <button
                                key={option.id}
                                type="button"
                                disabled={!hasPhoto}
                                onClick={() => onEffectChange(option.id)}
                                className={`relative border p-3 text-left transition disabled:cursor-not-allowed disabled:opacity-40 ${
                                    selected
                                        ? "border-charcoal bg-charcoal text-ivory"
                                        : "border-parchment bg-cream text-charcoal hover:border-tomato"
                                }`}
                            >
                                <div className="flex items-center justify-between">
                                    <span
                                        className={`font-display text-base ${
                                            selected
                                                ? "text-ivory"
                                                : "text-charcoal"
                                        }`}
                                    >
                                        {option.name}
                                    </span>

                                    {selected && (
                                        <Check
                                            size={13}
                                            className="text-analog-yellow"
                                        />
                                    )}
                                </div>

                                <span
                                    className={`mt-1 block text-[10px] ${
                                        selected
                                            ? "text-ivory/60"
                                            : "text-stone"
                                    }`}
                                >
                                    {option.description}
                                </span>

                                <span
                                    className={`mt-3 block font-mono text-[7px] uppercase tracking-wider ${
                                        selected
                                            ? "text-analog-yellow"
                                            : "text-stone/70"
                                    }`}
                                >
                                    FILM 0{index + 1}
                                </span>
                            </button>
                        );
                    })}
                </div>
            </div>

            {/* Studio actions */}
            <div className="space-y-2 border-t border-parchment pt-5">
                <p className="mb-3 font-mono text-[9px] uppercase tracking-[0.18em] text-stone">
                    04 / Studio controls
                </p>

                <div className="grid grid-cols-2 gap-2">
                    <button
                        type="button"
                        disabled={!hasPhoto}
                        onClick={onApplyToAll}
                        className="flex min-h-11 items-center justify-center gap-2 bg-charcoal px-3 py-3 font-mono text-[8px] uppercase tracking-wider text-ivory transition hover:bg-tomato disabled:cursor-not-allowed disabled:opacity-40"
                    >
                        <WandSparkles size={14} />
                        Apply to all
                    </button>

                    <button
                        type="button"
                        disabled={!hasPhoto}
                        onClick={onReset}
                        className="flex min-h-11 items-center justify-center gap-2 border border-parchment bg-cream px-3 py-3 font-mono text-[8px] uppercase tracking-wider text-charcoal transition hover:border-tomato hover:text-tomato disabled:cursor-not-allowed disabled:opacity-40"
                    >
                        <RotateCcw size={14} />
                        Reset photo
                    </button>
                </div>

                <p className="pt-1 text-[10px] leading-5 text-stone">
                    Develop each frame individually or apply the current
                    settings across your entire photo collection.
                </p>
            </div>
        </section>
    );
}
