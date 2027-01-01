import { supabase } from "./supabase";
import { ensureAnonymousAuth } from "./sessionService";

const BUCKET_NAME = "photobooth-photos";
const STORAGE_PREFIX = "single-studio";

export interface SingleStudioConfiguration {
    layoutIndex: number;
    activeSlot: number;
    backgroundModes: string[];
    backdropColors: string[];
    effects: string[];
}

async function listStorageFiles(
    folderPath: string,
): Promise<string[]> {
    const { data, error } = await supabase.storage
        .from(BUCKET_NAME)
        .list(folderPath, {
            limit: 1000,
        });

    if (error) throw error;

    const paths: string[] = [];

    for (const item of data ?? []) {
        const itemPath = `${folderPath}/${item.name}`;

        if (item.id) {
            paths.push(itemPath);
        } else {
            const nestedPaths = await listStorageFiles(itemPath);
            paths.push(...nestedPaths);
        }
    }

    return paths;
}

async function deletePreviousSessions(
    userId: string,
): Promise<void> {
    const { data: sessions, error: fetchError } = await supabase
        .from("single_studio_sessions")
        .select("id")
        .eq("owner_user_id", userId);

    if (fetchError) throw fetchError;

    for (const session of sessions ?? []) {
        const folderPath = `${session.id}/${userId}/${STORAGE_PREFIX}`;

        const storagePaths = await listStorageFiles(folderPath);

        for (let i = 0; i < storagePaths.length; i += 100) {
            const batch = storagePaths.slice(i, i + 100);

            if (batch.length === 0) continue;

            const { error } = await supabase.storage
                .from(BUCKET_NAME)
                .remove(batch);

            if (error) throw error;
        }
    }

    const { error: deleteError } = await supabase
        .from("single_studio_sessions")
        .delete()
        .eq("owner_user_id", userId);

    if (deleteError) throw deleteError;
}

export async function createSingleStudioSession(
    templateId: string,
    configuration: SingleStudioConfiguration,
) {
    const userId = await ensureAnonymousAuth();

    // Hapus sesi Single Studio sebelumnya beserta file Storage-nya.
    await deletePreviousSessions(userId);

    const { data, error } = await supabase
        .from("single_studio_sessions")
        .insert({
            owner_user_id: userId,
            template_id: templateId,
            configuration,
            status: "active",
        })
        .select()
        .single();

    if (error) throw error;

    return data;
}

export async function getCurrentSingleStudioSession() {
    const userId = await ensureAnonymousAuth();

    const { data, error } = await supabase
        .from("single_studio_sessions")
        .select("*")
        .eq("owner_user_id", userId)
        .eq("status", "active")
        .order("created_at", { ascending: false })
        .limit(1)
        .maybeSingle();

    if (error) throw error;

    return data;
}

export async function updateSingleStudioSession(
    sessionId: string,
    templateId: string | null,
    configuration: SingleStudioConfiguration,
): Promise<void> {
    const { error } = await supabase
        .from("single_studio_sessions")
        .update({
            template_id: templateId,
            configuration,
            updated_at: new Date().toISOString(),
        })
        .eq("id", sessionId);

    if (error) throw error;
}
