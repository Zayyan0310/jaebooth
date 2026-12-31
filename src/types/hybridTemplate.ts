export type HybridTemplateMode = "single" | "ldr";

export type HybridAssetType = "background" | "overlay";

export interface HybridTemplateAssets {
    backgroundUrl: string | null;
    overlayUrl: string | null;
}

export interface HybridPhotoFrame {
    id: string;
    label: string;

    // Koordinat berdasarkan ukuran kanvas template.
    x: number;
    y: number;
    width: number;
    height: number;

    // Urutan foto dalam hasil akhir.
    order: number;

    // Rotasi opsional dalam derajat.
    rotation?: number;
}

export interface HybridModeConfiguration {
    width: number;
    height: number;
    photoFrames: HybridPhotoFrame[];
}

export interface HybridTemplateConfiguration {
    enabled: boolean;

    assets: HybridTemplateAssets;

    modes: {
        single?: HybridModeConfiguration;
        ldr?: HybridModeConfiguration;
    };
}

export interface HybridAssetUploadResult {
    url: string;
    path: string;
    type: HybridAssetType;
}
