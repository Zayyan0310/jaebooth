
import { useEffect, useRef } from "react";

import type { PhotoboothTemplate } from "../../types/template";
import type {
    BackgroundMode,
    PhotoEffect,
} from "./SingleEffectStudio";

import { Aperture, Film } from "lucide-react";

interface SingleLivePreviewProps {
    photos: (string | null)[];
    totalSlots: number;
    columns: number;
    rows: number;
    selectedTemplate: PhotoboothTemplate | null;
    backgroundModes?: BackgroundMode[];
    backdropColors?: string[];
    effects?: PhotoEffect[];
}

function loadPreviewImage(
    url: string,
): Promise<HTMLImageElement | null> {
    return new Promise((resolve) => {
        const image = new Image();

        image.crossOrigin = "anonymous";

        image.onload = () => resolve(image);
        image.onerror = () => resolve(null);

        image.src = url;
    });
}

function drawCover(
    ctx: CanvasRenderingContext2D,
    image: HTMLImageElement,
    x: number,
    y: number,
    width: number,
    height: number,
) {
    const imageRatio = image.width / image.height;
    const targetRatio = width / height;

    let sx = 0;
    let sy = 0;
    let sw = image.width;
    let sh = image.height;

    if (imageRatio > targetRatio) {
        sw = image.height * targetRatio;
        sx = (image.width - sw) / 2;
    } else {
        sh = image.width / targetRatio;
        sy = (image.height - sh) / 2;
    }

    ctx.drawImage(
        image,
        sx,
        sy,
        sw,
        sh,
        x,
        y,
        width,
        height,
    );
}

function getEffectFilter(effect: PhotoEffect): string {
    switch (effect) {
        case "vintage":
            return "sepia(0.35) contrast(0.95) saturate(0.85)";

        case "monochrome":
            return "grayscale(1)";

        case "warm":
            return "sepia(0.2) saturate(1.2)";

        case "cool":
            return "saturate(0.9) hue-rotate(12deg)";

        case "soft-glow":
            return "brightness(1.08) contrast(0.9) saturate(0.9)";

        case "bright":
            return "brightness(1.15) contrast(0.92)";

        case "contrast":
            return "contrast(1.25) saturate(1.08)";

        default:
            return "none";
    }
}

