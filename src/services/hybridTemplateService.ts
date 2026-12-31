import { supabase } from "./supabase";

import type {
    HybridAssetType,
    HybridAssetUploadResult,
} from "../types/hybridTemplate";

const BUCKET_NAME = "template-assets";
const MAX_FILE_SIZE = 15 * 1024 * 1024;

const ALLOWED_MIME_TYPES = [
    "image/jpeg",
    "image/png",
    "image/webp",
];

function getFileExtension(file: File): string {
    const extension = file.name.split(".").pop()?.toLowerCase();

    if (extension && ["jpg", "jpeg", "png", "webp"].includes(extension)) {
        return extension;
    }

    return file.type === "image/jpeg"
        ? "jpg"
        : file.type === "image/webp"
        ? "webp"
        : "png";
}

export async function uploadHybridTemplateAsset(
    templateId: string,
    file: File,
    type: HybridAssetType,
): Promise<HybridAssetUploadResult> {
    if (!templateId.trim()) {
        throw new Error("Template ID is required.");
    }

    if (!file) {
        throw new Error("Please select an image file.");
    }

    if (!ALLOWED_MIME_TYPES.includes(file.type)) {
        throw new Error("Only JPG, PNG, and WebP images are supported.");
    }

    if (file.size > MAX_FILE_SIZE) {
        throw new Error("Image size must not exceed 15 MB.");
    }

    const extension = getFileExtension(file);
    const fileName = `${type}-${crypto.randomUUID()}.${extension}`;
    const filePath = `${templateId}/${fileName}`;

    const { error: uploadError } = await supabase.storage
        .from(BUCKET_NAME)
        .upload(filePath, file, {
            cacheControl: "3600",
            contentType: file.type,
            upsert: false,
        });

    if (uploadError) {
        throw new Error(
            `Failed to upload template asset: ${uploadError.message}`,
        );
    }

    const { data } = supabase.storage
        .from(BUCKET_NAME)
        .getPublicUrl(filePath);

    if (!data.publicUrl) {
        throw new Error("Failed to generate public asset URL.");
    }

    return {
        url: data.publicUrl,
        path: filePath,
        type,
    };
}

export async function deleteHybridTemplateAsset(
    filePath: string,
): Promise<void> {
    if (!filePath.trim()) {
        throw new Error("Asset path is required.");
    }

    const { error } = await supabase.storage
        .from(BUCKET_NAME)
        .remove([filePath]);

    if (error) {
        throw new Error(
            `Failed to delete template asset: ${error.message}`,
        );
    }
}
