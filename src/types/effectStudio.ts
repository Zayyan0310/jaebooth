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