export function SingleLivePreview({
    photos,
    totalSlots,
    columns,
    rows,
    selectedTemplate,
    backgroundModes = [],
    backdropColors = [],
    effects = [],
}: SingleLivePreviewProps) {
    const hybridCanvasRef = useRef<HTMLCanvasElement>(null);

    const config = selectedTemplate?.configuration;

    const background = config?.background ?? "#E8E0D8";
    const frameBorder = config?.frameBorder ?? "#FFFFFF";
    const inkColor = config?.inkColor ?? "#6D2932";
    const accentColor = config?.accentColor ?? "#9B716F";

    const layout = config?.layout ?? "vertical-strip";

    const isLetter = layout === "letter";
    const isPolaroid = layout === "polaroid";
    const isScrapbook = layout === "scrapbook";

    const hybrid = config?.hybrid;

    const hybridMode = hybrid?.enabled
        ? hybrid.modes.single
        : undefined;

    const isHybridTemplate = Boolean(hybrid?.enabled);

    const sortedHybridFrames = hybridMode
        ? [...hybridMode.photoFrames].sort(
            (a, b) => a.order - b.order,
        )
        : [];

    const isValidHybridPreview = Boolean(
        hybridMode &&
        hybridMode.width > 0 &&
        hybridMode.height > 0 &&
        hybridMode.photoFrames.length === totalSlots,
    );

    // HYBRID CANVAS PREVIEW
    useEffect(() => {
        if (
            !hybrid?.enabled ||
            !hybridMode ||
            !isValidHybridPreview
        ) {
            return;
        }

        let cancelled = false;

        const renderCanvas = async () => {
            const canvas = hybridCanvasRef.current;

            if (!canvas) return;

            const width = hybridMode.width;
            const height = hybridMode.height;

            const frames = [...hybridMode.photoFrames].sort(
                (a, b) => a.order - b.order,
            );

            const [
                loadedPhotos,
                backgroundImage,
                overlayImage,
            ] = await Promise.all([
                Promise.all(
                    frames.map((_, index) => {
                        const photo = photos[index];

                        return photo
                            ? loadPreviewImage(photo)
                            : Promise.resolve(null);
                    }),
                ),
                hybrid.assets.backgroundUrl
                    ? loadPreviewImage(
                        hybrid.assets.backgroundUrl,
                    )
                    : Promise.resolve(null),
                hybrid.assets.overlayUrl
                    ? loadPreviewImage(
                        hybrid.assets.overlayUrl,
                    )
                    : Promise.resolve(null),
            ]);

            if (cancelled) return;

            canvas.width = width;
            canvas.height = height;

            const ctx = canvas.getContext("2d", {
                alpha: true,
            });

            if (!ctx) return;

            // High-quality image interpolation.
            ctx.imageSmoothingEnabled = true;
            ctx.imageSmoothingQuality = "high";

            // 1. BASE CANVAS
            ctx.clearRect(0, 0, width, height);

            ctx.fillStyle = background;
            ctx.fillRect(0, 0, width, height);

            // 2. BACKGROUND IMAGE
            if (backgroundImage) {
                ctx.drawImage(
                    backgroundImage,
                    0,
                    0,
                    width,
                    height,
                );
            }

            // 3. PHOTO FRAMES
            frames.forEach((frame, index) => {
                const photo = loadedPhotos[index];

                const backgroundMode =
                    backgroundModes[index] ?? "original";

                const backdropColor =
                    backdropColors[index] ?? "#E8E0D8";

                const effect =
                    effects[index] ?? "original";

                const seamBleed = 1.5;

                ctx.save();

                const centerX = frame.x + frame.width / 2;
                const centerY = frame.y + frame.height / 2;

                ctx.translate(centerX, centerY);

                ctx.rotate(
                    ((frame.rotation ?? 0) * Math.PI) / 180,
                );

                // Extended clipping boundary.
                ctx.beginPath();

                ctx.rect(
                    -frame.width / 2 - seamBleed,
                    -frame.height / 2 - seamBleed,
                    frame.width + seamBleed * 2,
                    frame.height + seamBleed * 2,
                );

                ctx.clip();

                ctx.fillStyle =
                    backgroundMode === "remove"
                        ? backdropColor
                        : background;

                ctx.fillRect(
                    -frame.width / 2,
                    -frame.height / 2,
                    frame.width,
                    frame.height,
                );

                if (photo) {
                    ctx.filter = getEffectFilter(effect);

                    drawCover(
                        ctx,
                        photo,
                        -frame.width / 2 - seamBleed,
                        -frame.height / 2 - seamBleed,
                        frame.width + seamBleed * 2,
                        frame.height + seamBleed * 2,
                    );
                }

                ctx.restore();
            });

            // 4. TRANSPARENT OVERLAY
            if (overlayImage) {
                ctx.drawImage(
                    overlayImage,
                    0,
                    0,
                    width,
                    height,
                );
            }
        };

        void renderCanvas();

        return () => {
            cancelled = true;
        };
    }, [
        hybrid,
        hybridMode,
        isValidHybridPreview,
        photos,
        background,
        backgroundModes,
        backdropColors,
        effects,
    ]);

    const photoFrame = (index: number) => {
        const photo = photos[index];

        const backgroundMode =
            backgroundModes[index] ?? "original";

        const backdropColor =
            backdropColors[index] ?? "#E8E0D8";

        const effect =
            effects[index] ?? "original";

        const isBackgroundRemoved =
            backgroundMode === "remove";

        return (
            <div
                key={index}
                className="min-w-0 overflow-hidden"
                style={{
                    boxSizing: "border-box",
                    background: isLetter ? background : frameBorder,
                    border: isLetter
                        ? `2px solid ${accentColor}`
                        : "none",
                    padding: "3px",
                    transform: isScrapbook
                        ? `rotate(${index % 2 === 0 ? -0.7 : 0.7}deg)`
                        : undefined,
                    boxShadow: isScrapbook
                        ? "0 2px 7px rgba(41,35,33,0.12)"
                        : undefined,
                }}
            >
                <div
                    className="relative w-full overflow-hidden"
                    style={{
                        aspectRatio: "4 / 3",
                        background: isBackgroundRemoved
                            ? backdropColor
                            : background,
                    }}
                >
                    {photo ? (
                        <img
                            src={photo}
                            alt={`Preview photo ${index + 1}`}
                            className="absolute inset-0 h-full w-full object-cover"
                            style={{
                                filter: getEffectFilter(effect),
                            }}
                        />
                    ) : (
                        <div className="absolute inset-0 flex items-center justify-center bg-[#E8E0D8] font-mono text-[9px] tracking-widest text-[#A99A90]">
                            FRAME {String(index + 1).padStart(2, "0")}
                        </div>
                    )}
                </div>

                {(isLetter || isPolaroid) && (
                    <span
                        className="block py-1 text-center font-mono text-[7px] tracking-widest"
                        style={{ color: inkColor }}
                    >
                        {isLetter
                            ? index % 2 === 0
                                ? "TOGETHER"
                                : "ALWAYS"
                            : "OUR MOMENT"}
                    </span>
                )}
            </div>
        );
    };

    const renderPhotos = () => (
        <div
            className="grid w-full"
            style={{
                gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))`,
                gridTemplateRows: `repeat(${rows}, auto)`,
                alignItems: "start",
                gap: "8px",
                padding: "0 3px",
            }}
        >
            {Array.from(
                { length: totalSlots },
                (_, index) => photoFrame(index),
            )}
        </div>
    );

    return (
        <section className="flex flex-col items-center">
            {/* HEADER */}
            <div className="mb-5 flex w-full items-end justify-between border-b border-parchment pb-3">
                <div>
                    <div className="mb-1 flex items-center gap-2">
                        <Aperture
                            size={13}
                            className="text-tomato"
                        />

                        <span className="font-mono text-[9px] tracking-[0.2em] text-charcoal-muted">
                            DARKROOM MONITOR
                        </span>
                    </div>

                    <h3 className="font-display text-xl uppercase tracking-tight text-charcoal">
                        Your preview
                    </h3>
                </div>

                <div className="flex items-center gap-2">
                    <span className="relative flex h-2 w-2">
                        <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-film-green opacity-50" />
                        <span className="relative inline-flex h-2 w-2 rounded-full bg-film-green" />
                    </span>

                    <span className="font-mono text-[9px] tracking-widest text-film-green">
                        LIVE
                    </span>
                </div>
            </div>

            {/* PRINT PREVIEW */}
            {!selectedTemplate ? (
                <div className="flex aspect-[3/4] w-full max-w-sm flex-col items-center justify-center border border-dashed border-parchment bg-cream p-6 text-center">
                    <div className="mb-4 flex h-14 w-14 items-center justify-center border border-parchment bg-ivory text-tomato">
                        <Film size={26} />
                    </div>

                    <p className="font-display text-sm uppercase tracking-wide text-charcoal">
                        Waiting for your print
                    </p>

                    <p className="mt-2 max-w-[190px] text-xs leading-relaxed text-charcoal-muted">
                        Select a template from the print collection to see your preview.
                    </p>
                </div>
            ) : (
                <div className="relative w-full max-w-md">
                    {/* PAPER SHADOW */}
                    <div className="absolute inset-0 translate-x-2 translate-y-2 bg-charcoal/10" />

                    {isHybridTemplate ? (
                        isValidHybridPreview ? (
                            <canvas
                                ref={hybridCanvasRef}
                                className="relative block h-auto w-full shadow-[0_12px_40px_rgba(41,35,33,0.18)]"
                                aria-label="Hybrid photobooth live preview"
                                style={{
                                    aspectRatio: `${hybridMode?.width} / ${hybridMode?.height}`,
                                }}
                            />
                        ) : (
                            <div className="flex aspect-[3/4] w-full items-center justify-center border border-dashed border-parchment bg-cream p-6 text-center">
                                <p className="font-mono text-xs text-charcoal-muted">
                                    Hybrid template belum memiliki konfigurasi frame yang valid.
                                </p>
                            </div>
                        )
                    ) : (
                        /* LEGACY TEMPLATE PREVIEW */
                        <div
                            className="relative flex w-full flex-col overflow-hidden border border-black/5 p-3 shadow-[0_12px_40px_rgba(41,35,33,0.12)]"
                            style={{ background }}
                        >
                            {/* PRINT HEADER */}
                            <div
                                className="flex shrink-0 flex-col items-center justify-center py-3"
                                style={{ color: inkColor }}
                            >
                                <span className="font-display text-lg uppercase tracking-widest">
                                    {isLetter
                                        ? "LOVE LETTERS"
                                        : isPolaroid
                                            ? "POLAROID LOVE"
                                            : "TWOFRAME"}
                                </span>

                                <span className="mt-1 font-mono text-[8px] tracking-[0.25em]">
                                    {selectedTemplate.name.toUpperCase()}
                                </span>

                                <div
                                    className="mt-2 h-px w-10"
                                    style={{ background: accentColor }}
                                />
                            </div>

                            {/* PHOTO GRID */}
                            {renderPhotos()}

                            {/* PRINT FOOTER */}
                            <div
                                className="flex shrink-0 items-center justify-center py-3 font-mono text-[8px] tracking-[0.2em]"
                                style={{ color: inkColor }}
                            >
                                {config?.edition || "A MOMENT TO KEEP"}
                            </div>
                        </div>
                    )}
                </div>
            )}

            {/* PREVIEW METADATA */}
            <div className="mt-4 flex w-full items-center justify-between border-t border-parchment pt-3">
                <span className="font-mono text-[9px] tracking-widest text-charcoal-muted">
                    {selectedTemplate
                        ? isHybridTemplate
                            ? `HYBRID PRINT · ${sortedHybridFrames.length} FRAMES`
                            : `PHOTO 4:3 · GRID ${columns} × ${rows}`
                        : "TEMPLATE NOT SELECTED"}
                </span>

                <span className="font-mono text-[9px] tracking-widest text-tomato">
                    JAÉBOOTH®
                </span>
            </div>
        </section>
    );
}
