import { supabase } from "./supabase";
import type { PhotoboothTemplate } from "../types/template";
import { getTemplateById } from "./templateService";
import type {
    LDRPhotoEdit,
    LDRPhotoEditUpdate,
    LDRPhotoEditWithUrl,
} from "../types/ldrEffectStudio";

// ============================================
// TYPES
// ============================================

export interface CreatedSession {
    session_id: string;
    participant_id: string;
    user_id: string;
    participant_role: "A";
    display_name: string;
}

export interface CreatedPhotoboothRoom {
    session_id: string;
    participant_id: string;
    user_id: string;
    role: "A";
    display_name: string;
    photo_slots: number;
}

export type LDRCountdownSeconds = 3 | 5 | 10;

export interface PhotoboothSessionConfig {
    template_id: string;
    photo_slots: number;
    background_mode: "original" | "remove";
    backdrop_color: string;
    effect:
        | "original"
        | "vintage"
        | "monochrome"
        | "warm"
        | "cool"
        | "soft-glow"
        | "bright"
        | "contrast";
    countdown_seconds: LDRCountdownSeconds;
    configuration_completed_at: string | null;
}

export type SavedPhotoboothSessionConfig = Omit<
    PhotoboothSessionConfig,
    "photo_slots"
>;

export interface SavePhotoboothSessionConfigInput {
    sessionId: string;
    templateId: string;
    backgroundMode: "original" | "remove";
    backdropColor: string;
    effect: PhotoboothSessionConfig["effect"];
    countdownSeconds: LDRCountdownSeconds;
}

export interface CreatedInvitation {
    invitation_url: string;
    expires_at: string;
}

export interface JoinedSession {
    session_id: string;
    participant_id: string;
    participant_role: "B";
    display_name: string;
    status: string;
}

export interface SessionPhoto {
    id: string;
    session_id: string;
    participant_id: string;
    storage_path: string;
    photo_order: number;
    mime_type: string;
    file_size: number;
    signed_url: string;
}

export interface FinalPhotoboothResult {
    session_id: string;
    template_id: string;
    storage_path: string;
    signed_url: string;
    created_at: string;
}

export interface SessionTemplate {
    template: PhotoboothTemplate;
    photoSlots: number;
}

// ============================================
// AUTHENTICATION
// ============================================

export async function ensureAnonymousAuth(): Promise<string> {
    const {
        data: { session },
        error: sessionError,
    } = await supabase.auth.getSession();

    if (sessionError) throw sessionError;

    if (session?.user) {
        console.log("AUTH USER ID:", session.user.id);
        return session.user.id;
    }

    const { data, error } = await supabase.auth.signInAnonymously();

    if (error) throw error;

    if (!data.user) {
        throw new Error("Unable to create anonymous user.");
    }

    console.log("AUTH USER ID:", data.user.id);
    return data.user.id;
}

// ============================================
// PERSON A: CREATE SESSION
// ============================================

export async function createPhotoboothSession(
    templateId: string,
    displayName: string,
    photoSlots: number = 4,
): Promise<CreatedSession> {
    await ensureAnonymousAuth();

    if (![2, 4, 6, 8, 10, 12].includes(photoSlots)) {
        throw new Error("Invalid photo slot count.");
    }

    const { data, error } = await supabase.rpc(
        "create_photobooth_session",
        {
            p_template_id: templateId,
            p_display_name: displayName.trim(),
            p_photo_slots: photoSlots,
        },
    );

    if (error) throw error;

    if (!data?.success || !data.session_id) {
        throw new Error("Failed to create photobooth session.");
    }

    return {
        session_id: data.session_id,
        participant_id: data.participant_id,
        user_id: data.user_id,
        participant_role: data.participant_role,
        display_name: data.display_name,
    };
}

// ============================================
// PERSON A: CREATE ROOM
// ============================================

export async function createPhotoboothRoom(
    displayName: string,
    photoSlots: number = 4,
): Promise<CreatedPhotoboothRoom> {
    await ensureAnonymousAuth();

    const cleanName = displayName.trim();

    if (!cleanName || cleanName.length > 100) {
        throw new Error("Name must contain 1-100 characters.");
    }

    if (![2, 4, 6, 8, 10, 12].includes(photoSlots)) {
        throw new Error("Invalid photo slot count.");
    }

    const { data, error } = await supabase.rpc(
        "create_photobooth_room",
        {
            p_display_name: cleanName,
            p_photo_slots: photoSlots,
        },
    );

    if (error) throw error;

    if (
        !data?.success ||
        !data.session_id ||
        !data.participant_id
    ) {
        throw new Error("Failed to create photobooth room.");
    }

    return {
        session_id: data.session_id,
        participant_id: data.participant_id,
        user_id: data.user_id,
        role: "A",
        display_name: data.display_name,
        photo_slots: data.photo_slots,
    };
}

