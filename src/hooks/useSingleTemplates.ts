import { useEffect, useState } from "react";

import type { PhotoboothTemplate } from "../types/template";
import { getActiveTemplates } from "../services/templateService";

export function useSingleTemplates() {
    const [templates, setTemplates] = useState<PhotoboothTemplate[]>([]);
    const [selectedTemplate, setSelectedTemplate] = useState<
        PhotoboothTemplate | null
    >(null);

    const [loadingTemplates, setLoadingTemplates] = useState(true);
    const [templateError, setTemplateError] = useState("");

    useEffect(() => {
        let mounted = true;

        async function loadTemplates() {
            try {
                setLoadingTemplates(true);
                setTemplateError("");

                const result = await getActiveTemplates();

                if (!mounted) return;

                setTemplates(result);
                setSelectedTemplate(result[0] ?? null);
            } catch (err) {
                if (!mounted) return;

                setTemplateError(
                    err instanceof Error
                        ? err.message
                        : "Failed to load templates.",
                );
            } finally {
                if (mounted) {
                    setLoadingTemplates(false);
                }
            }
        }

        void loadTemplates();

        return () => {
            mounted = false;
        };
    }, []);

    return {
        templates,
        selectedTemplate,
        setSelectedTemplate,
        loadingTemplates,
        templateError,
    };
}
