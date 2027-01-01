import { supabase } from "./supabase";

const BUCKET_NAME = "photobooth-photos";

type PhotoAssetType = "original" | "foreground" | "edited";

interface PhotoAsset {
    type: PhotoAssetType;
    dataUrl: string | null;
}

export interface RestoredSingleStudioPhotos {
    photos: (string | null)[];
    originalPhotos: (string | null)[];
    foregroundPhotos: (string | null)[];
}

function getStoragePath(
    sessionId: string,
    userId: string,
    slotIndex: number,
    type: PhotoAssetType,
): string {
    const folder = type === "edited" ? "edited" : "photos";

    return `${sessionId}/${userId}/single-studio/${folder}/${slotIndex}-${type}.png`;
}

async function imageUrlToDataUrl(url: string): Promise<string> {
    const response = await fetch(url);

    if (!response.ok) {
        throw new Error("Gagal mengunduh foto dari Storage.");
    }

    const blob = await response.blob();

    return new Promise((resolve, reject) => {
        const reader = new FileReader();

        reader.onload = () => {
            if (typeof reader.result === "string") {
                resolve(reader.result);
            } else {
                reject(new Error("Gagal mengonversi foto."));
            }
        };

        reader.onerror = () => {
            reject(new Error("Gagal membaca foto."));
        };

        reader.readAsDataURL(blob);
    });
}

async function removePhotoAsset(
    sessionId: string,
    slotIndex: number,
    type: PhotoAssetType,
): Promise<void> {
    const { data, error } = await supabase
        .from("single_studio_photos")
        .select("storage_path")
        .eq("session_id", sessionId)
        .eq("slot_index", slotIndex)
        .eq("asset_type", type)
        .maybeSingle();

    if (error) throw error;

    if (!data) return;

    const { error: storageError } = await supabase.storage
        .from(BUCKET_NAME)
        .remove([data.storage_path]);

    if (storageError) throw storageError;

    const { error: deleteError } = await supabase
        .from("single_studio_photos")
        .delete()
        .eq("session_id", sessionId)
        .eq("slot_index", slotIndex)
        .eq("asset_type", type);

    if (deleteError) throw deleteError;
}

async function savePhotoAsset(
    sessionId: string,
    userId: string,
    slotIndex: number,
    asset: PhotoAsset,
): Promise<void> {
    if (!asset.dataUrl) {
        await removePhotoAsset(sessionId, slotIndex, asset.type);
        return;
    }

    const blob = await fetch(asset.dataUrl).then((response) => {
        if (!response.ok) {
            throw new Error("Gagal membaca data foto.");
        }

        return response.blob();
    });

    if (blob.size <= 0) {
        throw new Error("File foto kosong.");
    }

    const mimeType = blob.type || "image/png";

    if (!["image/jpeg", "image/png", "image/webp"].includes(mimeType)) {
        throw new Error("Format foto tidak didukung.");
    }

    const storagePath = getStoragePath(
        sessionId,
        userId,
        slotIndex,
        asset.type,
    );

    const { error: uploadError } = await supabase.storage
        .from(BUCKET_NAME)
        .upload(storagePath, blob, {
            contentType: mimeType,
            upsert: true,
        });

    if (uploadError) throw uploadError;

    const { error: databaseError } = await supabase
        .from("single_studio_photos")
        .upsert(
            {
                session_id: sessionId,
                slot_index: slotIndex,
                asset_type: asset.type,
                storage_path: storagePath,
                mime_type: mimeType,
                file_size: blob.size,
            },
            {
                onConflict: "session_id,slot_index,asset_type",
            },
        );

    if (databaseError) throw databaseError;
}

export async function saveSingleStudioPhoto(
    sessionId: string,
    userId: string,
    slotIndex: number,
    original: string | null,
    foreground: string | null,
    edited: string | null,
): Promise<void> {
    const assets: PhotoAsset[] = [
        { type: "original", dataUrl: original },
        { type: "foreground", dataUrl: foreground },
        { type: "edited", dataUrl: edited },
    ];

    for (const asset of assets) {
        await savePhotoAsset(
            sessionId,
            userId,
            slotIndex,
            asset,
        );
    }
}

