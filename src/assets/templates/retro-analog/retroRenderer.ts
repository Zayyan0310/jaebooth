import { RETRO_ILLUSTRATIONS } from "./retroIllustrations";
import { loadThemeSvg } from "../renderThemeSvg";

export interface RetroDecorationImages {
    camera: HTMLImageElement;
    filmReel: HTMLImageElement;
    star: HTMLImageElement;
    dateStamp: HTMLImageElement;
}

export async function loadRetroDecorations(): Promise<RetroDecorationImages> {
    const [camera, filmReel, star, dateStamp] = await Promise.all([
        loadThemeSvg(RETRO_ILLUSTRATIONS.camera),
        loadThemeSvg(RETRO_ILLUSTRATIONS.filmReel),
        loadThemeSvg(RETRO_ILLUSTRATIONS.star),
        loadThemeSvg(RETRO_ILLUSTRATIONS.dateStamp),
    ]);

    return {
        camera,
        filmReel,
        star,
        dateStamp,
    };
}

export function drawRetroHeader(
    ctx: CanvasRenderingContext2D,
    images: RetroDecorationImages,
    width: number,
    outerPadding: number,
    scale: number,
): void {
    ctx.save();

    // Vintage camera illustration.
    ctx.drawImage(
        images.camera,
        outerPadding + 2 * scale,
        outerPadding + 9 * scale,
        48 * scale,
        35 * scale,
    );

    // Small decorative sparkle.
    ctx.drawImage(
        images.star,
        outerPadding + 47 * scale,
        outerPadding + 8 * scale,
        11 * scale,
        11 * scale,
    );

    // Film reel illustration.
    ctx.drawImage(
        images.filmReel,
        width - outerPadding - 43 * scale,
        outerPadding + 7 * scale,
        40 * scale,
        40 * scale,
    );

    // Small accent beside the reel.
    ctx.drawImage(
        images.star,
        width - outerPadding - 13 * scale,
        outerPadding + 43 * scale,
        8 * scale,
        8 * scale,
    );

    ctx.restore();
}

export function drawRetroFooter(
    ctx: CanvasRenderingContext2D,
    images: RetroDecorationImages,
    width: number,
    canvasHeight: number,
    outerPadding: number,
    scale: number,
): void {
    ctx.save();

    // Main vintage star.
    ctx.drawImage(
        images.star,
        outerPadding + 3 * scale,
        canvasHeight - outerPadding - 27 * scale,
        21 * scale,
        21 * scale,
    );

    // Secondary sparkle.
    ctx.drawImage(
        images.star,
        outerPadding + 27 * scale,
        canvasHeight - outerPadding - 17 * scale,
        10 * scale,
        10 * scale,
    );

    // Printed film memory stamp.
    ctx.drawImage(
        images.dateStamp,
        width - outerPadding - 88 * scale,
        canvasHeight - outerPadding - 36 * scale,
        88 * scale,
        36 * scale,
    );

    ctx.restore();
}
