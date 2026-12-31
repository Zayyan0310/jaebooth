import { supabase } from "./supabase";
import type {
    LDRCountdownSeconds,
    PhotoboothSessionConfig,
} from "./sessionService";

// ============================================
// TYPES
// ============================================

export type LDRStudioSettings = Pick<
    PhotoboothSessionConfig,
    | "background_mode"
    | "backdrop_color"
    | "effect"
    | "countdown_seconds"
>;

export interface UpdateLDRStudioSettingsInput {
    sessionId: string;
    settings: LDRStudioSettings;
}

export interface LDRStudioSettingsConnection {
    sendSettings: (settings: LDRStudioSettings) => Promise<void>;
    close: () => Promise<void>;
}

type SettingsPayload = {
    settings?: LDRStudioSettings;
};

// ============================================
// VALIDATION
// ============================================

const VALID_BACKGROUND_MODES = ["original", "remove"] as const;

const VALID_EFFECTS = [
    "original",
    "vintage",
    "monochrome",
    "warm",
    "cool",
    "soft-glow",
    "bright",
    "contrast",
] as const;

const VALID_COUNTDOWNS: LDRCountdownSeconds[] = [3, 5, 10];

const CHANNEL_WAIT_TIMEOUT_MS = 15000;

function isValidSettings(
    value: unknown,
): value is LDRStudioSettings {
    if (!value || typeof value !== "object") {
        return false;
    }

    const settings = value as Record<string, unknown>;

    return (
        typeof settings.background_mode === "string" &&
        VALID_BACKGROUND_MODES.includes(
            settings.background_mode as typeof VALID_BACKGROUND_MODES[number],
        ) &&
        typeof settings.backdrop_color === "string" &&
        /^#[0-9A-Fa-f]{6}$/.test(settings.backdrop_color) &&
        typeof settings.effect === "string" &&
        VALID_EFFECTS.includes(
            settings.effect as typeof VALID_EFFECTS[number],
        ) &&
        typeof settings.countdown_seconds === "number" &&
        VALID_COUNTDOWNS.includes(
            settings.countdown_seconds as LDRCountdownSeconds,
        )
    );
}

// ============================================
// GET SETTINGS
// ============================================

export async function getLDRStudioSettings(
    sessionId: string,
): Promise<LDRStudioSettings> {
    if (!sessionId) {
        throw new Error("Session ID is missing.");
    }

    const { data, error } = await supabase.rpc(
        "get_photobooth_session_config",
        {
            p_session_id: sessionId,
        },
    );

    if (error) {
        throw error;
    }

    const config = Array.isArray(data) ? data[0] : null;

    if (!config) {
        throw new Error(
            "Studio settings are unavailable or the session is inaccessible.",
        );
    }

    const settings: LDRStudioSettings = {
        background_mode: config.background_mode,
        backdrop_color: config.backdrop_color,
        effect: config.effect,
        countdown_seconds: config.countdown_seconds,
    };

    if (!isValidSettings(settings)) {
        throw new Error("The saved Studio settings are invalid.");
    }

    return settings;
}

// ============================================
// UPDATE SETTINGS
// Person A authorization is enforced by SQL RPC.
// ============================================

export async function updateLDRStudioSettings(
    input: UpdateLDRStudioSettingsInput,
): Promise<LDRStudioSettings> {
    if (!input.sessionId) {
        throw new Error("Session ID is missing.");
    }

    if (!isValidSettings(input.settings)) {
        throw new Error("Invalid Studio settings.");
    }

    const { data, error } = await supabase.rpc(
        "update_photobooth_studio_settings",
        {
            p_session_id: input.sessionId,
            p_background_mode: input.settings.background_mode,
            p_backdrop_color: input.settings.backdrop_color,
            p_effect: input.settings.effect,
            p_countdown_seconds: input.settings.countdown_seconds,
        },
    );

    if (error) {
        throw error;
    }

    console.log(
        "[LDR Settings] RPC response:",
        JSON.stringify(data, null, 2),
    );

    const result = Array.isArray(data) ? data[0] : data;

    const savedSettings: LDRStudioSettings = {
        background_mode: result?.background_mode,
        backdrop_color: result?.backdrop_color,
        effect: result?.effect,
        countdown_seconds: result?.countdown_seconds,
    };

    if (!isValidSettings(savedSettings)) {
        throw new Error(
            "The server returned an invalid Studio settings response.",
        );
    }

    return savedSettings;
}

// ============================================
// WAIT FOR EXISTING CAPTURE CHANNEL
// ============================================

async function getJoinedStudioChannel(
    sessionId: string,
) {
    const topic = `realtime:ldr-room:${sessionId}`;
    const startedAt = Date.now();

    console.log(
        "[LDR Settings] Looking for existing Studio channel:",
        topic,
    );

    while (Date.now() - startedAt < CHANNEL_WAIT_TIMEOUT_MS) {
        const channel = supabase
            .getChannels()
            .find((existingChannel) => existingChannel.topic === topic);

        if (channel?.state === "joined") {
            console.log(
                "[LDR Settings] Reusing existing Capture channel:",
                channel.topic,
                channel.state,
            );

            return channel;
        }

        if (channel?.state === "errored" || channel?.state === "closed") {
            throw new Error(
                `Existing Studio channel is unavailable. State: ${channel.state}`,
            );
        }

        await new Promise<void>((resolve) => {
            setTimeout(resolve, 100);
        });
    }

    throw new Error(
        "Studio Capture channel was not ready. Settings subscription could not start.",
    );
}

// ============================================
// REALTIME SUBSCRIPTION
// Reuses the existing Capture channel.
// Does not create or remove another channel.
// ============================================

export async function subscribeToLDRStudioSettings(
    sessionId: string,
    onChange: (settings: LDRStudioSettings) => void,
): Promise<LDRStudioSettingsConnection> {
    if (!sessionId) {
        throw new Error("Session ID is missing.");
    }

    const channel = await getJoinedStudioChannel(sessionId);

    let active = true;

    channel.on(
        "broadcast",
        { event: "studio-settings" },
        ({ payload }) => {
            if (!active) return;

            const message = payload as SettingsPayload;

            if (!isValidSettings(message?.settings)) {
                console.warn(
                    "[LDR Settings] Invalid broadcast payload received.",
                    payload,
                );
                return;
            }

            console.log(
                "[LDR Settings] Received settings:",
                message.settings,
            );

            onChange(message.settings);
        },
    );

    console.log(
        "[LDR Settings] Settings listener attached to existing channel:",
        channel.topic,
    );

    return {
        sendSettings: async (settings: LDRStudioSettings) => {
            if (!isValidSettings(settings)) {
                throw new Error("Invalid Studio settings.");
            }

            if (!active) {
                throw new Error(
                    "Studio settings connection is already closed.",
                );
            }

            if (channel.state !== "joined") {
                throw new Error(
                    `Cannot send Studio settings. Channel state: ${channel.state}`,
                );
            }

            console.log(
                "[LDR Settings] Sending settings:",
                settings,
            );

            const result = await channel.send({
                type: "broadcast",
                event: "studio-settings",
                payload: {
                    settings,
                },
            });

            console.log(
                "[LDR Settings] Broadcast result:",
                result,
            );

            if (result !== "ok") {
                throw new Error(
                    `Failed to broadcast Studio settings: ${result}`,
                );
            }
        },

        close: async () => {
            console.log(
                "[LDR Settings] Closing settings listener:",
                channel.topic,
            );

            // Jangan removeChannel di sini.
            // Channel ini dimiliki oleh ldrStudioCaptureService.
            active = false;
        },
    };
}
