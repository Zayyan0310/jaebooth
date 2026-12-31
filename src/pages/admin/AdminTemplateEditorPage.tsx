
import { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";

import AssetUploader from "./components/AssetUploader";
import TemplateCanvas from "./components/TemplateCanvas";
import PhotoFrameEditor from "./components/PhotoFrameEditor";

import {
    createTemplate,
    getAdminTemplates,
    updateTemplate,
} from "../../services/templateService";

import type { SaveTemplateInput } from "../../services/templateService";

import type {
    TemplateConfiguration,
} from "../../types/template";

import type {
    HybridModeConfiguration,
    HybridPhotoFrame,
    HybridTemplateMode,
} from "../../types/hybridTemplate";

const CANVAS_WIDTH = 1200;
const CANVAS_HEIGHT = 2400;

const DEFAULT_CONFIGURATION: TemplateConfiguration = {
    width: CANVAS_WIDTH,
    height: CANVAS_HEIGHT,
    layout: "vertical-strip",
    orientation: "vertical",
    background: "#F0E8D8",
    photoSlots: 4,
    frameBorder: "#E7DDD0",
    inkColor: "#29251F",
    mutedInkColor: "#786E62",
    accentColor: "#D9533D",
    edition: "JAÉBOOTH EDITION",
    aspectNote: "4 PHOTO FRAMES · CUSTOM DESIGN",
};

function createSlug(value: string) {
    return value
        .toLowerCase()
        .trim()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-+|-+$/g, "");
}

