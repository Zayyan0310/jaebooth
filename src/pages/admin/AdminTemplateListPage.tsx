
import { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";

import {
    getAdminTemplates,
    setTemplateActive,
} from "../../services/templateService";

import type { PhotoboothTemplate } from "../../types/template";

export default function AdminTemplateListPage() {
    const navigate = useNavigate();

    const [templates, setTemplates] = useState<PhotoboothTemplate[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [updatingId, setUpdatingId] = useState<string | null>(null);

    const loadTemplates = useCallback(async () => {
        try {
            setLoading(true);
            setError("");

            const result = await getAdminTemplates();
            setTemplates(result);
        } catch (err) {
            setError(
                err instanceof Error
                    ? err.message
                    : "Failed to load templates.",
            );
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        void loadTemplates();
    }, [loadTemplates]);

    async function handleToggleActive(template: PhotoboothTemplate) {
        const nextStatus = !template.isActive;

        try {
            setUpdatingId(template.id);
            setError("");

            await setTemplateActive(template.id, nextStatus);

            setTemplates((current) =>
                current.map((item) =>
                    item.id === template.id
                        ? { ...item, isActive: nextStatus }
                        : item,
                ),
            );
        } catch (err) {
            setError(
                err instanceof Error
                    ? err.message
                    : "Failed to update template status.",
            );
        } finally {
            setUpdatingId(null);
        }
    }

    const activeCount = templates.filter(
        (template) => template.isActive,
    ).length;

    const inactiveCount = templates.length - activeCount;

    return (
        <main className="min-h-screen bg-ivory text-charcoal">
            <header className="border-b border-charcoal/15 bg-cream px-6 py-5 md:px-10">
                <div className="mx-auto flex max-w-7xl items-center justify-between gap-4">
                    <div>
                        <p className="font-mono text-[10px] tracking-[0.3em] text-tomato">
                            JAÉBOOTH / ADMINISTRATION
                        </p>

                        <h1 className="mt-1 font-display text-2xl">
                            TEMPLATE COLLECTION
                        </h1>
                    </div>

                    <button
                        type="button"
                        onClick={() => navigate("/admin")}
                        className="border border-charcoal/20 px-4 py-2 font-mono text-[10px] tracking-wider hover:border-tomato hover:text-tomato"
                    >
                        BACK TO DASHBOARD
                    </button>
                </div>
            </header>

            <div className="mx-auto max-w-7xl px-6 py-10 md:px-10">
                <div className="mb-8 flex flex-wrap items-end justify-between gap-5">
                    <div>
                        <p className="font-mono text-xs tracking-widest text-tomato">
                            YOUR CREATIVE LIBRARY
                        </p>

                        <h2 className="mt-3 font-display text-4xl">
                            All Templates
                        </h2>

                        <p className="mt-2 text-sm text-charcoal-muted">
                            Manage your existing photobooth designs.
                        </p>
                    </div>

                    <button
                        type="button"
                        onClick={() => navigate("/admin/templates/new")}
                        className="bg-tomato px-6 py-4 font-mono text-xs tracking-widest text-white transition-colors hover:bg-charcoal"
                    >
                        + CREATE TEMPLATE
                    </button>
                </div>

                {!loading && !error && (
                    <div className="mb-8 grid grid-cols-3 gap-3">
                        <div className="border border-charcoal/15 bg-cream p-4">
                            <p className="font-mono text-[9px] tracking-widest text-charcoal-muted">
                                TOTAL
                            </p>
                            <p className="mt-2 font-display text-3xl">
                                {templates.length}
                            </p>
                        </div>

                        <div className="border border-charcoal/15 bg-cream p-4">
                            <p className="font-mono text-[9px] tracking-widest text-film-green">
                                ACTIVE
                            </p>
                            <p className="mt-2 font-display text-3xl">
                                {activeCount}
                            </p>
                        </div>

                        <div className="border border-charcoal/15 bg-cream p-4">
                            <p className="font-mono text-[9px] tracking-widest text-charcoal-muted">
                                INACTIVE
                            </p>
                            <p className="mt-2 font-display text-3xl">
                                {inactiveCount}
                            </p>
                        </div>
                    </div>
                )}

                {loading && (
                    <div className="py-20 text-center">
                        <p className="font-mono text-xs tracking-widest">
                            LOADING TEMPLATE COLLECTION...
                        </p>
                    </div>
                )}

                {!loading && error && (
                    <div className="border border-red-300 bg-red-50 p-5 text-sm text-red-700">
                        {error}
                    </div>
                )}

                {!loading && !error && templates.length === 0 && (
                    <div className="border border-charcoal/15 bg-cream p-12 text-center">
                        <h3 className="font-display text-2xl">
                            No templates found
                        </h3>

                        <p className="mt-3 text-sm text-charcoal-muted">
                            Create your first JAÉBOOTH template.
                        </p>
                    </div>
                )}

                {!loading && !error && templates.length > 0 && (
                    <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                        {templates.map((template, index) => (
                            <article
                                key={template.id}
                                className={`group overflow-hidden border bg-cream ${
                                    template.isActive
                                        ? "border-charcoal/15"
                                        : "border-charcoal/30 opacity-75"
                                }`}
                            >
                                <div className="relative flex aspect-[4/3] items-center justify-center overflow-hidden bg-parchment">
                                    {template.previewUrl ? (
                                        <img
                                            src={template.previewUrl}
                                            alt={template.name}
                                            className="h-full w-full object-contain transition-transform duration-500 group-hover:scale-105"
                                        />
                                    ) : (
                                        <div className="text-center">
                                            <span className="font-display text-5xl text-charcoal/20">
                                                {String(index + 1).padStart(2, "0")}
                                            </span>

                                            <p className="mt-2 font-mono text-[9px] tracking-widest text-charcoal-muted">
                                                NO PREVIEW AVAILABLE
                                            </p>
                                        </div>
                                    )}

                                    <span className="absolute left-3 top-3 bg-charcoal px-3 py-1 font-mono text-[9px] tracking-widest text-ivory">
                                        {template.category || "GENERAL"}
                                    </span>

                                    <span
                                        className={`absolute right-3 top-3 px-3 py-1 font-mono text-[9px] tracking-widest ${
                                            template.isActive
                                                ? "bg-film-green text-white"
                                                : "bg-charcoal text-ivory"
                                        }`}
                                    >
                                        {template.isActive ? "ACTIVE" : "INACTIVE"}
                                    </span>
                                </div>

                                <div className="p-5">
                                    <h3 className="font-display text-xl">
                                        {template.name}
                                    </h3>

                                    <p className="mt-2 line-clamp-2 min-h-10 text-xs leading-5 text-charcoal-muted">
                                        {template.description || "No description available."}
                                    </p>

                                    <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-charcoal/10 pt-4">
                                        <span className="font-mono text-[9px] tracking-wider text-charcoal-muted">
                                            {template.configuration.layout}
                                        </span>

                                        <button
                                            type="button"
                                            disabled={updatingId === template.id}
                                            onClick={() =>
                                                navigate(
                                                    `/admin/templates/${template.id}`,
                                                )
                                            }
                                            className="font-mono text-[10px] tracking-widest text-tomato hover:text-charcoal disabled:opacity-40"
                                        >
                                            EDIT →
                                        </button>
                                    </div>

                                    <button
                                        type="button"
                                        disabled={updatingId === template.id}
                                        onClick={() =>
                                            void handleToggleActive(template)
                                        }
                                        className="mt-4 w-full border border-charcoal/20 px-4 py-3 font-mono text-[10px] tracking-widest transition-colors hover:border-tomato hover:text-tomato disabled:opacity-40"
                                    >
                                        {updatingId === template.id
                                            ? "UPDATING..."
                                            : template.isActive
                                                ? "DEACTIVATE TEMPLATE"
                                                : "ACTIVATE TEMPLATE"}
                                    </button>
                                </div>
                            </article>
                        ))}
                    </div>
                )}
            </div>
        </main>
    );
}
