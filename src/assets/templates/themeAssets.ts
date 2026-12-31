import type { TemplateTheme } from "../../types/template";

export interface ThemeAssetDefinition {
    theme: TemplateTheme;
    name: string;
    background: string;
    primaryColor: string;
    secondaryColor: string;
    accentColor: string;
    illustrationStyle: "hand-drawn" | "editorial" | "playful";
    headerDecoration: string;
    footerDecoration: string;
    accentDecorations: string[];
}

export const THEME_ASSETS: Record<
    TemplateTheme,
    ThemeAssetDefinition
> = {
    "retro-analog": {
        theme: "retro-analog",
        name: "Retro Analog",
        background: "#F0E8D8",
        primaryColor: "#29251F",
        secondaryColor: "#7894A1",
        accentColor: "#D9533D",
        illustrationStyle: "editorial",
        headerDecoration: "film-label",
        footerDecoration: "date-stamp",
        accentDecorations: [
            "film-reel",
            "camera",
            "film-sprocket",
        ],
    },

    "cartoon-world": {
        theme: "cartoon-world",
        name: "Cartoon World",
        background: "#FFF4D9",
        primaryColor: "#333044",
        secondaryColor: "#8CC7C1",
        accentColor: "#F28B66",
        illustrationStyle: "playful",
        headerDecoration: "cartoon-title",
        footerDecoration: "doodle-signature",
        accentDecorations: [
            "sparkle",
            "star",
            "cloud",
        ],
    },

    valentine: {
        theme: "valentine",
        name: "Valentine",
        background: "#F9E8E5",
        primaryColor: "#6D2932",
        secondaryColor: "#D99A9D",
        accentColor: "#C94F63",
        illustrationStyle: "hand-drawn",
        headerDecoration: "love-letter",
        footerDecoration: "postmark",
        accentDecorations: [
            "ribbon",
            "flower",
            "envelope",
        ],
    },

    halloween: {
        theme: "halloween",
        name: "Halloween",
        background: "#292332",
        primaryColor: "#F4E5C8",
        secondaryColor: "#A77BCE",
        accentColor: "#E98A3B",
        illustrationStyle: "hand-drawn",
        headerDecoration: "haunted-label",
        footerDecoration: "moon-stamp",
        accentDecorations: [
            "ghost",
            "pumpkin",
            "bat",
        ],
    },

    birthday: {
        theme: "birthday",
        name: "Happy Birthday",
        background: "#F9EEDC",
        primaryColor: "#51405E",
        secondaryColor: "#E8A5A0",
        accentColor: "#E7B94F",
        illustrationStyle: "playful",
        headerDecoration: "birthday-banner",
        footerDecoration: "cake-stamp",
        accentDecorations: [
            "balloon",
            "confetti",
            "birthday-cake",
        ],
    },

    "eid-al-fitr": {
        theme: "eid-al-fitr",
        name: "Idul Fitri",
        background: "#F2EBDD",
        primaryColor: "#315B48",
        secondaryColor: "#B99A5B",
        accentColor: "#789477",
        illustrationStyle: "editorial",
        headerDecoration: "eid-greeting",
        footerDecoration: "ketupat-stamp",
        accentDecorations: [
            "ketupat",
            "lantern",
            "crescent",
        ],
    },

    "eid-al-adha": {
        theme: "eid-al-adha",
        name: "Idul Adha",
        background: "#EEE9DF",
        primaryColor: "#465B4A",
        secondaryColor: "#B79A70",
        accentColor: "#A66F56",
        illustrationStyle: "hand-drawn",
        headerDecoration: "adha-greeting",
        footerDecoration: "sheep-stamp",
        accentDecorations: [
            "sheep",
            "crescent",
            "geometric-star",
        ],
    },
};

export function getThemeAssets(
    theme: TemplateTheme,
): ThemeAssetDefinition {
    return THEME_ASSETS[theme];
}