// ============================================
// PERSON A: SAVE ROOM CONFIGURATION
// ============================================

export async function savePhotoboothSessionConfig(
    input: SavePhotoboothSessionConfigInput,
): Promise<SavedPhotoboothSessionConfig> {
    const { data, error } = await supabase.rpc(
        "save_photobooth_session_config",
        {
            p_session_id: input.sessionId,
            p_template_id: input.templateId,
            p_background_mode: input.backgroundMode,
            p_backdrop_color: input.backdropColor,
            p_effect: input.effect,
            p_countdown_seconds: input.countdownSeconds,
        },
    );

    if (error) throw error;

    if (!data?.success || !data.template_id) {
        throw new Error("Failed to save room configuration.");
    }

    return {
        template_id: data.template_id,
        background_mode: data.background_mode,
        backdrop_color: data.backdrop_color,
        effect: data.effect,
        countdown_seconds: data.countdown_seconds,
        configuration_completed_at: data.configuration_completed_at,
    };
}

// ============================================
// PERSON A: CREATE INVITATION
// ============================================

export async function createInvitation(
    sessionId: string,
): Promise<CreatedInvitation> {
    const { data, error } = await supabase.functions.invoke(
        "create-invitation",
        {
            body: {
                session_id: sessionId,
            },
        },
    );

    if (error) {
        console.error("Invitation function error:", {
            name: error.name,
            message: error.message,
            context: error.context,
        });

        throw error;
    }

    if (!data?.invitation_url) {
        throw new Error("Invitation URL was not returned.");
    }

    return {
        invitation_url: data.invitation_url,
        expires_at: data.expires_at,
    };
}

// ============================================
// PERSON B: JOIN SESSION
// ============================================

export async function joinPhotoboothSession(
    invitationToken: string,
    displayName: string,
): Promise<JoinedSession> {
    await ensureAnonymousAuth();

    const cleanToken = invitationToken.trim();
    const cleanDisplayName = displayName.trim();

    if (!/^[0-9a-f]{64}$/i.test(cleanToken)) {
        throw new Error("Invalid invitation link.");
    }

    if (!cleanDisplayName) {
        throw new Error("Please enter your name.");
    }

    if (cleanDisplayName.length > 100) {
        throw new Error("Name must be 100 characters or fewer.");
    }

    const { data, error } = await supabase.functions.invoke(
        "join-session",
        {
            body: {
                invitation_token: cleanToken,
                display_name: cleanDisplayName,
            },
        },
    );

    if (error) {
        console.error("Join session function error:", {
            name: error.name,
            message: error.message,
            context: error.context,
        });

        throw error;
    }

    if (!data?.success) {
        throw new Error(
            data?.error ?? "Unable to join this photobooth session.",
        );
    }

    if (
        !data.session_id ||
        !data.participant_id ||
        data.participant_role !== "B"
    ) {
        throw new Error("Invalid response from join-session.");
    }

    return {
        session_id: data.session_id,
        participant_id: data.participant_id,
        participant_role: "B",
        display_name: data.display_name ?? cleanDisplayName,
        status: data.status ?? "in_progress",
    };
}

// ============================================
// PHOTO: DATA URL TO BLOB
// ============================================

function dataUrlToBlob(dataUrl: string): Blob {
    const parts = dataUrl.split(",");

    if (parts.length !== 2) {
        throw new Error("Invalid photo data.");
    }

    const mimeMatch = parts[0].match(/data:(.*?);base64/);

    if (!mimeMatch) {
        throw new Error("Invalid photo format.");
    }

    const mimeType = mimeMatch[1];

    if (
        !["image/jpeg", "image/png", "image/webp"].includes(mimeType)
    ) {
        throw new Error("Unsupported photo format.");
    }

    const binary = atob(parts[1]);
    const bytes = new Uint8Array(binary.length);

    for (let index = 0; index < binary.length; index++) {
        bytes[index] = binary.charCodeAt(index);
    }

    return new Blob([bytes], { type: mimeType });
}

// ============================================
// PHOTO: UPLOAD TO STORAGE + SAVE METADATA
// ============================================

