
import { useRef, useState } from "react";

import { uploadHybridTemplateAsset } from "../../../services/hybridTemplateService";

import type {
    HybridAssetType,
} from "../../../types/hybridTemplate";

interface AssetUploaderProps {
    templateId: string;
    type: HybridAssetType;
    currentUrl: string | null;
    onUploaded: (url: string) => void;
}

export default function AssetUploader({
    templateId,
    type,
    currentUrl,
    onUploaded,
}: AssetUploaderProps) {
    const inputRef = useRef<HTMLInputElement>(null);

    const [uploading, setUploading] = useState(false);
    const [error, setError] = useState("");

    const isBackground = type === "background";

    async function handleFileChange(
        event: React.ChangeEvent<HTMLInputElement>,
    ) {
        const file = event.target.files?.[0];

        if (!file) return;

        setError("");
        setUploading(true);

        try {
            const result = await uploadHybridTemplateAsset(
                templateId,
                file,
                type,
            );

            onUploaded(result.url);
        } catch (err) {
            setError(
                err instanceof Error
                    ? err.message
                    : "Failed to upload image.",
            );
        } finally {
            setUploading(false);

            if (inputRef.current) {
                inputRef.current.value = "";
            }
        }
    }

    return (
        <section className="border border-charcoal/15 bg-cream p-5">
            <div className="mb-4 flex items-center justify-between gap-3">
                <div>
                    <p className="font-mono text-[10px] tracking-[0.2em] text-tomato">
                        {isBackground ? "01 / BACKGROUND" : "02 / OVERLAY"}
                    </p>

                    <h3 className="mt-1 font-display text-lg">
                        {isBackground ? "Background Artwork" : "Overlay Artwork"}
                    </h3>
                </div>

                <span className="font-mono text-[10px] text-charcoal-muted">
                    JPG / PNG / WEBP
                </span>
            </div>

            <div className="relative flex aspect-[4/3] items-center justify-center overflow-hidden border border-dashed border-charcoal/25 bg-parchment">
                {currentUrl ? (
                    <img
                        src={currentUrl}
                        alt={
                            isBackground
                                ? "Template background preview"
                                : "Template overlay preview"
                        }
                        className="h-full w-full object-contain"
                    />
                ) : (
                    <div className="px-4 text-center">
                        <span className="text-3xl text-charcoal/30">
                            {isBackground ? "▧" : "✳"}
                        </span>

                        <p className="mt-3 font-mono text-[10px] tracking-widest text-charcoal-muted">
                            NO ARTWORK UPLOADED
                        </p>
                    </div>
                )}

                {uploading && (
                    <div className="absolute inset-0 flex items-center justify-center bg-charcoal/75">
                        <p className="font-mono text-xs tracking-widest text-ivory">
                            UPLOADING...
                        </p>
                    </div>
                )}
            </div>

            <input
                ref={inputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={handleFileChange}
                className="hidden"
            />

            <button
                type="button"
                disabled={uploading || !templateId.trim()}
                onClick={() => inputRef.current?.click()}
                className="mt-4 w-full bg-charcoal px-4 py-3 font-mono text-[10px] tracking-widest text-ivory transition-colors hover:bg-tomato disabled:cursor-not-allowed disabled:opacity-50"
            >
                {uploading
                    ? "UPLOADING..."
                    : currentUrl
                      ? "REPLACE ARTWORK"
                      : "UPLOAD ARTWORK"}
            </button>

            {error && (
                <p className="mt-3 text-xs leading-5 text-red-600">
                    {error}
                </p>
            )}

            <p className="mt-3 text-[10px] leading-5 text-charcoal-muted">
                Maximum file size: 15 MB.
                {isBackground
                    ? " Use a full-canvas background artwork."
                    : " Use transparent PNG for decorative frame overlays."}
            </p>
        </section>
    );
}