export default function AdminTemplateEditorPage() {
    const navigate = useNavigate();
    const { id } = useParams();

    const [draftId] = useState(
        () => id ?? crypto.randomUUID(),
    );

    const templateId = id ?? draftId;

    const [name, setName] = useState("");
    const [slug, setSlug] = useState("");
    const [description, setDescription] = useState("");
    const [category, setCategory] = useState("general");

    const [previewUrl, setPreviewUrl] = useState<string | null>(null);
    const [configuration, setConfiguration] =
        useState<TemplateConfiguration>(DEFAULT_CONFIGURATION);

    const [mode, setMode] = useState<HybridTemplateMode>("single");

    const [backgroundUrl, setBackgroundUrl] =
        useState<string | null>(null);

    const [overlayUrl, setOverlayUrl] =
        useState<string | null>(null);

    const [singleFrames, setSingleFrames] =
        useState<HybridPhotoFrame[]>([]);

    const [ldrFrames, setLdrFrames] =
        useState<HybridPhotoFrame[]>([]);

    const [selectedId, setSelectedId] = useState<string | null>(null);

    const [loading, setLoading] = useState(Boolean(id));
    const [saving, setSaving] = useState(false);
    const [isActive, setIsActive] = useState(true);
    const [error, setError] = useState("");
    const [success, setSuccess] = useState("");

    const photoFrames =
        mode === "single" ? singleFrames : ldrFrames;

    const selectedFrame = useMemo(
        () =>
            photoFrames.find((frame) => frame.id === selectedId) ??
            null,
        [photoFrames, selectedId],
    );

    const loadTemplate = useCallback(async () => {
        if (!id) {
            setLoading(false);
            return;
        }

        try {
            setLoading(true);
            setError("");

            const templates = await getAdminTemplates();

            const template = templates.find(
                (item) => item.id === id,
            );

            if (!template) {
                throw new Error("Template tidak ditemukan.");
            }

            setName(template.name);
            setSlug(template.slug);
            setDescription(template.description);
            setCategory(template.category);
            setPreviewUrl(template.previewUrl);
            setConfiguration(template.configuration);
            setIsActive(template.isActive);

            const hybrid = template.configuration.hybrid;

            if (hybrid) {
                setBackgroundUrl(hybrid.assets.backgroundUrl);
                setOverlayUrl(hybrid.assets.overlayUrl);

                setSingleFrames(
                    hybrid.modes.single?.photoFrames ?? [],
                );

                setLdrFrames(
                    hybrid.modes.ldr?.photoFrames ?? [],
                );
            }
        } catch (err) {
            setError(
                err instanceof Error
                    ? err.message
                    : "Gagal memuat template.",
            );
        } finally {
            setLoading(false);
        }
    }, [id]);

    useEffect(() => {
        void loadTemplate();
    }, [loadTemplate]);

    function updateFrames(frames: HybridPhotoFrame[]) {
        if (mode === "single") {
            setSingleFrames(frames);
        } else {
            setLdrFrames(frames);
        }

        if (
            selectedId &&
            !frames.some((frame) => frame.id === selectedId)
        ) {
            setSelectedId(null);
        }
    }

    function updateSelectedFrame(updatedFrame: HybridPhotoFrame) {
        updateFrames(
            photoFrames.map((frame) =>
                frame.id === updatedFrame.id
                    ? updatedFrame
                    : frame,
            ),
        );
    }

    function changeMode(nextMode: HybridTemplateMode) {
        setMode(nextMode);
        setSelectedId(null);
    }

    
    async function handleSave(event: React.FormEvent<HTMLFormElement>) {
        event.preventDefault();

        if (!name.trim() || !slug.trim() || !category.trim()) {
            setError("Nama, slug, dan kategori wajib diisi.");
            return;
        }

        try {
            setSaving(true);
            setError("");
            setSuccess("");

            const singleModeConfiguration: HybridModeConfiguration = {
                width: CANVAS_WIDTH,
                height: CANVAS_HEIGHT,
                photoFrames: singleFrames,
            };

            const ldrModeConfiguration: HybridModeConfiguration = {
                width: CANVAS_WIDTH,
                height: CANVAS_HEIGHT,
                photoFrames: ldrFrames,
            };

            const hybrid = {
                enabled: true,
                assets: {
                    backgroundUrl,
                    overlayUrl,
                },
                modes: {
                    single: singleModeConfiguration,
                    ldr: ldrModeConfiguration,
                },
            };

            const updatedConfiguration: TemplateConfiguration = {
                ...configuration,
                hybrid,
            };

            const input: SaveTemplateInput = {
                name: name.trim(),
                slug: slug.trim(),
                description: description.trim(),
                category: category.trim(),
                previewUrl,
                configuration: updatedConfiguration,
                isActive,
            };

            const savedTemplate = id
                ? await updateTemplate(id, input)
                : await createTemplate(input);

            setConfiguration(savedTemplate.configuration);

            setSuccess("Template berhasil disimpan.");

            if (!id) {
                navigate(
                    `/admin/templates/${savedTemplate.id}`,
                    { replace: true },
                );
            }
        } catch (err) {
            setError(
                err instanceof Error
                    ? err.message
                    : "Gagal menyimpan template.",
            );
        } finally {
            setSaving(false);
        }
    }


    if (loading) {
        return (
            <main className="flex min-h-screen items-center justify-center bg-ivory text-charcoal">
                <p className="font-mono text-xs tracking-widest">
                    LOADING TEMPLATE...
                </p>
            </main>
        );
    }

    return (
        <main className="min-h-screen bg-ivory text-charcoal">
            <header className="border-b border-charcoal/15 bg-cream px-5 py-5 md:px-10">
                <div className="mx-auto flex max-w-[1600px] flex-wrap items-center justify-between gap-4">
                    <div>
                        <p className="font-mono text-[10px] tracking-[0.3em] text-tomato">
                            JAÉBOOTH / CREATIVE CONTROL ROOM
                        </p>

                        <h1 className="mt-1 font-display text-2xl md:text-3xl">
                            TEMPLATE STUDIO
                        </h1>

                        <p className="mt-1 font-mono text-[9px] text-charcoal-muted">
                            {id ? `TEMPLATE / ${id.slice(0, 8)}` : "NEW TEMPLATE DRAFT"}
                        </p>
                    </div>

                    <button
                        type="button"
                        onClick={() => navigate("/admin/templates")}
                        className="border border-charcoal/20 px-4 py-3 font-mono text-[10px] tracking-widest transition-colors hover:border-tomato hover:text-tomato"
                    >
                        ← BACK TO COLLECTION
                    </button>
                </div>
            </header>

            <form
                onSubmit={handleSave}
                className="mx-auto max-w-[1600px] px-5 py-8 md:px-10"
            >
                <section className="mb-8 flex flex-wrap items-end justify-between gap-5">
                    <div>
                        <p className="font-mono text-[10px] tracking-[0.2em] text-tomato">
                            DESIGN / ARRANGE / SAVE
                        </p>

                        <h2 className="mt-2 font-display text-3xl md:text-4xl">
                            Build your visual identity.
                        </h2>

                        <p className="mt-2 max-w-xl text-sm leading-6 text-charcoal-muted">
                            Create a custom photobooth template with
                            independent Single and LDR frame layouts.
                        </p>
                    </div>

                    <button
                        type="submit"
                        disabled={saving}
                        className="bg-tomato px-7 py-4 font-mono text-xs tracking-widest text-white transition-colors hover:bg-charcoal disabled:cursor-not-allowed disabled:opacity-50"
                    >
                        {saving ? "SAVING TEMPLATE..." : "SAVE TEMPLATE →"}
                    </button>
                </section>

                {error && (
                    <div className="mb-6 border border-red-300 bg-red-50 p-4 text-sm text-red-700">
                        {error}
                    </div>
                )}

                {success && (
                    <div className="mb-6 border border-film-green/30 bg-film-green/10 p-4 text-sm text-film-green">
                        {success}
                    </div>
                )}

                <section className="mb-8 border border-charcoal/15 bg-cream p-5">
                    <div className="mb-5">
                        <p className="font-mono text-[10px] tracking-widest text-tomato">
                            01 / TEMPLATE INFORMATION
                        </p>

                        <h3 className="mt-1 font-display text-xl">
                            Template details
                        </h3>
                    </div>

                    <div className="grid gap-4 md:grid-cols-2">
                        <label className="block">
                            <span className="mb-2 block font-mono text-[10px] tracking-widest">
                                TEMPLATE NAME *
                            </span>

                            <input
                                required
                                value={name}
                                onChange={(event) => {
                                    const value = event.target.value;
                                    setName(value);

                                    if (!id) {
                                        setSlug(createSlug(value));
                                    }
                                }}
                                placeholder="Example: Retro Memories"
                                className="w-full border border-charcoal/20 bg-ivory px-4 py-3 text-sm outline-none focus:border-tomato"
                            />
                        </label>

                        <label className="block">
                            <span className="mb-2 block font-mono text-[10px] tracking-widest">
                                SLUG *
                            </span>

                            <input
                                required
                                value={slug}
                                onChange={(event) =>
                                    setSlug(createSlug(event.target.value))
                                }
                                placeholder="retro-memories"
                                className="w-full border border-charcoal/20 bg-ivory px-4 py-3 text-sm outline-none focus:border-tomato"
                            />
                        </label>

                        <label className="block">
                            <span className="mb-2 block font-mono text-[10px] tracking-widest">
                                CATEGORY *
                            </span>

                            <input
                                required
                                value={category}
                                onChange={(event) =>
                                    setCategory(event.target.value)
                                }
                                placeholder="retro"
                                className="w-full border border-charcoal/20 bg-ivory px-4 py-3 text-sm outline-none focus:border-tomato"
                            />
                        </label>

                        <label className="flex items-center gap-3 border border-charcoal/15 bg-ivory px-4 py-3">
                            <input
                                type="checkbox"
                                checked={isActive}
                                onChange={(event) =>
                                    setIsActive(event.target.checked)
                                }
                                className="h-4 w-4 accent-[#D9533D]"
                            />

                            <span className="font-mono text-[10px] tracking-widest">
                                PUBLISH TEMPLATE
                            </span>
                        </label>

                        <label className="block md:col-span-2">
                            <span className="mb-2 block font-mono text-[10px] tracking-widest">
                                DESCRIPTION
                            </span>

                            <textarea
                                rows={3}
                                value={description}
                                onChange={(event) =>
                                    setDescription(event.target.value)
                                }
                                placeholder="Describe this photobooth design..."
                                className="w-full resize-y border border-charcoal/20 bg-ivory px-4 py-3 text-sm outline-none focus:border-tomato"
                            />
                        </label>
                    </div>
                </section>

                <section className="mb-8 border border-charcoal/15 bg-cream p-5">
                    <div className="mb-4">
                        <p className="font-mono text-[10px] tracking-widest text-tomato">
                            02 / OUTPUT MODE
                        </p>

                        <h3 className="mt-1 font-display text-xl">
                            Select editing workspace
                        </h3>
                    </div>

                    <div className="grid max-w-xl grid-cols-2 gap-3">
                        <button
                            type="button"
                            onClick={() => changeMode("single")}
                            className={`border p-4 text-left transition-colors ${
                                mode === "single"
                                    ? "border-tomato bg-tomato text-white"
                                    : "border-charcoal/15 bg-ivory hover:border-tomato"
                            }`}
                        >
                            <span className="block font-mono text-[10px] tracking-widest">
                                MODE 01
                            </span>

                            <span className="mt-2 block font-display text-xl">
                                SINGLE
                            </span>

                            <span className="mt-1 block text-xs opacity-75">
                                Individual photobooth
                            </span>
                        </button>

                        <button
                            type="button"
                            onClick={() => changeMode("ldr")}
                            className={`border p-4 text-left transition-colors ${
                                mode === "ldr"
                                    ? "border-tomato bg-tomato text-white"
                                    : "border-charcoal/15 bg-ivory hover:border-tomato"
                            }`}
                        >
                            <span className="block font-mono text-[10px] tracking-widest">
                                MODE 02
                            </span>

                            <span className="mt-2 block font-display text-xl">
                                LDR
                            </span>

                            <span className="mt-1 block text-xs opacity-75">
                                Two-person photobooth
                            </span>
                        </button>
                    </div>
                </section>

                <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_360px]">
                    <div className="min-w-0 space-y-6">
                        <TemplateCanvas
                            width={CANVAS_WIDTH}
                            height={CANVAS_HEIGHT}
                            backgroundUrl={backgroundUrl}
                            overlayUrl={overlayUrl}
                            photoFrames={photoFrames}
                            onChange={updateFrames}
                            onSelect={(frame) =>
                                setSelectedId(frame?.id ?? null)
                            }
                        />

                        <div className="grid gap-5 md:grid-cols-2">
                            <AssetUploader
                                templateId={templateId}
                                type="background"
                                currentUrl={backgroundUrl}
                                onUploaded={setBackgroundUrl}
                            />

                            <AssetUploader
                                templateId={templateId}
                                type="overlay"
                                currentUrl={overlayUrl}
                                onUploaded={setOverlayUrl}
                            />
                        </div>
                    </div>

                    <aside className="space-y-6">
                        <PhotoFrameEditor
                            selectedFrame={selectedFrame}
                            canvasWidth={CANVAS_WIDTH}
                            canvasHeight={CANVAS_HEIGHT}
                            onChange={updateSelectedFrame}
                        />

                        <section className="border border-charcoal/15 bg-cream p-5">
                            <p className="font-mono text-[10px] tracking-widest text-tomato">
                                WORKSPACE INFORMATION
                            </p>

                            <div className="mt-4 space-y-3 text-xs">
                                <div className="flex justify-between gap-3">
                                    <span className="text-charcoal-muted">
                                        Editing mode
                                    </span>
                                    <span className="font-mono uppercase">
                                        {mode}
                                    </span>
                                </div>

                                <div className="flex justify-between gap-3">
                                    <span className="text-charcoal-muted">
                                        Canvas size
                                    </span>
                                    <span className="font-mono">
                                        {CANVAS_WIDTH} × {CANVAS_HEIGHT}
                                    </span>
                                </div>

                                <div className="flex justify-between gap-3">
                                    <span className="text-charcoal-muted">
                                        Photo frames
                                    </span>
                                    <span className="font-mono">
                                        {photoFrames.length}
                                    </span>
                                </div>

                                <div className="flex justify-between gap-3">
                                    <span className="text-charcoal-muted">
                                        Background
                                    </span>
                                    <span className="font-mono">
                                        {backgroundUrl ? "UPLOADED" : "EMPTY"}
                                    </span>
                                </div>

                                <div className="flex justify-between gap-3">
                                    <span className="text-charcoal-muted">
                                        Overlay
                                    </span>
                                    <span className="font-mono">
                                        {overlayUrl ? "UPLOADED" : "EMPTY"}
                                    </span>
                                </div>

                                <div className="flex justify-between gap-3">
                                    <span className="text-charcoal-muted">
                                        Publication
                                    </span>
                                    <span className="font-mono">
                                        {isActive ? "ACTIVE" : "INACTIVE"}
                                    </span>
                                </div>
                            </div>
                        </section>
                    </aside>
                </div>

                <div className="mt-8 flex justify-end border-t border-charcoal/15 pt-6">
                    <button
                        type="submit"
                        disabled={saving}
                        className="bg-tomato px-8 py-4 font-mono text-xs tracking-widest text-white transition-colors hover:bg-charcoal disabled:opacity-50"
                    >
                        {saving ? "SAVING..." : "SAVE TEMPLATE →"}
                    </button>
                </div>
            </form>
        </main>
    );
}