export async function uploadSessionPhoto(
    sessionId: string,
    participantId: string,
    photoOrder: number,
    photoDataUrl: string,
): Promise<void> {
    if (!sessionId || !participantId) {
        throw new Error("Session or participant information is missing.");
    }

    if (
        !Number.isInteger(photoOrder) ||
        photoOrder < 1 ||
        photoOrder > 6
    ) {
        throw new Error("Invalid photo order.");
    }

    const photoBlob = dataUrlToBlob(photoDataUrl);

    if (photoBlob.size === 0 || photoBlob.size > 10 * 1024 * 1024) {
        throw new Error("Photo must be larger than 0 and no more than 10 MB.");
    }

    const mimeType = photoBlob.type;
    const extension = mimeType === "image/png"
        ? "png"
        : mimeType === "image/webp"
        ? "webp"
        : "jpg";

    const storagePath =
        `${sessionId}/${participantId}/${photoOrder}.${extension}`;

    // Remove old metadata first, if this is a retake.
    const { error: deleteMetadataError } = await supabase
        .from("photobooth_photos")
        .delete()
        .eq("participant_id", participantId)
        .eq("photo_order", photoOrder);

    if (deleteMetadataError) {
        throw deleteMetadataError;
    }

    // Upload or replace the image in the private bucket.
    const { error: uploadError } = await supabase.storage
        .from("photobooth-photos")
        .upload(storagePath, photoBlob, {
            contentType: mimeType,
            upsert: true,
        });

    if (uploadError) {
        throw uploadError;
    }

    // Save photo metadata.
    const { error: insertError } = await supabase
        .from("photobooth_photos")
        .insert({
            session_id: sessionId,
            participant_id: participantId,
            storage_path: storagePath,
            photo_order: photoOrder,
            mime_type: mimeType,
            file_size: photoBlob.size,
        });

    if (insertError) {
        throw insertError;
    }
}

// ============================================
// PHOTO: GET ALL SESSION PHOTOS
// ============================================

export async function getSessionPhotos(
    sessionId: string,
): Promise<SessionPhoto[]> {
    const { data, error } = await supabase
        .from("photobooth_photos")
        .select(`
            id,
            session_id,
            participant_id,
            storage_path,
            photo_order,
            mime_type,
            file_size
        `)
        .eq("session_id", sessionId)
        .order("photo_order", { ascending: true });

    if (error) throw error;

    const photos = data ?? [];

    return Promise.all(
        photos.map(async (photo) => {
            const { data: signedData, error: signedError } = await supabase
                .storage
                .from("photobooth-photos")
                .createSignedUrl(photo.storage_path, 3600);

            if (signedError) throw signedError;

            return {
                ...photo,
                signed_url: signedData.signedUrl,
            };
        }),
    );
}

// ============================================
// PHOTO: REALTIME SUBSCRIPTION
// ============================================

export function subscribeToSessionPhotos(
    sessionId: string,
    onChange: () => void,
) {
    return supabase
        .channel(`session-photos-${sessionId}`)
        .on(
            "postgres_changes",
            {
                event: "*",
                schema: "public",
                table: "photobooth_photos",
                filter: `session_id=eq.${sessionId}`,
            },
            () => {
                onChange();
            },
        )
        .subscribe();
}

// ============================================
// SESSION STATUS: REALTIME SUBSCRIPTION
// ============================================

export function subscribeToSessionStatus(
    sessionId: string,
    onChange: () => void,
) {
    return supabase
        .channel(`session-status-${sessionId}`)
        .on(
            "postgres_changes",
            {
                event: "UPDATE",
                schema: "public",
                table: "photobooth_sessions",
                filter: `id=eq.${sessionId}`,
            },
            () => {
                onChange();
            },
        )
        .subscribe();
}

// ============================================
// PARTICIPANT STATUS: REALTIME SUBSCRIPTION
// ============================================

export function subscribeToParticipantStatus(
    sessionId: string,
    onChange: () => void,
) {
    return supabase
        .channel(`participant-status-${sessionId}`)
        .on(
            "postgres_changes",
            {
                event: "UPDATE",
                schema: "public",
                table: "photobooth_participants",
                filter: `session_id=eq.${sessionId}`,
            },
            () => {
                onChange();
            },
        )
        .subscribe();
}

// ============================================
// SESSION TEMPLATE
// ============================================

export async function getSessionTemplate(
    sessionId: string,
): Promise<SessionTemplate> {
    if (!sessionId) {
        throw new Error("Session ID is missing.");
    }

    const { data, error } = await supabase.rpc(
        "get_photobooth_session_result",
        {
            p_session_id: sessionId,
        },
    );

    if (error) {
        throw new Error(
            `Failed to load session template: ${error.message}`,
        );
    }

    const session = Array.isArray(data) ? data[0] : null;

    if (!session?.template_id) {
        throw new Error(
            "Session not found or you are not a participant.",
        );
    }

    const template = await getTemplateById(session.template_id);

    return {
        template,
        photoSlots: session.photo_slots ?? 4,
    };
}

