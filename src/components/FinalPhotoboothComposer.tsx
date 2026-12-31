import type { PhotoboothTemplate } from "../types/template";
import type { SessionPhoto } from "../services/sessionService";
import type { LDRPhotoEditWithUrl } from "../types/ldrEffectStudio";

type LDRStudioRenderSettings = {
    background_mode: LDRPhotoEditWithUrl["background_mode"];
    backdrop_color: string;
    effect: LDRPhotoEditWithUrl["effect"];
};

type LDRRenderPhotoSettings = {
    background_mode: LDRPhotoEditWithUrl["background_mode"];
    backdrop_color: string;
    effect: LDRPhotoEditWithUrl["effect"];
    signed_url: string | null;
};

// ============================================
// IMAGE HELPERS
// ============================================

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

function drawContain(
    ctx: CanvasRenderingContext2D,
    image: HTMLImageElement,
    x: number,
    y: number,
    width: number,
    height: number,
    background: string,
) {
    const imageRatio = image.width / image.height;
    const targetRatio = width / height;

    let drawWidth = width;
    let drawHeight = height;

    if (imageRatio > targetRatio) {
        drawHeight = width / imageRatio;
    } else {
        drawWidth = height * imageRatio;
    }

    const drawX = x + (width - drawWidth) / 2;
    const drawY = y + (height - drawHeight) / 2;

    ctx.fillStyle = background;
    ctx.fillRect(x, y, width, height);

    ctx.drawImage(
        image,
        drawX,
        drawY,
        drawWidth,
        drawHeight,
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

function drawEmptySlot(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    width: number,
    height: number,
    background: string,
    inkColor: string,
) {
    ctx.save();

    ctx.fillStyle = background;
    ctx.fillRect(x, y, width, height);

    ctx.strokeStyle = "rgba(120, 100, 100, 0.35)";
    ctx.lineWidth = 2;
    ctx.setLineDash([8, 7]);

    ctx.strokeRect(
        x + 2,
        y + 2,
        width - 4,
        height - 4,
    );

    drawText(
        ctx,
        "PHOTO",
        x + width / 2,
        y + height / 2 + 5,
        Math.max(12, width * 0.055),
        inkColor,
    );

    ctx.restore();
}

// ============================================
// PHOTO EFFECTS
// ============================================

function getLDRCanvasEffectFilter(
    effect: LDRPhotoEditWithUrl["effect"],
): string {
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

// ============================================
// CANVAS DIMENSIONS
// ============================================

function getLDRCanvasHeight(
    width: number,
    layout: string,
    totalSlots: number,
): number {
    switch (layout) {
        case "vertical-strip": {
            const margin = width * 0.09;
            const photoWidth = width - margin * 2;
            const photoHeight = photoWidth * 0.75;

            const photoGapFactor = 0.012;

            return Math.ceil(
                (
                    margin * 2 +
                    photoHeight * totalSlots
                ) /
                (
                    0.78 -
                    photoGapFactor * (totalSlots - 1)
                ),
            );
        }

        case "vertical-4": {
            const rows = totalSlots / 2;
            const margin = width * 0.07;
            const columnGap = width * 0.035;

            const columnWidth =
                (width - margin * 2 - columnGap) / 2;

            const photoHeight = columnWidth * 0.75;
            const photoGap = width * 0.012;

            return Math.ceil(
                (
                    margin * 2 +
                    rows * photoHeight +
                    photoGap * (rows - 1)
                ) / 0.78,
            );
        }

        case "grid-2x2":
        case "scrapbook": {
            const columns = 2;
            const rows = Math.ceil(totalSlots / columns);
            const margin = width * 0.07;
            const gap = width * 0.035;

            const photoWidth =
                (width - margin * 2 - gap * (columns - 1)) /
                columns;

            const photoHeight = photoWidth * 0.75;

            const headerHeight = width * 0.13;
            const footerHeight = width * 0.12;

            return Math.ceil(
                margin * 2 +
                headerHeight +
                footerHeight +
                rows * photoHeight +
                gap * (rows - 1),
            );
        }

        case "polaroid":
        case "letter": {
            const columns = 2;
            const rows = Math.ceil(totalSlots / columns);

            const isLetter = layout === "letter";

            const margin = width * (
                isLetter ? 0.035 : 0.045
            );

            const cardGap = width * (
                isLetter ? 0.018 : 0.025
            );

            const cardWidth =
                (
                    width -
                    margin * 2 -
                    cardGap * (columns - 1)
                ) / columns;

            const padding = cardWidth * (
                isLetter ? 0.025 : 0.045
            );

            const captionRatio = isLetter ? 0.10 : 0.19;

            const photoWidth = cardWidth - padding * 2;
            const photoHeight = photoWidth * 0.75;

            const cardHeight =
                (photoHeight + padding) / (1 - captionRatio);

            const headerHeight = width * 0.09;
            const footerHeight = width * 0.08;

            return Math.ceil(
                margin * 2 +
                headerHeight +
                footerHeight +
                cardHeight * rows +
                cardGap * (rows - 1),
            );
        }

        default:
            return width * 2;
    }
}

// ============================================
// TEMPLATE DECORATIONS
// ============================================


function drawHeader(
    ctx: CanvasRenderingContext2D,
    template: PhotoboothTemplate,
    title = "JAÉBOOTH",
) {
    const config = template.configuration;
    const width = config.width;
    const height = ctx.canvas.height;

    // Small analog studio label
    drawText(
        ctx,
        "ANALOG PHOTO STUDIO",
        width / 2,
        height * 0.035,
        Math.max(10, width * 0.012),
        config.mutedInkColor,
        "Arial",
    );

    // Main collection title
    drawText(
        ctx,
        title,
        width / 2,
        height * 0.075,
        Math.max(18, width * 0.025),
        config.inkColor,
        "Georgia",
    );

    // Template name
    if (title === "JAÉBOOTH") {
        drawText(
            ctx,
            template.name.toUpperCase(),
            width / 2,
            height * 0.095,
            Math.max(9, width * 0.011),
            config.mutedInkColor,
            "Arial",
        );
    }

    // Editorial divider
    const centerX = width / 2;
    const lineY = height * 0.11;
    const lineWidth = width * 0.09;

    ctx.save();

    ctx.strokeStyle = config.accentColor;
    ctx.fillStyle = config.accentColor;
    ctx.lineWidth = Math.max(1, width * 0.0015);

    ctx.beginPath();
    ctx.moveTo(centerX - lineWidth / 2, lineY);
    ctx.lineTo(centerX + lineWidth / 2, lineY);
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(
        centerX,
        lineY,
        Math.max(2, width * 0.003),
        0,
        Math.PI * 2,
    );
    ctx.fill();

    ctx.restore();
}

function drawFooter(
    ctx: CanvasRenderingContext2D,
    template: PhotoboothTemplate,
    defaultText: string,
) {
    const config = template.configuration;
    const width = config.width;
    const height = ctx.canvas.height;
    const centerX = width / 2;

    // Decorative divider
    const lineY = height * 0.935;
    const lineWidth = width * 0.12;

    ctx.save();

    ctx.strokeStyle = config.accentColor;
    ctx.fillStyle = config.accentColor;
    ctx.lineWidth = Math.max(1, width * 0.0015);

    ctx.beginPath();
    ctx.moveTo(centerX - lineWidth / 2, lineY);
    ctx.lineTo(centerX + lineWidth / 2, lineY);
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(
        centerX,
        lineY,
        Math.max(2, width * 0.003),
        0,
        Math.PI * 2,
    );
    ctx.fill();

    ctx.restore();

    // Template edition
    drawText(
        ctx,
        config.edition || defaultText,
        centerX,
        height * 0.965,
        Math.max(14, width * 0.018),
        config.mutedInkColor,
        "Arial",
    );
}


// ============================================
// VERTICAL STRIP
// ============================================

function drawVerticalStrip(
    ctx: CanvasRenderingContext2D,
    images: (HTMLImageElement | null)[],
    template: PhotoboothTemplate,
    containPhotos = false,
    effects: (LDRRenderPhotoSettings | undefined)[] = [],
) {
    const config = template.configuration;
    const width = config.width;

    const margin = width * 0.09;
    const headerHeight = width * 0.11;
    const gap = Math.max(8, width * 0.012);

    const photoWidth = width - margin * 2;
    const photoHeight = photoWidth * 0.75;

    drawHeader(ctx, template);

    images.forEach((image, index) => {
        const x = margin;
        const y =
            margin + headerHeight +
            index * (photoHeight + gap);

        ctx.fillStyle = config.frameBorder;

        ctx.fillRect(
            x - 5,
            y - 5,
            photoWidth + 10,
            photoHeight + 10,
        );

        if (!image) {
            drawEmptySlot(
                ctx,
                x,
                y,
                photoWidth,
                photoHeight,
                config.background,
                config.mutedInkColor,
            );

            return;
        }

        const effect = effects[index];

        const isBackgroundRemoved =
            effect?.background_mode === "remove" &&
            Boolean(effect.signed_url);

        ctx.save();

        ctx.filter = getLDRCanvasEffectFilter(
            effect?.effect ?? "original",
        );

        if (isBackgroundRemoved) {
            const background =
                effect?.backdrop_color ?? config.background;

            ctx.fillStyle = background;

            ctx.fillRect(
                x,
                y,
                photoWidth,
                photoHeight,
            );

            drawContain(
                ctx,
                image,
                x,
                y,
                photoWidth,
                photoHeight,
                background,
            );
        } else if (containPhotos) {
            drawContain(
                ctx,
                image,
                x,
                y,
                photoWidth,
                photoHeight,
                config.background,
            );
        } else {
            drawCover(
                ctx,
                image,
                x,
                y,
                photoWidth,
                photoHeight,
            );
        }

        ctx.restore();
    });

    drawFooter(ctx, template, "A MOMENT TOGETHER");
}

// ============================================
// PARTICIPANT COLUMNS
// ============================================

function drawParticipantColumns(
    ctx: CanvasRenderingContext2D,
    images: (HTMLImageElement | null)[],
    template: PhotoboothTemplate,
    effects: (LDRRenderPhotoSettings | undefined)[] = [],
) {
    const config = template.configuration;
    const width = config.width;

    const photosPerParticipant = images.length / 2;

    const margin = width * 0.07;
    const headerHeight = width * 0.11;
    const columnGap = width * 0.035;
    const photoGap = Math.max(8, width * 0.012);

    const columnWidth =
        (width - margin * 2 - columnGap) / 2;

    const photoHeight = columnWidth * 0.75;

    drawHeader(ctx, template);

    for (let index = 0; index < photosPerParticipant; index++) {
        const y =
            margin +
            headerHeight +
            index * (photoHeight + photoGap);

        const leftImage = images[index * 2];
        const rightImage = images[index * 2 + 1];

        const leftX = margin;
        const rightX = margin + columnWidth + columnGap;

        ctx.fillStyle = config.frameBorder;

        ctx.fillRect(
            leftX - 4,
            y - 4,
            columnWidth + 8,
            photoHeight + 8,
        );

        ctx.fillRect(
            rightX - 4,
            y - 4,
            columnWidth + 8,
            photoHeight + 8,
        );

        const leftEffect = effects[index * 2];
        const rightEffect = effects[index * 2 + 1];

        const leftBackground =
            leftEffect?.background_mode === "remove" &&
            leftEffect.signed_url
                ? leftEffect.backdrop_color
                : config.background;

        const rightBackground =
            rightEffect?.background_mode === "remove" &&
            rightEffect.signed_url
                ? rightEffect.backdrop_color
                : config.background;

        if (!leftImage) {
            drawEmptySlot(
                ctx,
                leftX,
                y,
                columnWidth,
                photoHeight,
                config.background,
                config.mutedInkColor,
            );
        } else {
            ctx.save();

            ctx.filter = getLDRCanvasEffectFilter(
                leftEffect?.effect ?? "original",
            );

            drawContain(
                ctx,
                leftImage,
                leftX,
                y,
                columnWidth,
                photoHeight,
                leftBackground,
            );

            ctx.restore();
        }

        if (!rightImage) {
            drawEmptySlot(
                ctx,
                rightX,
                y,
                columnWidth,
                photoHeight,
                config.background,
                config.mutedInkColor,
            );
        } else {
            ctx.save();

            ctx.filter = getLDRCanvasEffectFilter(
                rightEffect?.effect ?? "original",
            );

            drawContain(
                ctx,
                rightImage,
                rightX,
                y,
                columnWidth,
                photoHeight,
                rightBackground,
            );

            ctx.restore();
        }
    }

    drawFooter(ctx, template, "TOGETHER, ALWAYS");
}

// ============================================
// GRID
// ============================================

function getGridDimensions(total: number) {
    const columns = 2;
    const rows = Math.ceil(total / columns);

    return { columns, rows };
}

function drawGrid(
    ctx: CanvasRenderingContext2D,
    images: (HTMLImageElement | null)[],
    template: PhotoboothTemplate,
    scrapbook = false,
    effects: (LDRRenderPhotoSettings | undefined)[] = [],
) {
    const config = template.configuration;
    const width = config.width;

    const margin = width * 0.07;
    const headerHeight = width * 0.13;

    const { columns } = getGridDimensions(images.length);

    const gap = width * 0.035;

    const photoWidth =
        (width - margin * 2 - gap * (columns - 1)) /
        columns;

    const photoHeight = photoWidth * 0.75;

    drawHeader(ctx, template);

    images.forEach((image, index) => {
        const column = index % columns;
        const row = Math.floor(index / columns);

        const x = margin + column * (photoWidth + gap);
        const y =
            margin + headerHeight +
            row * (photoHeight + gap);

        const effect = effects[index];

        const isBackgroundRemoved =
            effect?.background_mode === "remove" &&
            Boolean(effect.signed_url);

        const backgroundColor = isBackgroundRemoved
            ? effect.backdrop_color
            : config.background;

        if (scrapbook) {
            ctx.save();

            ctx.translate(
                x + photoWidth / 2,
                y + photoHeight / 2,
            );

            ctx.rotate(index % 2 === 0 ? -0.012 : 0.012);

            ctx.fillStyle = config.frameBorder;

            ctx.fillRect(
                -photoWidth / 2 - 9,
                -photoHeight / 2 - 9,
                photoWidth + 18,
                photoHeight + 18,
            );

            if (!image) {
                drawEmptySlot(
                    ctx,
                    -photoWidth / 2,
                    -photoHeight / 2,
                    photoWidth,
                    photoHeight,
                    config.background,
                    config.mutedInkColor,
                );

                ctx.restore();
                return;
            }

            ctx.save();

            ctx.filter = getLDRCanvasEffectFilter(
                effect?.effect ?? "original",
            );

            drawContain(
                ctx,
                image,
                -photoWidth / 2,
                -photoHeight / 2,
                photoWidth,
                photoHeight,
                backgroundColor,
            );

            ctx.restore();
            ctx.restore();
        } else {
            ctx.fillStyle = config.frameBorder;

            ctx.fillRect(
                x - 4,
                y - 4,
                photoWidth + 8,
                photoHeight + 8,
            );

            if (!image) {
                drawEmptySlot(
                    ctx,
                    x,
                    y,
                    photoWidth,
                    photoHeight,
                    config.background,
                    config.mutedInkColor,
                );

                return;
            }

            ctx.save();

            ctx.filter = getLDRCanvasEffectFilter(
                effect?.effect ?? "original",
            );

            drawContain(
                ctx,
                image,
                x,
                y,
                photoWidth,
                photoHeight,
                backgroundColor,
            );

            ctx.restore();
        }
    });

    drawFooter(ctx, template, "OUR LITTLE MOMENTS");
}

// ============================================
// POLAROID / LETTER CARDS
// ============================================

function drawPairCards(
    ctx: CanvasRenderingContext2D,
    images: (HTMLImageElement | null)[],
    template: PhotoboothTemplate,
    letter = false,
    columnsOverride?: number,
    fullWidthPhoto = false,
    effects: (LDRRenderPhotoSettings | undefined)[] = [],
) {
    const config = template.configuration;
    const width = config.width;

    const columns = columnsOverride ?? (
        letter
            ? 2
            : images.length >= 8
                ? 4
                : 2
    );

    const margin = width * (letter ? 0.035 : 0.045);
    const headerHeight = width * 0.09;
    const gap = width * (letter ? 0.018 : 0.025);

    const cardWidth =
        (width - margin * 2 - gap * (columns - 1)) /
        columns;

    const cardPadding = cardWidth * (
        letter ? 0.025 : 0.045
    );

    const captionRatio = letter ? 0.10 : 0.19;

    const basePhotoWidth = cardWidth - cardPadding * 2;
    const basePhotoHeight = basePhotoWidth * 0.75;

    const cardHeight =
        (basePhotoHeight + cardPadding) / (1 - captionRatio);

    drawHeader(
        ctx,
        template,
        letter ? "LOVE LETTERS" : "POLAROID LOVE",
    );

    images.forEach((image, index) => {
        const column = index % columns;
        const row = Math.floor(index / columns);

        const x = margin + column * (cardWidth + gap);
        const y =
            margin + headerHeight +
            row * (cardHeight + gap);

        const padding = cardWidth * (letter ? 0.025 : 0.045);
        const captionHeight = cardHeight * (letter ? 0.10 : 0.19);

        ctx.fillStyle = letter
            ? config.background
            : config.frameBorder;

        ctx.fillRect(x, y, cardWidth, cardHeight);

        if (letter) {
            ctx.strokeStyle = config.accentColor;
            ctx.lineWidth = 3;

            ctx.strokeRect(
                x + 2,
                y + 2,
                cardWidth - 4,
                cardHeight - 4,
            );
        }

        const maxPhotoHeight =
            cardHeight - padding - captionHeight;

        let photoWidth: number;
        let photoHeight: number;

        if (fullWidthPhoto) {
            photoWidth = cardWidth - padding * 2;
            photoHeight = maxPhotoHeight;
        } else {
            photoWidth = cardWidth - padding * 2;
            photoHeight = photoWidth * 0.75;

            if (photoHeight > maxPhotoHeight) {
                photoHeight = maxPhotoHeight;
                photoWidth = photoHeight * (4 / 3);
            }
        }

        const photoX = x + (cardWidth - photoWidth) / 2;
        const photoY = y + padding;

        const effect = effects[index];

        const isBackgroundRemoved =
            effect?.background_mode === "remove" &&
            Boolean(effect.signed_url);

        const backgroundColor = isBackgroundRemoved
            ? effect.backdrop_color
            : config.background;

        if (!image) {
            drawEmptySlot(
                ctx,
                photoX,
                photoY,
                photoWidth,
                photoHeight,
                config.background,
                config.mutedInkColor,
            );
        } else {
            ctx.save();

            ctx.filter = getLDRCanvasEffectFilter(
                effect?.effect ?? "original",
            );

            if (isBackgroundRemoved) {
                drawContain(
                    ctx,
                    image,
                    photoX,
                    photoY,
                    photoWidth,
                    photoHeight,
                    backgroundColor,
                );
            } else {
                ctx.fillStyle = backgroundColor;

                ctx.fillRect(
                    photoX,
                    photoY,
                    photoWidth,
                    photoHeight,
                );

                drawCover(
                    ctx,
                    image,
                    photoX,
                    photoY,
                    photoWidth,
                    photoHeight,
                );
            }

            ctx.restore();
        }

        drawText(
            ctx,
            letter
                ? index % 2 === 0 ? "TOGETHER" : "ALWAYS"
                : "OUR MOMENT",
            x + cardWidth / 2,
            y + cardHeight - captionHeight * 0.3,
            Math.max(12, width * 0.016),
            config.inkColor,
        );
    });

    drawFooter(
        ctx,
        template,
        letter ? "MADE FOR TWO" : "FOREVER IN FRAME",
    );
}

// ============================================
// SHARED CANVAS RENDERER
// ============================================

function renderLDRTemplate(
    template: PhotoboothTemplate,
    images: (HTMLImageElement | null)[],
    totalSlots: number,
    photoEdits: (LDRRenderPhotoSettings | undefined)[],
): HTMLCanvasElement {
    const config = template.configuration;

    const canvas = document.createElement("canvas");

    canvas.width = config.width;
    canvas.height = getLDRCanvasHeight(
        config.width,
        config.layout,
        totalSlots,
    );

    const ctx = canvas.getContext("2d");

    if (!ctx) {
        throw new Error(
            "Unable to create photobooth canvas.",
        );
    }

    ctx.fillStyle = config.background;

    ctx.fillRect(
        0,
        0,
        canvas.width,
        canvas.height,
    );

    switch (config.layout) {
        case "polaroid":
            drawPairCards(
                ctx,
                images,
                template,
                false,
                undefined,
                false,
                photoEdits,
            );
            break;

        case "letter":
            drawPairCards(
                ctx,
                images,
                template,
                true,
                undefined,
                false,
                photoEdits,
            );
            break;

        case "grid-2x2":
            drawGrid(
                ctx,
                images,
                template,
                false,
                photoEdits,
            );
            break;

        case "scrapbook":
            drawGrid(
                ctx,
                images,
                template,
                true,
                photoEdits,
            );
            break;

        case "vertical-4":
            drawParticipantColumns(
                ctx,
                images,
                template,
                photoEdits,
            );
            break;

        case "vertical-strip":
        default:
            drawVerticalStrip(
                ctx,
                images,
                template,
                false,
                photoEdits,
            );
            break;
    }

    return canvas;
}

// ============================================
// ORDER PHOTOS: A1, B1, A2, B2
// ============================================

function getOrderedLDRPhotos(
    photos: SessionPhoto[],
    creatorParticipantId: string,
    totalSlots: number,
): (SessionPhoto | null)[] {
    const photosPerParticipant = totalSlots / 2;

    const creatorPhotos = photos
        .filter(
            (photo) =>
                photo.participant_id === creatorParticipantId,
        )
        .sort((a, b) => a.photo_order - b.photo_order);

    const partnerPhotos = photos
        .filter(
            (photo) =>
                photo.participant_id !== creatorParticipantId,
        )
        .sort((a, b) => a.photo_order - b.photo_order);

    const orderedPhotos: (SessionPhoto | null)[] = [];

    for (
        let index = 1;
        index <= photosPerParticipant;
        index++
    ) {
        const creatorPhoto =
            creatorPhotos.find(
                (photo) => photo.photo_order === index,
            ) ?? null;

        const partnerPhoto =
            partnerPhotos.find(
                (photo) => photo.photo_order === index,
            ) ?? null;

        orderedPhotos.push(
            creatorPhoto,
            partnerPhoto,
        );
    }

    return orderedPhotos;
}

// ============================================
// LOAD ORDERED IMAGES
// ============================================

async function loadOrderedLDRImages(
    orderedPhotos: (SessionPhoto | null)[],
    photoEdits: LDRPhotoEditWithUrl[],
    allowOriginalFallback: boolean,
    studioSettings?: LDRStudioRenderSettings,
): Promise<{
    images: (HTMLImageElement | null)[];
    orderedPhotoEdits: (LDRPhotoEditWithUrl | undefined)[];
}> {
    const orderedPhotoEdits = orderedPhotos.map((photo) =>
        photo
            ? photoEdits.find(
                (edit) => edit.photo_id === photo.id,
            )
            : undefined,
    );

    const images = await Promise.all(
        orderedPhotos.map(async (photo, index) => {
            if (!photo) {
                return null;
            }

            const edit = orderedPhotoEdits[index];

            const shouldRemoveBackground = studioSettings
                ? studioSettings.background_mode === "remove"
                : edit?.background_mode === "remove";

            if (shouldRemoveBackground) {
                if (!edit?.signed_url) {
                    if (!allowOriginalFallback) {
                        throw new Error(
                            `Edited image is unavailable for photo ${photo.id}.`,
                        );
                    }

                    return loadImage(photo.signed_url);
                }

                try {
                    return await loadImage(edit.signed_url);
                } catch (error) {
                    if (!allowOriginalFallback) {
                        throw error;
                    }

                    return loadImage(photo.signed_url);
                }
            }

            return loadImage(photo.signed_url);
        }),
    );

    return {
        images,
        orderedPhotoEdits,
    };
}

function getLDRRenderPhotoSettings(
    orderedPhotoEdits: (LDRPhotoEditWithUrl | undefined)[],
    studioSettings?: LDRStudioRenderSettings,
): (LDRRenderPhotoSettings | undefined)[] {
    return orderedPhotoEdits.map((edit) => {
        if (!edit && !studioSettings) {
            return undefined;
        }

        const hasTransparentImage = Boolean(edit?.signed_url);

        return {
            background_mode: studioSettings
                ? studioSettings.background_mode === "remove" &&
                  hasTransparentImage
                    ? "remove"
                    : "original"
                : edit?.background_mode ?? "original",

            backdrop_color:
                studioSettings?.backdrop_color ??
                edit?.backdrop_color ??
                "#F4EEE5",

            effect:
                studioSettings?.effect ??
                edit?.effect ??
                "original",

            signed_url: edit?.signed_url ?? null,
        };
    });
}

// ============================================
// FINAL COMPOSITION
// ============================================

export async function composeFinalPhotoboothImage(
    template: PhotoboothTemplate,
    photos: SessionPhoto[],
    creatorParticipantId: string,
    totalSlots: number,
    photoEdits: LDRPhotoEditWithUrl[] = [],
    studioSettings?: LDRStudioRenderSettings,
): Promise<Blob> {
    if (!creatorParticipantId) {
        throw new Error("Creator participant ID is missing.");
    }

    if (
        !Number.isInteger(totalSlots) ||
        totalSlots < 2 ||
        totalSlots > 12 ||
        totalSlots % 2 !== 0
    ) {
        throw new Error(
            "Template must contain 2–12 even photo slots.",
        );
    }

    const photosPerParticipant = totalSlots / 2;

    const creatorPhotos = photos
        .filter(
            (photo) =>
                photo.participant_id === creatorParticipantId,
        )
        .sort((a, b) => a.photo_order - b.photo_order);

    const partnerPhotos = photos
        .filter(
            (photo) =>
                photo.participant_id !== creatorParticipantId,
        )
        .sort((a, b) => a.photo_order - b.photo_order);

    if (
        creatorPhotos.length !== photosPerParticipant ||
        partnerPhotos.length !== photosPerParticipant
    ) {
        throw new Error(
            `Both participants must upload ${photosPerParticipant} photos first.`,
        );
    }

    for (
        let index = 0;
        index < photosPerParticipant;
        index++
    ) {
        if (
            creatorPhotos[index].photo_order !== index + 1 ||
            partnerPhotos[index].photo_order !== index + 1
        ) {
            throw new Error(
                "Some photo slots are missing. Please check the photos.",
            );
        }
    }

    const orderedPhotos: SessionPhoto[] = [];

    for (
        let index = 0;
        index < photosPerParticipant;
        index++
    ) {
        orderedPhotos.push(
            creatorPhotos[index],
            partnerPhotos[index],
        );
    }

    const {
        images,
        orderedPhotoEdits,
    } = await loadOrderedLDRImages(
        orderedPhotos,
        photoEdits,
        false, // Untuk preview gunakan true
        studioSettings,
    );

    const renderPhotoSettings = getLDRRenderPhotoSettings(
        orderedPhotoEdits,
        studioSettings,
    );

    const canvas = renderLDRTemplate(
        template,
        images,
        totalSlots,
        renderPhotoSettings,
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
            0.88,
        );
    });
}

// ============================================
// PARTIAL STUDIO PREVIEW
// ============================================

export async function composeLDRPhotoboothPreview(
    template: PhotoboothTemplate,
    photos: SessionPhoto[],
    creatorParticipantId: string,
    totalSlots: number,
    photoEdits: LDRPhotoEditWithUrl[] = [],
    studioSettings?: LDRStudioRenderSettings,
): Promise<string> {
    if (!creatorParticipantId) {
        throw new Error("Creator participant ID is missing.");
    }

    if (
        !Number.isInteger(totalSlots) ||
        totalSlots < 2 ||
        totalSlots > 12 ||
        totalSlots % 2 !== 0
    ) {
        throw new Error(
            "Template must contain 2–12 even photo slots.",
        );
    }

    const orderedPhotos = getOrderedLDRPhotos(
        photos,
        creatorParticipantId,
        totalSlots,
    );

    const {
        images,
        orderedPhotoEdits,
    } = await loadOrderedLDRImages(
        orderedPhotos,
        photoEdits,
        true,
        studioSettings,
    );

    const renderPhotoSettings = getLDRRenderPhotoSettings(
        orderedPhotoEdits,
        studioSettings,
    );

    const canvas = renderLDRTemplate(
        template,
        images,
        totalSlots,
        renderPhotoSettings,
    );

    return canvas.toDataURL("image/jpeg", 0.88);
}
