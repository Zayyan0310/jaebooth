import { supabase } from "./supabase";

import type {
    PhotoboothTemplate,
    TemplateConfiguration,
    TemplateDecorations,
    TemplateOrientation,
    TemplateTheme,
} from "../types/template";

import type {
    HybridPhotoFrame,
    HybridTemplateConfiguration,
    HybridTemplateMode,
} from "../types/hybridTemplate";

interface TemplateRow {
    id: string;
    name: string;
    slug: string;
    description: string | null;
    category: string | null;
    preview_url: string | null;
    configuration: Record<string, unknown> | null;
    is_active: boolean;
}

export interface SaveTemplateInput {
    name: string;
    slug: string;
    description: string;
    category: string;
    previewUrl?: string | null;
    configuration: TemplateConfiguration;
    isActive?: boolean;
}

const VALID_THEMES: TemplateTheme[] = [
    "retro-analog",
    "cartoon-world",
    "valentine",
    "halloween",
    "birthday",
    "eid-al-fitr",
    "eid-al-adha",
];

function isRecord(
    value: unknown,
): value is Record<string, unknown> {
    return (
        typeof value === "object" &&
        value !== null &&
        !Array.isArray(value)
    );
}

function getString(
    config: Record<string, unknown>,
    key: string,
    fallback: string,
): string {
    const value = config[key];

    return typeof value === "string" && value.trim() ? value : fallback;
}

function getNumber(
    config: Record<string, unknown>,
    key: string,
    fallback: number,
): number {
    const value = Number(config[key]);

    return Number.isFinite(value) && value > 0 ? value : fallback;
}

function getOrientation(
    config: Record<string, unknown>,
    width: number,
    height: number,
): TemplateOrientation {
    const value = config.orientation;

    if (value === "vertical" || value === "horizontal") {
        return value;
    }

    return width >= height ? "horizontal" : "vertical";
}

function getTheme(
    config: Record<string, unknown>,
): TemplateTheme | undefined {
    const value = config.theme;

    if (
        typeof value === "string" &&
        VALID_THEMES.includes(value as TemplateTheme)
    ) {
        return value as TemplateTheme;
    }

    return undefined;
}

function getDecorations(
    config: Record<string, unknown>,
): TemplateDecorations | undefined {
    const value = config.decorations;

    if (!isRecord(value)) {
        return undefined;
    }

    const header = typeof value.header === "string" ? value.header : undefined;

    const footer = typeof value.footer === "string" ? value.footer : undefined;

    const accents = Array.isArray(value.accents)
        ? value.accents.filter(
            (item): item is string => typeof item === "string",
        )
        : undefined;

    if (!header && !footer && !accents?.length) {
        return undefined;
    }

    return { header, footer, accents };
}

function normalizePhotoFrame(
    value: unknown,
): HybridPhotoFrame | null {
    if (!isRecord(value)) {
        return null;
    }

    const {
        id,
        label,
        x,
        y,
        width,
        height,
        order,
        rotation,
    } = value;

    if (
        typeof id !== "string" ||
        typeof label !== "string" ||
        typeof x !== "number" ||
        typeof y !== "number" ||
        typeof width !== "number" ||
        typeof height !== "number" ||
        typeof order !== "number"
    ) {
        return null;
    }

    return {
        id,
        label,
        x,
        y,
        width,
        height,
        order,
        ...(typeof rotation === "number" ? { rotation } : {}),
    };
}

function normalizeHybridMode(
    value: unknown,
): HybridTemplateConfiguration["modes"][HybridTemplateMode] {
    if (!isRecord(value)) {
        return undefined;
    }

    const width = Number(value.width);
    const height = Number(value.height);

    if (
        !Number.isFinite(width) ||
        !Number.isFinite(height) ||
        width <= 0 ||
        height <= 0
    ) {
        return undefined;
    }

    const photoFrames = Array.isArray(value.photoFrames)
        ? value.photoFrames
            .map(normalizePhotoFrame)
            .filter(
                (frame): frame is HybridPhotoFrame => frame !== null,
            )
        : [];

    return {
        width,
        height,
        photoFrames,
    };
}

function normalizeHybrid(
    value: unknown,
): HybridTemplateConfiguration | undefined {
    if (!isRecord(value) || value.enabled !== true) {
        return undefined;
    }

    const assets = isRecord(value.assets) ? value.assets : {};

    const modes = isRecord(value.modes) ? value.modes : {};

    const single = normalizeHybridMode(modes.single);
    const ldr = normalizeHybridMode(modes.ldr);

    return {
        enabled: true,
        assets: {
            backgroundUrl: typeof assets.backgroundUrl === "string"
                ? assets.backgroundUrl
                : null,
            overlayUrl: typeof assets.overlayUrl === "string"
                ? assets.overlayUrl
                : null,
        },
        modes: {
            ...(single ? { single } : {}),
            ...(ldr ? { ldr } : {}),
        },
    };
}

