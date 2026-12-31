import { supabase } from "./supabase";
import type { LDRStudioSettings } from "./ldrStudioSettingsService";

// ============================================
// TYPES
// ============================================

export interface LDRStudioCaptureCommand {
    captureId: string;
    fromParticipantId: string;
    captureAt: number;
    countdownSeconds: 3 | 5 | 10;
}

export interface LDRStudioCaptureConnection {
    sendCaptureCommand: (
        command: LDRStudioCaptureCommand,
    ) => Promise<void>;

    sendSettings: (
        settings: LDRStudioSettings,
    ) => Promise<void>;

    close: () => Promise<void>;
}

// ============================================
// VALIDATION
// ============================================

function isValidCaptureCommand(
    payload: unknown,
): payload is LDRStudioCaptureCommand {
    if (!payload || typeof payload !== "object") {
        return false;
    }

    const command = payload as Record<string, unknown>;

    return (
        typeof command.captureId === "string" &&
        command.captureId.length > 0 &&
        typeof command.fromParticipantId === "string" &&
        command.fromParticipantId.length > 0 &&
        typeof command.captureAt === "number" &&
        Number.isFinite(command.captureAt) &&
        typeof command.countdownSeconds === "number" &&
        [3, 5, 10].includes(command.countdownSeconds)
    );
}

function isValidSettings(
    value: unknown,
): value is LDRStudioSettings {
    if (!value || typeof value !== "object") {
        return false;
    }

    const settings = value as Record<string, unknown>;

    const validBackgroundModes = ["original", "remove"];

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

    return (
        typeof settings.background_mode === "string" &&
        validBackgroundModes.includes(settings.background_mode) &&
        typeof settings.backdrop_color === "string" &&
        /^#[0-9A-Fa-f]{6}$/.test(settings.backdrop_color) &&
        typeof settings.effect === "string" &&
        validEffects.includes(settings.effect) &&
        typeof settings.countdown_seconds === "number" &&
        [3, 5, 10].includes(settings.countdown_seconds)
    );
}

// ============================================
// CREATE SHARED LDR ROOM CHANNEL
// ============================================

export async function createLDRStudioCaptureChannel(
    sessionId: string,
    participantId: string,
    onCaptureCommand: (
        command: LDRStudioCaptureCommand,
    ) => void,
    onStudioSettingsChange?: (
        settings: LDRStudioSettings,
    ) => void,
): Promise<LDRStudioCaptureConnection> {
    if (!sessionId || !participantId) {
        throw new Error(
            "Session ID dan Participant ID wajib tersedia.",
        );
    }

    const channel = supabase.channel(
        `ldr-room:${sessionId}`,
        {
            config: {
                private: true,
            },
        },
    );

    // ========================================
    // CAPTURE LISTENER
    // ========================================

    channel.on(
        "broadcast",
        { event: "studio-capture" },
        ({ payload }) => {
            if (!isValidCaptureCommand(payload)) {
                return;
            }

            // Abaikan perintah dari perangkat sendiri.
            if (
                payload.fromParticipantId === participantId
            ) {
                return;
            }

            onCaptureCommand(payload);
        },
    );

    // ========================================
    // STUDIO SETTINGS LISTENER
    // ========================================

    channel.on(
        "broadcast",
        { event: "studio-settings" },
        ({ payload }) => {
            const message = payload as {
                settings?: unknown;
            };

            if (!isValidSettings(message?.settings)) {
                console.warn(
                    "[LDR Settings] Invalid settings broadcast:",
                    payload,
                );
                return;
            }

            console.log(
                "[LDR Settings] Received settings:",
                message.settings,
            );

            onStudioSettingsChange?.(message.settings);
        },
    );

    // ========================================
    // SUBSCRIBE
    // ========================================

    console.log(
        "[LDR Room] Initializing shared channel:",
        channel.topic,
    );

    await new Promise<void>((resolve, reject) => {
        channel.subscribe((status, error) => {
            console.log(
                "[LDR Room] Channel status:",
                status,
                "State:",
                channel.state,
            );

            if (error) {
                console.error(
                    "[LDR Room] Channel error:",
                    error,
                );
            }

            if (status === "SUBSCRIBED") {
                console.log(
                    "[LDR Room] Shared channel successfully connected.",
                );

                resolve();
                return;
            }

            if (
                status === "CHANNEL_ERROR" ||
                status === "TIMED_OUT" ||
                status === "CLOSED"
            ) {
                reject(
                    error ??
                        new Error(
                            `LDR room channel failed: ${status}`,
                        ),
                );
            }
        });
    }).catch(async (error) => {
        await supabase.removeChannel(channel);
        throw error;
    });

    // ========================================
    // CONNECTION
    // ========================================

    return {
        sendCaptureCommand: async (command) => {
            if (
                !isValidCaptureCommand(command) ||
                command.fromParticipantId !== participantId
            ) {
                throw new Error(
                    "Perintah capture tidak valid.",
                );
            }

            const result = await channel.send({
                type: "broadcast",
                event: "studio-capture",
                payload: command,
            });

            if (result !== "ok") {
                throw new Error(
                    `Gagal mengirim capture command: ${result}`,
                );
            }
        },

        sendSettings: async (settings) => {
            if (!isValidSettings(settings)) {
                throw new Error(
                    "Studio settings tidak valid.",
                );
            }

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
                "[LDR Room] Closing shared channel:",
                channel.topic,
            );

            await supabase.removeChannel(channel);
        },
    };
}