export async function restoreSingleStudioPhotos(
    sessionId: string,
    totalSlots: number,
): Promise<RestoredSingleStudioPhotos> {
    const { data, error } = await supabase
        .from("single_studio_photos")
        .select("slot_index, asset_type, storage_path")
        .eq("session_id", sessionId);

    if (error) throw error;

    const restored: RestoredSingleStudioPhotos = {
        photos: Array(totalSlots).fill(null),
        originalPhotos: Array(totalSlots).fill(null),
        foregroundPhotos: Array(totalSlots).fill(null),
    };

    for (const photo of data ?? []) {
        if (photo.slot_index < 0 || photo.slot_index >= totalSlots) {
            continue;
        }

        const { data: signedData, error: signedError } = await supabase.storage
            .from(BUCKET_NAME)
            .createSignedUrl(photo.storage_path, 60 * 60);

        if (signedError) throw signedError;

        const dataUrl = await imageUrlToDataUrl(
            signedData.signedUrl,
        );

        if (photo.asset_type === "original") {
            restored.originalPhotos[photo.slot_index] = dataUrl;
        } else if (photo.asset_type === "foreground") {
            restored.foregroundPhotos[photo.slot_index] = dataUrl;
        } else if (photo.asset_type === "edited") {
            restored.photos[photo.slot_index] = dataUrl;
        }
    }

    for (let index = 0; index < totalSlots; index++) {
        if (!restored.photos[index]) {
            restored.photos[index] = restored.originalPhotos[index];
        }
    }

    return restored;
}

export async function saveSingleStudioFinalPhoto(
    sessionId: string,
    userId: string,
    blob: Blob,
): Promise<string> {
    if (blob.size <= 0) {
        throw new Error("Hasil foto final kosong.");
    }

    const storagePath = `${sessionId}/${userId}/single-studio/final/result.jpg`;

    const { error: uploadError } = await supabase.storage
        .from(BUCKET_NAME)
        .upload(storagePath, blob, {
            contentType: blob.type || "image/jpeg",
            upsert: true,
        });

    if (uploadError) throw uploadError;

    const { error: updateError } = await supabase
        .from("single_studio_sessions")
        .update({
            final_storage_path: storagePath,
            updated_at: new Date().toISOString(),
        })
        .eq("id", sessionId);

    if (updateError) throw updateError;

    return storagePath;
}

export async function restoreSingleStudioFinalPhoto(
    sessionId: string,
): Promise<string | null> {
    const { data, error } = await supabase
        .from("single_studio_sessions")
        .select("final_storage_path")
        .eq("id", sessionId)
        .maybeSingle();

    if (error) throw error;

    if (!data?.final_storage_path) {
        return null;
    }

    const { data: signedData, error: signedError } = await supabase.storage
        .from(BUCKET_NAME)
        .createSignedUrl(data.final_storage_path, 60 * 60);

    if (signedError) throw signedError;

    return signedData.signedUrl;
}

export async function clearSingleStudioFinalPhoto(
    sessionId: string,
): Promise<void> {
    // Ambil lokasi hasil final yang tersimpan.
    const { data, error } = await supabase
        .from("single_studio_sessions")
        .select("final_storage_path")
        .eq("id", sessionId)
        .maybeSingle();

    if (error) throw error;

    // Hapus file final dari Storage jika tersedia.
    if (data?.final_storage_path) {
        const { error: storageError } = await supabase.storage
            .from(BUCKET_NAME)
            .remove([data.final_storage_path]);

        if (storageError) throw storageError;
    }

    // Kosongkan referensi hasil final di database.
    const { error: updateError } = await supabase
        .from("single_studio_sessions")
        .update({
            final_storage_path: null,
            updated_at: new Date().toISOString(),
        })
        .eq("id", sessionId);

    if (updateError) throw updateError;
}
