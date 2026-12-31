import type { PhotoboothTemplate } from "../../types/template";
import type { HybridPhotoFrame } from "../../types/hybridTemplate";
import type { PhotoEffect } from "./SingleEffectStudio";
import { drawPaperTexture } from "../../assets/templates/renderThemeSvg";

import {
    drawRetroFooter,
    drawRetroHeader,
    loadRetroDecorations,
    type RetroDecorationImages,
} from "../../assets/templates/retro-analog/retroRenderer";

function loadImage(url: string): Promise<HTMLImageElement> {
    return new Promise((resolve, reject) => {
        const image = new Image();
        image.crossOrigin = "anonymous";

        image.onload = () => resolve(image);
        image.onerror = () =>
            reject(new Error("Failed to load a photobooth image."));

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

function drawText(
    ctx: CanvasRenderingContext2D,
    text: string,
    x: number,
    y: number,
    size: number,
    color: string,
    font = "Georgia",
) {
    ctx.fillStyle = color;
    ctx.font = `${size}px ${font}`;
    ctx.textAlign = "center";
    ctx.fillText(text, x, y);
}

function drawHeaderDecoration(
    ctx: CanvasRenderingContext2D,
    width: number,
    outerPadding: number,
    scale: number,
    accentColor: string,
) {
    const centerX = width / 2;

    ctx.save();

    ctx.strokeStyle = accentColor;
    ctx.fillStyle = accentColor;
    ctx.lineWidth = 0.7 * scale;

    // Small editorial divider beneath the template title.
    const lineY = outerPadding + 56 * scale;
    const lineWidth = 34 * scale;

    ctx.beginPath();
    ctx.moveTo(centerX - lineWidth / 2, lineY);
    ctx.lineTo(centerX + lineWidth / 2, lineY);
    ctx.stroke();

    // Small analog registration dots.
    const dotY = outerPadding + 56 * scale;

    ctx.beginPath();
    ctx.arc(
        centerX - lineWidth / 2 - 5 * scale,
        dotY,
        1.3 * scale,
        0,
        Math.PI * 2,
    );
    ctx.arc(
        centerX + lineWidth / 2 + 5 * scale,
        dotY,
        1.3 * scale,
        0,
        Math.PI * 2,
    );
    ctx.fill();

    ctx.restore();
}

function drawFooterDecoration(
    ctx: CanvasRenderingContext2D,
    width: number,
    canvasHeight: number,
    outerPadding: number,
    scale: number,
    accentColor: string,
) {
    const centerX = width / 2;
    const lineY = canvasHeight - outerPadding - 25 * scale;
    const lineWidth = 48 * scale;

    ctx.save();

    ctx.strokeStyle = accentColor;
    ctx.fillStyle = accentColor;
    ctx.lineWidth = 0.6 * scale;

    ctx.beginPath();
    ctx.moveTo(centerX - lineWidth / 2, lineY);
    ctx.lineTo(centerX + lineWidth / 2, lineY);
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(centerX, lineY, 1.5 * scale, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
}

function drawRetroFilmDetails(
    ctx: CanvasRenderingContext2D,
    width: number,
    outerPadding: number,
    gridY: number,
    frameHeight: number,
    gap: number,
    rows: number,
    scale: number,
) {
    ctx.save();

    const ink = "#29251F";
    const accent = "#D9533D";
    const muted = "#786E62";

    ctx.textBaseline = "middle";

    for (let row = 0; row < rows; row++) {
        const rowY = gridY + row * (frameHeight + gap);

        // Film perforations on the left margin.
        ctx.fillStyle = accent;

        for (let hole = 0; hole < 4; hole++) {
            ctx.fillRect(
                outerPadding + 1 * scale,
                rowY + (10 + hole * 10) * scale,
                3.5 * scale,
                5 * scale,
            );
        }

        // Frame numbering.
        ctx.fillStyle = ink;
        ctx.font = `bold ${5.5 * scale}px monospace`;
        ctx.textAlign = "center";

        ctx.fillText(
            String(row + 1).padStart(2, "0"),
            outerPadding + 10 * scale,
            rowY + 15 * scale,
        );

        // Small registration mark.
        ctx.fillStyle = accent;
        ctx.beginPath();
        ctx.arc(
            outerPadding + 10 * scale,
            rowY + 25 * scale,
            1.2 * scale,
            0,
            Math.PI * 2,
        );
        ctx.fill();
    }

    // Vertical editorial label on the right margin.
    const gridHeight = rows * frameHeight + (rows - 1) * gap;

    ctx.save();

    ctx.translate(
        width - outerPadding - 7 * scale,
        gridY + gridHeight / 2,
    );

    ctx.rotate(Math.PI / 2);

    ctx.fillStyle = muted;
    ctx.font = `bold ${5 * scale}px monospace`;
    ctx.textAlign = "center";
    ctx.fillText(
        "CAPTURE EVERY MOMENT",
        0,
        0,
        gridHeight - 20 * scale,
    );

    ctx.restore();

    // Film stock metadata in the footer's left area.
    ctx.fillStyle = accent;
    ctx.font = `bold ${5 * scale}px monospace`;
    ctx.textAlign = "left";

    ctx.fillText(
        "RETRO 400",
        outerPadding + 34 * scale,
        gridY + gridHeight + 0 * scale,
    );

    ctx.restore();
}

function getSingleGridMetrics(
    width: number,
    columns: number,
    rows: number,
    layout: string,
) {
    const scale = width / 384;

    const outerPadding = 12 * scale;
    const headerHeight = 64 * scale;
    const footerHeight = 36 * scale;
    const gap = 8 * scale;
    const gridPadding = 3 * scale;

    const isLetter = layout === "letter";
    const isPolaroid = layout === "polaroid";

    const gridWidth = width -
        outerPadding * 2 -
        gridPadding * 2;

    const frameWidth = (gridWidth - gap * (columns - 1)) / columns;

    const borderWidth = isLetter ? 2 * scale : 0;
    const padding = 3 * scale;
    const captionHeight = isLetter || isPolaroid ? 18 * scale : 0;

    // Area foto selalu menggunakan rasio 4:3.
    const photoWidth = frameWidth -
        padding * 2 -
        borderWidth * 2;

    const photoHeight = photoWidth * (3 / 4);

    const frameHeight = photoHeight +
        padding * 2 +
        borderWidth * 2 +
        captionHeight;

    const gridHeight = frameHeight * rows +
        gap * (rows - 1);

    const canvasHeight = outerPadding * 2 +
        headerHeight +
        gridHeight +
        footerHeight;

    return {
        scale,
        outerPadding,
        headerHeight,
        footerHeight,
        gap,
        gridPadding,
        gridWidth,
        frameWidth,
        frameHeight,
        borderWidth,
        padding,
        captionHeight,
        photoWidth,
        photoHeight,
        canvasHeight,
        isLetter,
        isPolaroid,
    };
}

function getCanvasEffectFilter(effect: PhotoEffect): string {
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

function drawSingleGrid(
    ctx: CanvasRenderingContext2D,
    images: HTMLImageElement[],
    template: PhotoboothTemplate,
    columns: number,
    rows: number,
    effects: PhotoEffect[] = [],
    retroDecorations: RetroDecorationImages | null = null,
) {
    const config = template.configuration;
    const width = config.width;

    const metrics = getSingleGridMetrics(
        width,
        columns,
        rows,
        config.layout,
    );

    const {
        scale,
        outerPadding,
        headerHeight,
        gap,
        gridPadding,
        frameWidth,
        frameHeight,
        borderWidth,
        padding,
        photoWidth,
        photoHeight,
        canvasHeight,
        isLetter,
        isPolaroid,
    } = metrics;

    const isScrapbook = config.layout === "scrapbook";

    // PAPER BACKGROUND
    ctx.fillStyle = config.background;
    ctx.fillRect(0, 0, width, canvasHeight);

    // RETRO ANALOG PAPER TEXTURE
    if (config.theme === "retro-analog") {
        drawPaperTexture(
            ctx,
            width,
            canvasHeight,
            scale,
        );
    }

    // HEADER EYEBROW
    const isRetroAnalog = config.theme === "retro-analog";

    drawText(
        ctx,
        isRetroAnalog ? "THE ANALOG PHOTO EXPERIENCE" : "ANALOG PHOTO STUDIO",
        width / 2,
        outerPadding + 9 * scale,
        (isRetroAnalog ? 7.5 : 6.5) * scale,
        config.accentColor,
        "Arial",
    );

    // MAIN BRAND TITLE
    const title = isLetter
        ? "LOVE LETTERS"
        : isPolaroid
        ? "POLAROID LOVE"
        : "JAÉBOOTH";

    drawText(
        ctx,
        title,
        width / 2,
        outerPadding + 32 * scale,
        (isRetroAnalog ? 25 : isLetter || isPolaroid ? 17 : 20) * scale,
        config.inkColor,
        "Georgia",
    );

    // TEMPLATE NAME
    ctx.font = `${(isRetroAnalog ? 9 : 7.5) * scale}px Arial`;
    ctx.textAlign = "center";
    ctx.fillStyle = config.accentColor;

    ctx.fillText(
        template.name.toUpperCase(),
        width / 2,
        outerPadding + 47 * scale,
    );

    // EDITORIAL HEADER DECORATION
    drawHeaderDecoration(
        ctx,
        width,
        outerPadding,
        scale,
        config.accentColor,
    );

    // RETRO ANALOG HEADER ILLUSTRATIONS
    if (config.theme === "retro-analog" && retroDecorations) {
        drawRetroHeader(
            ctx,
            retroDecorations,
            width,
            outerPadding,
            scale,
        );
    }

    // PHOTO GRID
    const gridX = outerPadding + gridPadding;
    const gridY = outerPadding + headerHeight;

    images.forEach((image, index) => {
        const column = index % columns;
        const row = Math.floor(index / columns);

        const x = gridX + column * (frameWidth + gap);
        const y = gridY + row * (frameHeight + gap);

        ctx.save();

        if (isScrapbook) {
            ctx.translate(
                x + frameWidth / 2,
                y + frameHeight / 2,
            );

            ctx.rotate(
                index % 2 === 0 ? -0.012 : 0.012,
            );

            ctx.translate(
                -(x + frameWidth / 2),
                -(y + frameHeight / 2),
            );

            ctx.shadowColor = "rgba(41,35,33,0.12)";
            ctx.shadowBlur = 7 * scale;
            ctx.shadowOffsetY = 2 * scale;
        }

        // FRAME
        ctx.fillStyle = isLetter ? config.background : config.frameBorder;

        ctx.fillRect(
            x,
            y,
            frameWidth,
            frameHeight,
        );

        if (isLetter) {
            ctx.strokeStyle = config.accentColor;
            ctx.lineWidth = borderWidth;

            ctx.strokeRect(
                x + borderWidth / 2,
                y + borderWidth / 2,
                frameWidth - borderWidth,
                frameHeight - borderWidth,
            );
        }

        // PHOTO: RATIO 4:3, UNCHANGED.
        const photoX = x + padding + borderWidth;
        const photoY = y + padding + borderWidth;

        ctx.save();

        ctx.filter = getCanvasEffectFilter(
            effects[index] ?? "original",
        );

        drawCover(
            ctx,
            image,
            photoX,
            photoY,
            photoWidth,
            photoHeight,
        );

        ctx.restore();

        // TEMPLATE CAPTION
        if (isLetter || isPolaroid) {
            const caption = isLetter
                ? index % 2 === 0 ? "TOGETHER" : "ALWAYS"
                : "OUR MOMENT";

            drawText(
                ctx,
                caption,
                x + frameWidth / 2,
                y + frameHeight - 5 * scale,
                7 * scale,
                config.inkColor,
                "Arial",
            );
        }

        ctx.restore();
    });

    // RETRO ANALOG FILM DETAILS
    if (config.theme === "retro-analog") {
        drawRetroFilmDetails(
            ctx,
            width,
            outerPadding,
            outerPadding + headerHeight,
            frameHeight,
            gap,
            rows,
            scale,
        );
    }

    // FOOTER DECORATION
    drawFooterDecoration(
        ctx,
        width,
        canvasHeight,
        outerPadding,
        scale,
        config.accentColor,
    );

    // RETRO ANALOG FOOTER ILLUSTRATIONS
    if (config.theme === "retro-analog" && retroDecorations) {
        drawRetroFooter(
            ctx,
            retroDecorations,
            width,
            canvasHeight,
            outerPadding,
            scale,
        );
    }

    // FOOTER EDITION
    drawText(
        ctx,
        config.edition || "A MOMENT TO KEEP",
        width / 2,
        canvasHeight - outerPadding - 12 * scale,
        8 * scale,
        config.inkColor,
        "Arial",
    );
}

async function composeHybridSingleImage(
    template: PhotoboothTemplate,
    photoUrls: string[],
    effects: PhotoEffect[],
): Promise<Blob> {
    const hybrid = template.configuration.hybrid;
    const modeConfig = hybrid?.modes.single;

    if (!hybrid?.enabled || !modeConfig) {
        throw new Error("Hybrid Single configuration is unavailable.");
    }

    const frames = [...modeConfig.photoFrames].sort(
        (a, b) => a.order - b.order,
    );

    if (frames.length !== photoUrls.length) {
        throw new Error(
            `Hybrid template requires ${frames.length} photo frames, but received ${photoUrls.length} photos.`,
        );
    }

    const width = modeConfig.width;
    const height = modeConfig.height;

    if (width <= 0 || height <= 0) {
        throw new Error("Hybrid canvas dimensions are invalid.");
    }

    const [photos, background, overlay] = await Promise.all([
        Promise.all(photoUrls.map(loadImage)),
        hybrid.assets.backgroundUrl
            ? loadImage(hybrid.assets.backgroundUrl)
            : Promise.resolve(null),
        hybrid.assets.overlayUrl
            ? loadImage(hybrid.assets.overlayUrl)
            : Promise.resolve(null),
    ]);

    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;

    const ctx = canvas.getContext("2d");

    if (!ctx) {
        throw new Error("Unable to create hybrid canvas.");
    }

    // 1. BACKGROUND
    ctx.fillStyle = template.configuration.background;
    ctx.fillRect(0, 0, width, height);

    if (background) {
        ctx.drawImage(background, 0, 0, width, height);
    }

    // 2. PHOTO FRAMES
    frames.forEach((frame: HybridPhotoFrame, index) => {
        const photo = photos[index];
        const seamBleed = 1.5;

        ctx.save();

        const centerX = frame.x + frame.width / 2;
        const centerY = frame.y + frame.height / 2;

        ctx.translate(centerX, centerY);

        ctx.rotate(
            ((frame.rotation ?? 0) * Math.PI) / 180,
        );

        // Extended clipping boundary to prevent white seams.
        ctx.beginPath();

        ctx.rect(
            -frame.width / 2 - seamBleed,
            -frame.height / 2 - seamBleed,
            frame.width + seamBleed * 2,
            frame.height + seamBleed * 2,
        );

        ctx.clip();

        // Base frame background.
        ctx.fillStyle = template.configuration.background;

        ctx.fillRect(
            -frame.width / 2,
            -frame.height / 2,
            frame.width,
            frame.height,
        );

        // Draw photo with the selected effect.
        ctx.filter = getCanvasEffectFilter(
            effects[index] ?? "original",
        );

        drawCover(
            ctx,
            photo,
            -frame.width / 2 - seamBleed,
            -frame.height / 2 - seamBleed,
            frame.width + seamBleed * 2,
            frame.height + seamBleed * 2,
        );

        ctx.restore();
    });

    // 3. TRANSPARENT OVERLAY
    if (overlay) {
        ctx.drawImage(overlay, 0, 0, width, height);
    }

    // 4. EXPORT JPEG
    return new Promise((resolve, reject) => {
        canvas.toBlob(
            (blob) => {
                if (!blob) {
                    reject(
                        new Error(
                            "Failed to generate hybrid JPEG image.",
                        ),
                    );
                    return;
                }

                resolve(blob);
            },
            "image/jpeg",
            0.92,
        );
    });
}

export async function composeSinglePhotoboothImage(
    template: PhotoboothTemplate,
    photoUrls: string[],
    totalSlots: number,
    columns: number,
    rows: number,
    effects: PhotoEffect[] = [],
): Promise<Blob> {
    const validLayouts = [
        { totalSlots: 2, columns: 1, rows: 2 },
        { totalSlots: 3, columns: 1, rows: 3 },
        { totalSlots: 4, columns: 1, rows: 4 },
        { totalSlots: 4, columns: 2, rows: 2 },
        { totalSlots: 6, columns: 2, rows: 3 },
        { totalSlots: 8, columns: 2, rows: 4 },
    ];

    const isValidLayout = validLayouts.some(
        (layout) =>
            layout.totalSlots === totalSlots &&
            layout.columns === columns &&
            layout.rows === rows,
    );

    if (!isValidLayout) {
        throw new Error("Photobooth layout is not valid.");
    }

    if (photoUrls.length !== totalSlots) {
        throw new Error(
            `Please provide exactly ${totalSlots} photos.`,
        );
    }

    const config = template.configuration;

    const hybridSingle = config.hybrid?.modes.single;

    // HYBRID TEMPLATE VALIDATION
    if (config.hybrid?.enabled) {
        if (!hybridSingle || hybridSingle.photoFrames.length === 0) {
            throw new Error(
                "Hybrid Single template has no photo frames configured.",
            );
        }

        if (hybridSingle.photoFrames.length !== totalSlots) {
            throw new Error(
                `Hybrid template requires ${hybridSingle.photoFrames.length} photo frames, but the selected layout uses ${totalSlots} photos.`,
            );
        }

        return composeHybridSingleImage(
            template,
            photoUrls,
            effects,
        );
    }

    // LEGACY TEMPLATE VALIDATION
    if (config.photoSlots !== totalSlots) {
        throw new Error(
            "Selected template is not compatible with this photo layout.",
        );
    }

    const images = await Promise.all(
        photoUrls.map((url) => loadImage(url)),
    );

    const metrics = getSingleGridMetrics(
        config.width,
        columns,
        rows,
        config.layout,
    );

    const canvas = document.createElement("canvas");

    canvas.width = config.width;
    canvas.height = Math.round(metrics.canvasHeight);

    const ctx = canvas.getContext("2d");

    if (!ctx) {
        throw new Error("Unable to create hybrid canvas.");
    }

    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = "high";

    const retroDecorations = config.theme === "retro-analog"
        ? await loadRetroDecorations()
        : null;

    drawSingleGrid(
        ctx,
        images,
        template,
        columns,
        rows,
        effects,
        retroDecorations,
    );

    return new Promise((resolve, reject) => {
        canvas.toBlob(
            (blob) => {
                if (!blob) {
                    reject(
                        new Error(
                            "Failed to generate final JPEG image.",
                        ),
                    );
                    return;
                }

                resolve(blob);
            },
            "image/jpeg",
            0.92,
        );
    });
}
