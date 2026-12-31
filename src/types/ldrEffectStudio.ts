export type LDRBackgroundMode = "original" | "remove";

export type LDRPhotoEffect =
    | "original"
    | "vintage"
    | "monochrome"
    | "warm"
    | "cool"
    | "soft-glow"
    | "bright"
    | "contrast";

export interface LDRBackdropOption {
    id: string;
    name: string;
    color: string;
}

export const LDR_BACKDROP_OPTIONS: LDRBackdropOption[] = [
    { id: "ivory", name: "Ivory", color: "#F4EEE5" },
    { id: "dusty-rose", name: "Dusty Rose", color: "#D9B5B0" },
    { id: "burgundy", name: "Burgundy", color: "#6D2932" },
    { id: "sky-blue", name: "Sky Blue", color: "#B9D2E2" },
    { id: "sage", name: "Sage", color: "#AAB8A0" },
    { id: "warm-beige", name: "Warm Beige", color: "#DCC7AD" },
    { id: "lavender", name: "Lavender", color: "#C9BEDB" },
    { id: "charcoal", name: "Charcoal", color: "#393638" },
];

export interface LDRPhotoEdit {
    photo_id: string;
    background_mode: LDRBackgroundMode;
    backdrop_color: string;
    effect: LDRPhotoEffect;
    edited_storage_path: string | null;
    updated_at: string;
}

export interface LDRPhotoEditWithUrl extends LDRPhotoEdit {
    signed_url: string | null;
}

export interface LDRPhotoEditUpdate {
    background_mode?: LDRBackgroundMode;
    backdrop_color?: string;
    effect: LDRPhotoEffect;
    edited_storage_path?: string | null;
}