// ============================================
// SESSION CONFIGURATION
// ============================================

export async function getPhotoboothSessionConfig(
    sessionId: string,
): Promise<PhotoboothSessionConfig> {
    if (!sessionId) {
        throw new Error("Session ID is missing.");
    }

    const { data, error } = await supabase.rpc(
        "get_photobooth_session_config",
        {
            p_session_id: sessionId,
        },
    );

    if (error) throw error;

    const config = Array.isArray(data) ? data[0] : null;

    if (!config || !config.template_id) {
        throw new Error(
            "Room configuration is not completed or session is unavailable.",
        );
    }

    return {
        template_id: config.template_id,
        photo_slots: config.photo_slots,
        background_mode: config.background_mode,
        backdrop_color: config.backdrop_color,
        effect: config.effect,
        countdown_seconds: config.countdown_seconds,
        configuration_completed_at: config.configuration_completed_at,
    };
}

// ============================================
// FINAL PHOTO RESULT
// ============================================

export async function getFinalPhotoboothResult(
    sessionId: string,
): Promise<FinalPhotoboothResult | null> {
    if (!sessionId) {
        throw new Error("Session ID is missing.");
    }

    const { data, error } = await supabase.rpc(
        "get_photobooth_session_result",
        {
            p_session_id: sessionId,
        },
    );

    if (error) {
        throw new Error(
            `Failed to load final result: ${error.message}`,
        );
    }

    const session = Array.isArray(data) ? data[0] : null;

    if (!session?.final_storage_path || !session?.final_created_at) {
        return null;
    }

    const { data: signedData, error: signedError } = await supabase.storage
        .from("photobooth-photos")
        .createSignedUrl(session.final_storage_path, 3600);

    if (signedError) {
        throw new Error(
            `Failed to create final result URL: ${signedError.message}`,
        );
    }

    return {
        session_id: sessionId,
        template_id: session.template_id,
        storage_path: session.final_storage_path,
        signed_url: signedData.signedUrl,
        created_at: session.final_created_at,
    };
}

// ============================================
// FINAL PHOTO: UPLOAD
// ============================================

export async function uploadFinalPhotoboothResult(
    sessionId: string,
    participantId: string,
    imageBlob: Blob,
): Promise<string> {
    if (!sessionId || !participantId) {
        throw new Error("Session or participant ID is missing.");
    }

    if (imageBlob.type !== "image/jpeg") {
        throw new Error("Final result must be a JPEG image.");
    }

    if (imageBlob.size > 10 * 1024 * 1024) {
        throw new Error("Final image exceeds the 10 MB limit.");
    }

    // Verify that the current participant is Person A.
    const { data: participant, error: participantError } = await supabase
        .from("photobooth_participants")
        .select("id, participant_role")
        .eq("id", participantId)
        .eq("session_id", sessionId)
        .single();

    if (participantError || !participant) {
        throw new Error("Unable to verify session participant.");
    }

    if (participant.participant_role !== "A") {
        throw new Error("Only Person A can upload the final result.");
    }

    // Check whether a final result already exists.
    const { data: sessionData, error: sessionError } = await supabase.rpc(
        "get_photobooth_session_result",
        {
            p_session_id: sessionId,
        },
    );

    if (sessionError) {
        throw new Error(
            `Failed to check final result: ${sessionError.message}`,
        );
    }

    const session = Array.isArray(sessionData) ? sessionData[0] : null;

    if (session?.final_storage_path) {
        return session.final_storage_path;
    }

    const storagePath = `${sessionId}/${participantId}/final.jpg`;

    // Upload the composite image.
    const { error: uploadError } = await supabase.storage
        .from("photobooth-photos")
        .upload(storagePath, imageBlob, {
            contentType: "image/jpeg",
            upsert: false,
        });

    if (uploadError) {
        // Check whether another request already saved the result.
        const { data: latestData } = await supabase.rpc(
            "get_photobooth_session_result",
            { p_session_id: sessionId },
        );

        const latestSession = Array.isArray(latestData) ? latestData[0] : null;

        if (latestSession?.final_storage_path) {
            return latestSession.final_storage_path;
        }

        throw new Error(
            `Failed to upload final result: ${uploadError.message}`,
        );
    }

    // Register the uploaded file in the session.
    const { data: savedPath, error: saveError } = await supabase.rpc(
        "save_final_photobooth_result",
        {
            p_session_id: sessionId,
            p_storage_path: storagePath,
        },
    );

    if (saveError) {
        throw new Error(
            `Failed to save final result: ${saveError.message}`,
        );
    }

    return savedPath;
}

