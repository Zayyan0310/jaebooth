
import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
    ArrowRight,
    Camera,
    Check,
    Film,
    Sparkles,
} from "lucide-react";

import {
    createInvitation,
    createPhotoboothRoom,
    savePhotoboothSessionConfig,
    type LDRCountdownSeconds,
} from "../services/sessionService";
import { getActiveTemplates } from "../services/templateService";

import type { PhotoboothTemplate } from "../types/template";
import {
    LDR_BACKDROP_OPTIONS,
    type LDRBackgroundMode,
    type LDRPhotoEffect,
} from "../types/ldrEffectStudio";

const EFFECT_OPTIONS: {
    id: LDRPhotoEffect;
    name: string;
    description: string;
}[] = [
    { id: "original", name: "Original", description: "Natural camera colors" },
    { id: "vintage", name: "Vintage", description: "Classic film warmth" },
    { id: "monochrome", name: "Monochrome", description: "Black and white" },
    { id: "warm", name: "Warm", description: "Golden tones" },
    { id: "cool", name: "Cool", description: "Cool atmosphere" },
    { id: "soft-glow", name: "Soft Glow", description: "Soft and dreamy" },
    { id: "bright", name: "Bright", description: "Brighter exposure" },
    { id: "contrast", name: "Contrast", description: "Bold definition" },
];

const COUNTDOWN_OPTIONS: LDRCountdownSeconds[] = [3, 5, 10];
const PHOTO_SLOT_OPTIONS = [2, 4, 6, 8, 10, 12];

function getEffectFilter(effect: LDRPhotoEffect): string {
    switch (effect) {
        case "vintage":
            return "sepia(0.35) saturate(0.85)";
        case "monochrome":
            return "grayscale(1)";
        case "warm":
            return "sepia(0.2) saturate(1.15)";
        case "cool":
            return "hue-rotate(12deg) saturate(0.9)";
        case "soft-glow":
            return "brightness(1.08) saturate(0.85)";
        case "bright":
            return "brightness(1.15)";
        case "contrast":
            return "contrast(1.2)";
        default:
            return "none";
    }
}

function getLayoutColumns(layout: string): string {
    return ["vertical-4", "vertical-strip"].includes(layout)
        ? "grid-cols-1"
        : "grid-cols-2";
}

