import type { HybridTemplateConfiguration } from "./hybridTemplate";

export type TemplateOrientation = "vertical" | "horizontal";

export type TemplateTheme =
    | "retro-analog"
    | "cartoon-world"
    | "valentine"
    | "halloween"
    | "birthday"
    | "eid-al-fitr"
    | "eid-al-adha";

export interface TemplateDecorations {
    header?: string;
    footer?: string;
    accents?: string[];
}

export interface TemplateConfiguration {
    width: number;
    height: number;
    layout: string;
    orientation: TemplateOrientation;
    background: string;
    photoSlots: number;
    frameBorder: string;
    inkColor: string;
    mutedInkColor: string;
    accentColor: string;
    edition: string;
    aspectNote: string;

    // Theme customization
    theme?: TemplateTheme;
    illustrationStyle?: string;
    decorations?: TemplateDecorations;

    // Hybrid image template
    hybrid?: HybridTemplateConfiguration;
}

export interface PhotoboothTemplate {
    id: string;
    name: string;
    slug: string;
    description: string;
    category: string;
    previewUrl: string | null;
    configuration: TemplateConfiguration;
    isActive: boolean;
}