// ==========================================
// LDR PHOTO EFFECT STUDIO
// ==========================================

export async function getSessionPhotoEdits(
    sessionId: string,
): Promise<LDRPhotoEditWithUrl[]> {
    const { data: photos, error: photosError } = await supabase
        .from("photobooth_photos")
        .select("id")
        .eq("session_id", sessionId);

    if (photosError) {
        throw photosError;
    }

    const photoIds = (photos ?? []).map((photo) => photo.id);

    if (photoIds.length === 0) {
        return [];
    }

    // Ambil pengaturan edit untuk semua foto tersebut.
    const { data: edits, error: editsError } = await supabase
        .from("photobooth_photo_edits")
        .select("*")
        .in("photo_id", photoIds);

    if (editsError) {
        throw editsError;
    }

    // Buat signed URL untuk foto hasil background removal.
    return Promise.all(
        (edits ?? []).map(async (edit) => {
            let signedUrl: string | null = null;

            if (edit.edited_storage_path) {
                const { data, error } = await supabase.storage
                    .from("photobooth-photos")
                    .createSignedUrl(edit.edited_storage_path, 3600);

                if (!error && data) {
                    signedUrl = data.signedUrl;
                }
            }

            return {
                ...(edit as LDRPhotoEdit),
                signed_url: signedUrl,
            };
        }),
    );
}

export async function saveSessionPhotoEdit(
    photoId: string,
    updates: LDRPhotoEditUpdate,
): Promise<LDRPhotoEdit> {
    const validEffects = [
        "original",
        "vintage",
        "monochrome",
        "warm",
        "cool",
        "soft-glow",
        "bright",
        "contrast",
    ];

    if (
        updates.background_mode !== undefined &&
        !["original", "remove"].includes(updates.background_mode)
    ) {
        throw new Error("Invalid background mode.");
    }

    if (
        updates.backdrop_color !== undefined &&
        !/^#[0-9A-Fa-f]{6}$/.test(updates.backdrop_color)
    ) {
        throw new Error("Invalid backdrop color.");
    }

    if (
        updates.effect !== undefined &&
        !validEffects.includes(updates.effect)
    ) {
        throw new Error("Invalid photo effect.");
    }

    const { data, error } = await supabase
        .from("photobooth_photo_edits")
        .upsert(
            {
                photo_id: photoId,
                ...updates,
            },
            {
                onConflict: "photo_id",
            },
        )
        .select("*")
        .single();

    if (error) {
        throw error;
    }

    return data as LDRPhotoEdit;
}

export async function uploadEditedSessionPhoto(
    sessionId: string,
    participantId: string,
    photoId: string,
    imageBlob: Blob,
): Promise<string> {
    if (!sessionId || !participantId || !photoId) {
        throw new Error("Session, participant, or photo ID is missing.");
    }

    if (imageBlob.type !== "image/png") {
        throw new Error("Edited photo must be a PNG image.");
    }

    if (imageBlob.size === 0 || imageBlob.size > 10 * 1024 * 1024) {
        throw new Error(
            "Edited photo must be larger than 0 and no more than 10 MB.",
        );
    }

    // Verify that the photo belongs to the current participant.
    const { data: photo, error: photoError } = await supabase
        .from("photobooth_photos")
        .select("id, session_id, participant_id")
        .eq("id", photoId)
        .eq("session_id", sessionId)
        .eq("participant_id", participantId)
        .single();

    if (photoError || !photo) {
        throw new Error("You are not allowed to edit this photo.");
    }

    // Generate a unique path to avoid overwriting existing Storage objects.
    const versionId = crypto.randomUUID();

    const storagePath =
        `${sessionId}/${participantId}/edits/${photoId}-${versionId}.png`;

    const { error: uploadError } = await supabase.storage
        .from("photobooth-photos")
        .upload(storagePath, imageBlob, {
            contentType: "image/png",
            upsert: false,
        });

    if (uploadError) {
        throw new Error(
            `Failed to upload edited photo: ${uploadError.message}`,
        );
    }

    return storagePath;
}

export function subscribeToSessionPhotoEdits(
    sessionId: string,
    onChange: () => void,
) {
    return supabase
        .channel(`session-photo-edits-${sessionId}`)
        .on(
            "postgres_changes",
            {
                event: "*",
                schema: "public",
                table: "photobooth_photo_edits",
            },
            () => {
                onChange();
            },
        )
        .subscribe();
}