export default function LDRSetupPage() {
    const navigate = useNavigate();

    const [displayName, setDisplayName] = useState("");
    const [photoSlots, setPhotoSlots] = useState(4);

    const [templates, setTemplates] = useState<PhotoboothTemplate[]>([]);
    const [selectedTemplateId, setSelectedTemplateId] = useState("");

    const [backgroundMode, setBackgroundMode] =
        useState<LDRBackgroundMode>("original");
    const [backdropColor, setBackdropColor] = useState("#F0E8D8");
    const [effect, setEffect] = useState<LDRPhotoEffect>("original");
    const [countdownSeconds, setCountdownSeconds] =
        useState<LDRCountdownSeconds>(3);

    const [isLoading, setIsLoading] = useState(true);
    const [isSaving, setIsSaving] = useState(false);
    const [error, setError] = useState("");

    // Keep the created room so retries do not create duplicate rooms.
    const [createdRoom, setCreatedRoom] = useState<
        Awaited<ReturnType<typeof createPhotoboothRoom>> | null
    >(null);

    useEffect(() => {
        let isMounted = true;

        async function loadTemplates() {
            try {
                setIsLoading(true);
                setError("");

                const result = await getActiveTemplates();

                if (!isMounted) return;

                setTemplates(result);

                const compatibleTemplates = result.filter(
                    (template) =>
                        template.configuration.photoSlots === photoSlots,
                );

                if (compatibleTemplates.length > 0) {
                    setSelectedTemplateId(compatibleTemplates[0].id);
                } else {
                    setSelectedTemplateId("");
                    setError(
                        `Belum ada template aktif dengan ${photoSlots} slot foto.`,
                    );
                }
            } catch (err) {
                console.error("Failed to load LDR templates:", err);

                if (isMounted) {
                    setError("Gagal memuat template. Silakan coba kembali.");
                }
            } finally {
                if (isMounted) {
                    setIsLoading(false);
                }
            }
        }

        void loadTemplates();

        return () => {
            isMounted = false;
        };
    }, [photoSlots]);

    const compatibleTemplates = useMemo(
        () =>
            templates.filter(
                (template) =>
                    template.configuration.photoSlots === photoSlots,
            ),
        [templates, photoSlots],
    );

    const selectedTemplate = useMemo(
        () =>
            compatibleTemplates.find(
                (template) => template.id === selectedTemplateId,
            ) ?? null,
        [compatibleTemplates, selectedTemplateId],
    );

    const previewPhotos = useMemo(
        () => Array.from({ length: photoSlots ?? 0 }, (_, index) => index),
        [photoSlots],
    );

    async function handleSaveAndContinue() {
        const trimmedName = displayName.trim();

        if (!trimmedName) {
            setError("Silakan masukkan nama Person A.");
            return;
        }

        if (trimmedName.length > 100) {
            setError("Nama maksimal 100 karakter.");
            return;
        }

        if (!selectedTemplate || isSaving) {
            return;
        }

        setError("");
        setIsSaving(true);

        try {
            let room = createdRoom;

            if (!room) {
                room = await createPhotoboothRoom(
                    trimmedName,
                    photoSlots,
                );

                setCreatedRoom(room);
            }

            await savePhotoboothSessionConfig({
                sessionId: room.session_id,
                templateId: selectedTemplate.id,
                backgroundMode,
                backdropColor,
                effect,
                countdownSeconds,
            });

            await createInvitation(room.session_id);

            navigate(`/studio/${room.session_id}`, {
                state: {
                    participantId: room.participant_id,
                    participantRole: room.role,
                    displayName: room.display_name,
                    photoSlots: room.photo_slots,
                },
            });
        } catch (err) {
            console.error("Failed to create LDR room:", err);

            setError(
                err instanceof Error
                    ? err.message
                    : "Gagal menyiapkan room. Silakan coba kembali.",
            );
        } finally {
            setIsSaving(false);
        }
    }

    return (
        <main className="min-h-screen bg-ivory px-4 py-8 text-charcoal md:px-8 md:py-12">
            <div className="mx-auto max-w-7xl">

                {/* Header */}
                <header className="mb-10 border-b border-parchment pb-8 md:mb-12">
                    <div className="mb-8 flex items-center justify-between">
                        <a
                            href="/"
                            className="font-display text-2xl tracking-tight text-charcoal"
                        >
                            JAÉBOOTH<span className="text-tomato">®</span>
                        </a>

                        <span className="font-mono text-[9px] uppercase tracking-[0.2em] text-stone">
                            LDR EXPERIENCE / 01
                        </span>
                    </div>

                    <div className="grid gap-8 md:grid-cols-[1fr_320px] md:items-end">
                        <div>
                            <div className="mb-4 flex items-center gap-2">
                                <span className="h-2 w-2 rounded-full bg-tomato" />
                                <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-tomato">
                                    Two places, one little memory
                                </p>
                            </div>

                            <h1 className="max-w-2xl font-display text-5xl uppercase leading-[0.95] tracking-tight text-charcoal sm:text-6xl md:text-7xl">
                                Set the
                                <span className="block text-tomato">
                                    scene.
                                </span>
                            </h1>

                            <p className="mt-5 max-w-lg text-sm leading-7 text-charcoal-muted">
                                Set up your shared photobooth, choose your
                                favorite film look, and get ready to capture
                                a moment together — wherever you are.
                            </p>
                        </div>

                        <div className="border border-charcoal/15 bg-cream p-5">
                            <label
                                htmlFor="ldr-display-name"
                                className="font-mono text-[10px] uppercase tracking-[0.16em] text-stone"
                            >
                                Your name / Person A
                            </label>

                            <input
                                id="ldr-display-name"
                                type="text"
                                value={displayName}
                                onChange={(event) =>
                                    setDisplayName(event.target.value)
                                }
                                placeholder="Enter your name"
                                maxLength={100}
                                autoComplete="name"
                                className="mt-3 w-full border-b border-charcoal/25 bg-transparent px-0 py-3 text-sm text-charcoal outline-none transition placeholder:text-stone focus:border-tomato"
                            />

                            <p className="mt-3 font-mono text-[9px] uppercase tracking-wider text-stone">
                                Maximum 100 characters
                            </p>
                        </div>
                    </div>
                </header>

                {/* Error */}
                {error && (
                    <div
                        role="alert"
                        className="mb-7 flex items-start gap-3 border border-tomato/30 bg-tomato/10 px-5 py-4 text-sm text-burgundy"
                    >
                        <span className="mt-0.5 font-bold">!</span>
                        <p>{error}</p>
                    </div>
                )}

                {isLoading ? (
                    <div className="flex min-h-64 items-center justify-center">
                        <div className="text-center">
                            <Film className="mx-auto mb-4 h-7 w-7 animate-pulse text-tomato" />
                            <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-stone">
                                Preparing your booth...
                            </p>
                        </div>
                    </div>
                ) : (
                    <div className="grid gap-10 lg:grid-cols-[1.15fr_0.85fr]">

                        {/* Configuration */}
                        <section className="space-y-10">

                            {/* Photo Slots */}
                            <section>
                                <div className="mb-5 flex items-end justify-between gap-4">
                                    <div>
                                        <p className="font-mono text-[10px] tracking-[0.18em] text-tomato">
                                            01 / THE SEQUENCE
                                        </p>
                                        <h2 className="mt-2 font-serif text-3xl">
                                            How many moments?
                                        </h2>
                                        <p className="mt-2 text-xs leading-5 text-charcoal-muted">
                                            Jumlah foto dibagi rata antara
                                            Person A dan Person B.
                                        </p>
                                    </div>

                                    <Camera className="mb-1 h-7 w-7 text-tomato" />
                                </div>

                                <div className="grid grid-cols-3 gap-3 sm:grid-cols-6">
                                    {PHOTO_SLOT_OPTIONS.map((count) => (
                                        <button
                                            key={count}
                                            type="button"
                                            onClick={() => setPhotoSlots(count)}
                                            aria-pressed={photoSlots === count}
                                            disabled={Boolean(createdRoom)}
                                            className={`relative border px-3 py-4 text-center transition disabled:cursor-not-allowed disabled:opacity-60 ${
                                                photoSlots === count
                                                    ? "border-charcoal bg-charcoal text-ivory"
                                                    : "border-parchment bg-cream text-charcoal hover:border-tomato"
                                            }`}
                                        >
                                            <span className="block font-display text-3xl">
                                                {count}
                                            </span>
                                            <span className="mt-1 block font-mono text-[8px] uppercase tracking-wider opacity-70">
                                                {count / 2} each
                                            </span>
                                            {photoSlots === count && (
                                                <span className="absolute right-1.5 top-1.5">
                                                    <Check className="h-3 w-3 text-analog-yellow" />
                                                </span>
                                            )}
                                        </button>
                                    ))}
                                </div>
                            </section>

                            {/* Template */}
                            <section className="border-t border-parchment pt-8">
                                <div className="mb-5 flex items-end justify-between">
                                    <div>
                                        <p className="font-mono text-[10px] tracking-[0.18em] text-tomato">
                                            02 / THE PRINT
                                        </p>
                                        <h2 className="mt-2 font-serif text-3xl">
                                            Choose your frame.
                                        </h2>
                                    </div>

                                    <span className="font-mono text-[10px] text-stone">
                                        {compatibleTemplates.length} EDITIONS
                                    </span>
                                </div>

                                {compatibleTemplates.length === 0 ? (
                                    <div className="border border-dashed border-parchment bg-cream p-8 text-center text-sm text-charcoal-muted">
                                        Tidak ada template yang cocok dengan
                                        jumlah slot foto room ini.
                                    </div>
                                ) : (
                                    <div className="grid gap-4 sm:grid-cols-2">
                                        {compatibleTemplates.map((template, index) => {
                                            const isSelected =
                                                selectedTemplateId === template.id;

                                            return (
                                                <button
                                                    key={template.id}
                                                    type="button"
                                                    onClick={() =>
                                                        setSelectedTemplateId(
                                                            template.id,
                                                        )
                                                    }
                                                    aria-pressed={isSelected}
                                                    className={`group border p-3 text-left transition ${
                                                        isSelected
                                                            ? "border-tomato bg-cream shadow-[3px_3px_0px_0px_rgba(217,83,61,0.16)]"
                                                            : "border-parchment bg-cream/60 hover:border-charcoal/40"
                                                    }`}
                                                >
                                                    <div
                                                        className="relative mb-4 flex aspect-[16/9] items-center justify-center overflow-hidden"
                                                        style={{
                                                            background:
                                                                template.configuration.background,
                                                        }}
                                                    >
                                                        <div className="absolute left-2 top-2 font-mono text-[8px] uppercase tracking-wider text-white/60">
                                                            JB / {String(index + 1).padStart(2, "0")}
                                                        </div>

                                                        <div
                                                            className={`grid w-3/4 gap-1 ${getLayoutColumns(
                                                                template.configuration.layout,
                                                            )}`}
                                                        >
                                                            {Array.from(
                                                                {
                                                                    length: Math.min(
                                                                        photoSlots,
                                                                        4,
                                                                    ),
                                                                },
                                                                (_, photoIndex) => (
                                                                    <div
                                                                        key={photoIndex}
                                                                        className="aspect-[4/3] border border-white/70 bg-white/30 shadow-sm"
                                                                    />
                                                                ),
                                                            )}
                                                        </div>

                                                        {isSelected && (
                                                            <div className="absolute bottom-2 right-2 flex h-6 w-6 items-center justify-center rounded-full bg-tomato text-white">
                                                                <Check className="h-3.5 w-3.5" />
                                                            </div>
                                                        )}
                                                    </div>

                                                    <div className="flex items-start justify-between gap-2">
                                                        <div>
                                                            <p className="font-serif text-xl text-charcoal">
                                                                {template.name}
                                                            </p>
                                                            <p className="mt-1 line-clamp-2 text-xs leading-5 text-charcoal-muted">
                                                                {template.description}
                                                            </p>
                                                        </div>
                                                        <span className="shrink-0 font-mono text-[9px] text-stone">
                                                            {String(index + 1).padStart(2, "0")}
                                                        </span>
                                                    </div>
                                                </button>
                                            );
                                        })}
                                    </div>
                                )}
                            </section>

                            {/* Background */}
                            <section className="border-t border-parchment pt-8">
                                <p className="font-mono text-[10px] tracking-[0.18em] text-tomato">
                                    03 / THE BACKDROP
                                </p>
                                <h2 className="mt-2 font-serif text-3xl">
                                    Set the atmosphere.
                                </h2>

                                <div className="mt-5 grid grid-cols-2 gap-3">
                                    <button
                                        type="button"
                                        onClick={() =>
                                            setBackgroundMode("original")
                                        }
                                        aria-pressed={backgroundMode === "original"}
                                        className={`border p-4 text-left transition ${
                                            backgroundMode === "original"
                                                ? "border-tomato bg-cream"
                                                : "border-parchment bg-cream/50 hover:border-charcoal/40"
                                        }`}
                                    >
                                        <span className="block font-serif text-lg">
                                            Original
                                        </span>
                                        <span className="mt-1 block text-xs text-charcoal-muted">
                                            Keep camera background
                                        </span>
                                    </button>

                                    <button
                                        type="button"
                                        onClick={() =>
                                            setBackgroundMode("remove")
                                        }
                                        aria-pressed={backgroundMode === "remove"}
                                        className={`border p-4 text-left transition ${
                                            backgroundMode === "remove"
                                                ? "border-tomato bg-cream"
                                                : "border-parchment bg-cream/50 hover:border-charcoal/40"
                                        }`}
                                    >
                                        <span className="block font-serif text-lg">
                                            Remove Background
                                        </span>
                                        <span className="mt-1 block text-xs text-charcoal-muted">
                                            Use a shared backdrop color
                                        </span>
                                    </button>
                                </div>

                                {backgroundMode === "remove" && (
                                    <div className="mt-5 border border-parchment bg-cream p-5">
                                        <p className="mb-4 font-mono text-[10px] uppercase tracking-wider text-stone">
                                            Choose your backdrop
                                        </p>

                                        <div className="flex flex-wrap gap-4">
                                            {LDR_BACKDROP_OPTIONS.map((option) => (
                                                <button
                                                    key={option.id}
                                                    type="button"
                                                    title={option.name}
                                                    aria-label={option.name}
                                                    aria-pressed={
                                                        backdropColor === option.color
                                                    }
                                                    onClick={() =>
                                                        setBackdropColor(option.color)
                                                    }
                                                    className={`h-10 w-10 rounded-full border-2 transition ${
                                                        backdropColor === option.color
                                                            ? "scale-110 border-tomato ring-2 ring-tomato/20"
                                                            : "border-white shadow-sm hover:scale-105"
                                                    }`}
                                                    style={{
                                                        backgroundColor: option.color,
                                                    }}
                                                />
                                            ))}
                                        </div>

                                        <p className="mt-4 font-mono text-[10px] uppercase tracking-wider text-charcoal-muted">
                                            {LDR_BACKDROP_OPTIONS.find(
                                                (option) =>
                                                    option.color === backdropColor,
                                            )?.name}
                                        </p>
                                    </div>
                                )}
                            </section>

                            {/* Effect */}
                            <section className="border-t border-parchment pt-8">
                                <p className="font-mono text-[10px] tracking-[0.18em] text-tomato">
                                    04 / THE FILM LOOK
                                </p>
                                <h2 className="mt-2 font-serif text-3xl">
                                    Choose your mood.
                                </h2>

                                <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
                                    {EFFECT_OPTIONS.map((option) => (
                                        <button
                                            key={option.id}
                                            type="button"
                                            onClick={() => setEffect(option.id)}
                                            aria-pressed={effect === option.id}
                                            className={`border p-3 text-left transition ${
                                                effect === option.id
                                                    ? "border-tomato bg-cream"
                                                    : "border-parchment bg-cream/50 hover:border-charcoal/40"
                                            }`}
                                        >
                                            <span className="block font-serif text-base">
                                                {option.name}
                                            </span>
                                            <span className="mt-1 block text-[10px] leading-4 text-charcoal-muted">
                                                {option.description}
                                            </span>
                                        </button>
                                    ))}
                                </div>
                            </section>

                            {/* Countdown */}
                            <section className="border-t border-parchment pt-8">
                                <p className="font-mono text-[10px] tracking-[0.18em] text-tomato">
                                    05 / THE COUNTDOWN
                                </p>
                                <h2 className="mt-2 font-serif text-3xl">
                                    Take your time.
                                </h2>

                                <div className="mt-5 grid grid-cols-3 gap-3">
                                    {COUNTDOWN_OPTIONS.map((seconds) => (
                                        <button
                                            key={seconds}
                                            type="button"
                                            onClick={() =>
                                                setCountdownSeconds(seconds)
                                            }
                                            aria-pressed={
                                                countdownSeconds === seconds
                                            }
                                            className={`border py-4 transition ${
                                                countdownSeconds === seconds
                                                    ? "border-charcoal bg-charcoal text-ivory"
                                                    : "border-parchment bg-cream text-charcoal hover:border-tomato"
                                            }`}
                                        >
                                            <span className="block font-display text-3xl">
                                                {seconds}
                                            </span>
                                            <span className="font-mono text-[9px] uppercase tracking-wider opacity-70">
                                                Seconds
                                            </span>
                                        </button>
                                    ))}
                                </div>
                            </section>
                        </section>

                        {/* Live Preview */}
                        <aside className="lg:sticky lg:top-8 lg:self-start">
                            <div className="border border-charcoal/15 bg-cream shadow-[5px_5px_0px_0px_rgba(41,37,31,0.08)]">
                                <div className="flex items-center justify-between border-b border-parchment px-5 py-4">
                                    <div>
                                        <p className="font-mono text-[9px] uppercase tracking-[0.2em] text-tomato">
                                            JAÉBOOTH / PREVIEW
                                        </p>
                                        <h2 className="mt-1 font-serif text-2xl">
                                            Your composition
                                        </h2>
                                    </div>
                                    <Sparkles className="h-5 w-5 text-tomato" />
                                </div>

                                <div
                                    className="relative overflow-hidden p-5 sm:p-7"
                                    style={{
                                        backgroundColor:
                                            backgroundMode === "remove"
                                                ? backdropColor
                                                : selectedTemplate?.configuration.background ?? "#F0E8D8",
                                    }}
                                >
                                    <div className="pointer-events-none absolute left-3 top-3 font-mono text-[8px] uppercase tracking-widest text-charcoal/30">
                                        PREVIEW ONLY
                                    </div>

                                    <div
                                        className={`mx-auto grid max-w-sm gap-2 ${selectedTemplate ? getLayoutColumns(selectedTemplate.configuration.layout) : "grid-cols-2"}`}
                                    >
                                        {previewPhotos.map((index) => (
                                            <div
                                                key={index}
                                                className="relative aspect-[4/3] overflow-hidden border-[5px] border-white/90 bg-[#DCCFC5] shadow-md"
                                            >
                                                <div
                                                    className="absolute inset-0 flex items-center justify-center bg-gradient-to-br from-[#D8C5BB] to-[#A88D83]"
                                                    style={{
                                                        filter: getEffectFilter(effect),
                                                    }}
                                                >
                                                    <span className="font-display text-3xl text-white/80">
                                                        {String(index + 1).padStart(2, "0")}
                                                    </span>
                                                </div>
                                            </div>
                                        ))}
                                    </div>

                                    <div className="mt-5 flex items-center justify-between border-t border-charcoal/15 pt-3">
                                        <span className="font-display text-sm tracking-wide text-charcoal">
                                            JAÉBOOTH
                                        </span>
                                        <span className="font-mono text-[8px] uppercase tracking-widest text-charcoal/50">
                                            YOUR LITTLE MEMORY
                                        </span>
                                    </div>
                                </div>

                                <div className="space-y-3 border-t border-parchment px-5 py-5">
                                    <div className="flex justify-between gap-3 text-xs">
                                        <span className="text-stone">Background</span>
                                        <span className="font-medium text-charcoal">
                                            {backgroundMode === "original"
                                                ? "Original"
                                                : "Removed"}
                                        </span>
                                    </div>

                                    <div className="flex justify-between gap-3 text-xs">
                                        <span className="text-stone">Photo effect</span>
                                        <span className="font-medium text-charcoal">
                                            {EFFECT_OPTIONS.find(
                                                (option) => option.id === effect,
                                            )?.name}
                                        </span>
                                    </div>

                                    <div className="flex justify-between gap-3 text-xs">
                                        <span className="text-stone">Countdown</span>
                                        <span className="font-medium text-charcoal">
                                            {countdownSeconds} seconds
                                        </span>
                                    </div>

                                    <div className="flex justify-between gap-3 text-xs">
                                        <span className="text-stone">Photo slots</span>
                                        <span className="font-medium text-charcoal">
                                            {photoSlots}
                                        </span>
                                    </div>
                                </div>
                            </div>

                            <div className="mt-5 border border-parchment bg-cream p-5">
                                <div className="flex items-center gap-2">
                                    <Film className="h-4 w-4 text-tomato" />
                                    <span className="font-mono text-[9px] uppercase tracking-[0.18em] text-tomato">
                                        Almost ready
                                    </span>
                                </div>

                                <h3 className="mt-3 font-serif text-2xl">
                                    Two places.
                                    <br />
                                    One shared frame.
                                </h3>

                                <p className="mt-3 text-xs leading-6 text-charcoal-muted">
                                    Konfigurasi ini akan digunakan bersama oleh
                                    Person A dan Person B dalam room yang sama.
                                </p>
                            </div>

                            <button
                                type="button"
                                onClick={handleSaveAndContinue}
                                disabled={
                                    !selectedTemplate ||
                                    isSaving ||
                                    compatibleTemplates.length === 0
                                }
                                className="mt-5 flex w-full items-center justify-between bg-tomato px-6 py-4 text-sm font-semibold text-white transition hover:bg-burgundy-deep disabled:cursor-not-allowed disabled:opacity-50"
                            >
                                <span>
                                    {isSaving
                                        ? "Preparing your room..."
                                        : createdRoom
                                            ? "Retry & Create Invitation"
                                            : "Create Room & Invitation"}
                                </span>
                                {!isSaving && (
                                    <ArrowRight className="h-5 w-5" />
                                )}
                            </button>

                            <p className="mt-3 text-center font-mono text-[9px] leading-5 text-stone">
                                YOUR PRIVATE BOOTH · MADE FOR TWO
                            </p>
                        </aside>
                    </div>
                )}

                <footer className="mt-14 flex flex-col justify-between gap-3 border-t border-parchment pt-5 sm:flex-row sm:items-center">
                    <span className="font-display text-sm tracking-wide">
                        JAÉBOOTH<span className="text-tomato">®</span>
                    </span>
                    <span className="font-mono text-[9px] uppercase tracking-widest text-stone">
                        Not just a picture. It's a little memory.
                    </span>
                </footer>
            </div>
        </main>
    );
}