function normalizeTemplate(row: TemplateRow): PhotoboothTemplate {
    const raw = row.configuration ?? {};

    const photoSlots = Math.min(
        12,
        Math.floor(getNumber(raw, "photo_slots", 4)),
    );

    const width = getNumber(raw, "width", 1200);
    const height = getNumber(raw, "height", 1800);
    const layout = getString(raw, "layout", "grid-2x2");
    const orientation = getOrientation(raw, width, height);

    const configuration: TemplateConfiguration = {
        width,
        height,
        layout,
        orientation,
        background: getString(raw, "background", "#FAF7F2"),
        photoSlots,
        frameBorder: getString(raw, "frame_border", "#E7DDD0"),
        inkColor: getString(raw, "ink_color", "#221F1D"),
        mutedInkColor: getString(raw, "muted_ink_color", "#8C827A"),
        accentColor: getString(raw, "accent_color", "#6D2932"),
        edition: getString(
            raw,
            "edition",
            `${row.category ?? "JAÉBOOTH"} · ${row.slug}`,
        ),
        aspectNote: getString(
            raw,
            "aspect_note",
            `${photoSlots} Photo Frames · ${orientation}`,
        ),
        theme: getTheme(raw),
        illustrationStyle: getString(
            raw,
            "illustration_style",
            "hand-drawn",
        ),
        decorations: getDecorations(raw),
        hybrid: normalizeHybrid(raw.hybrid),
    };

    return {
        id: row.id,
        name: row.name,
        slug: row.slug,
        description: row.description ?? "",
        category: row.category ?? "general",
        previewUrl: row.preview_url,
        configuration,
        isActive: row.is_active,
    };
}

function serializeConfiguration(
    configuration: TemplateConfiguration,
): Record<string, unknown> {
    return {
        width: configuration.width,
        height: configuration.height,
        layout: configuration.layout,
        orientation: configuration.orientation,
        background: configuration.background,
        photo_slots: configuration.photoSlots,
        frame_border: configuration.frameBorder,
        ink_color: configuration.inkColor,
        muted_ink_color: configuration.mutedInkColor,
        accent_color: configuration.accentColor,
        edition: configuration.edition,
        aspect_note: configuration.aspectNote,

        ...(configuration.theme ? { theme: configuration.theme } : {}),

        ...(configuration.illustrationStyle
            ? {
                illustration_style: configuration.illustrationStyle,
            }
            : {}),

        ...(configuration.decorations
            ? { decorations: configuration.decorations }
            : {}),

        ...(configuration.hybrid ? { hybrid: configuration.hybrid } : {}),
    };
}

export async function getActiveTemplates(): Promise<
    PhotoboothTemplate[]
> {
    const { data, error } = await supabase
        .from("photobooth_templates")
        .select(
            "id, name, slug, description, category, preview_url, configuration, is_active",
        )
        .eq("is_active", true)
        .order("created_at", { ascending: true });

    if (error) {
        throw new Error(`Failed to load templates: ${error.message}`);
    }

    return (data as TemplateRow[]).map(normalizeTemplate);
}

export async function getTemplateById(
    templateId: string,
): Promise<PhotoboothTemplate> {
    const { data, error } = await supabase
        .from("photobooth_templates")
        .select(
            "id, name, slug, description, category, preview_url, configuration, is_active",
        )
        .eq("id", templateId)
        .eq("is_active", true)
        .single();

    if (error) {
        throw new Error(
            `Failed to load selected template: ${error.message}`,
        );
    }

    return normalizeTemplate(data as TemplateRow);
}

export async function getAdminTemplates(): Promise<
    PhotoboothTemplate[]
> {
    const { data, error } = await supabase
        .from("photobooth_templates")
        .select(
            "id, name, slug, description, category, preview_url, configuration, is_active",
        )
        .order("created_at", { ascending: true });

    if (error) {
        throw new Error(`Failed to load admin templates: ${error.message}`);
    }

    return (data as TemplateRow[]).map(normalizeTemplate);
}

export async function createTemplate(
    input: SaveTemplateInput,
): Promise<PhotoboothTemplate> {
    const { data, error } = await supabase
        .from("photobooth_templates")
        .insert({
            name: input.name.trim(),
            slug: input.slug.trim(),
            description: input.description.trim(),
            category: input.category.trim(),
            preview_url: input.previewUrl ?? null,
            configuration: serializeConfiguration(input.configuration),
            is_active: input.isActive ?? true,
        })
        .select(
            "id, name, slug, description, category, preview_url, configuration, is_active",
        )
        .single();

    if (error) {
        throw new Error(`Failed to create template: ${error.message}`);
    }

    return normalizeTemplate(data as TemplateRow);
}

export async function updateTemplate(
    templateId: string,
    input: SaveTemplateInput,
): Promise<PhotoboothTemplate> {
    const { data, error } = await supabase
        .from("photobooth_templates")
        .update({
            name: input.name.trim(),
            slug: input.slug.trim(),
            description: input.description.trim(),
            category: input.category.trim(),
            preview_url: input.previewUrl ?? null,
            configuration: serializeConfiguration(input.configuration),
            is_active: input.isActive ?? true,
        })
        .eq("id", templateId)
        .select(
            "id, name, slug, description, category, preview_url, configuration, is_active",
        )
        .single();

    if (error) {
        throw new Error(`Failed to update template: ${error.message}`);
    }

    return normalizeTemplate(data as TemplateRow);
}

export async function setTemplateActive(
    templateId: string,
    isActive: boolean,
): Promise<void> {
    const { error } = await supabase
        .from("photobooth_templates")
        .update({ is_active: isActive })
        .eq("id", templateId);

    if (error) {
        throw new Error(`Failed to update template status: ${error.message}`);
    }
}
