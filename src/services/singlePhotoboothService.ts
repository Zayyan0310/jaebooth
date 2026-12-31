import type { PhotoboothTemplate } from "../types/template";
import type { PhotoEffect } from "../components/single/SingleEffectStudio";
import { composeSinglePhotoboothImage } from "../components/single/SinglePhotoboothComposer";

export async function generateSinglePhotobooth(
    template: PhotoboothTemplate,
    photoUrls: string[],
    totalSlots: number,
    columns: number,
    rows: number,
    effects: PhotoEffect[] = [],
): Promise<Blob> {
    if (photoUrls.length !== totalSlots) {
        throw new Error(
            `Jumlah foto harus ${totalSlots}. Saat ini tersedia ${photoUrls.length} foto.`,
        );
    }

    if (columns * rows !== totalSlots) {
        throw new Error(
            "Konfigurasi layout foto tidak valid.",
        );
    }

    return composeSinglePhotoboothImage(
        template,
        photoUrls,
        totalSlots,
        columns,
        rows,
        effects,
    );
}
