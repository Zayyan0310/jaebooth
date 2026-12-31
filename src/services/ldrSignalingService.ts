import { supabase } from "./supabase";

// ============================================
// TYPES
// ============================================

export type LDRSignalMessage =
    | {
        type: "offer" | "answer";
        fromParticipantId: string;
        toParticipantId: string | null;
        description: RTCSessionDescriptionInit;
    }
    | {
        type: "ice-candidate";
        fromParticipantId: string;
        toParticipantId: string | null;
        candidate: RTCIceCandidateInit;
    };

export interface LDRSignalingConnection {
    sendSignal: (message: LDRSignalMessage) => Promise<void>;
    close: () => Promise<void>;
}

interface LDRPresence {
    participantId?: string;
}

// ============================================
// VALIDATION
// ============================================

function isValidSignalMessage(
    payload: unknown,
): payload is LDRSignalMessage {
    if (!payload || typeof payload !== "object") {
        return false;
    }

    const message = payload as Record<string, unknown>;

    if (
        typeof message.fromParticipantId !== "string" ||
        !(
            typeof message.toParticipantId === "string" ||
            message.toParticipantId === null
        )
    ) {
        return false;
    }

    if (message.type === "offer" || message.type === "answer") {
        return (
            typeof message.description === "object" &&
            message.description !== null
        );
    }

    if (message.type === "ice-candidate") {
        return (
            typeof message.candidate === "object" &&
            message.candidate !== null
        );
    }

    return false;
}

// ============================================
// CREATE SIGNALING CHANNEL
// ============================================

export async function createLDRSignalingChannel(
    sessionId: string,
    participantId: string,
    onSignal: (message: LDRSignalMessage) => void,
    onPeerJoin: (participantId: string) => void,
): Promise<LDRSignalingConnection> {
    if (!sessionId || !participantId) {
        throw new Error(
            "Session ID dan Participant ID wajib tersedia.",
        );
    }

    const notifiedParticipants = new Set<string>();

    const notifyPeer = (peerId: string) => {
        if (
            !peerId ||
            peerId === participantId ||
            notifiedParticipants.has(peerId)
        ) {
            return;
        }

        notifiedParticipants.add(peerId);
        onPeerJoin(peerId);
    };

    const channel = supabase.channel(
        `ldr-room:${sessionId}:signaling`,
        {
            config: {
                private: true,
                presence: {
                    key: participantId,
                },
            },
        },
    );

    console.log(
        "[LDR Signaling] Channel created:",
        channel.topic,
        channel.state,
    );

    // ========================================
    // BROADCAST LISTENER
    // ========================================

    console.log(
        "[LDR Signaling] Before broadcast listener:",
        channel.state,
    );

    channel.on(
        "broadcast",
        { event: "signal" },
        ({ payload }) => {
            if (
                isValidSignalMessage(payload) &&
                payload.fromParticipantId !== participantId &&
                (
                    payload.toParticipantId === null ||
                    payload.toParticipantId === participantId
                )
            ) {
                onSignal(payload);
            }
        },
    );

    // ========================================
    // PRESENCE SYNC LISTENER
    // ========================================

    console.log(
        "[LDR Signaling] Before presence sync listener:",
        channel.state,
    );

    channel.on(
        "presence",
        { event: "sync" },
        () => {
            const presenceState = channel.presenceState<LDRPresence>();

            Object.values(presenceState)
                .flat()
                .forEach((presence) => {
                    if (
                        typeof presence.participantId === "string"
                    ) {
                        notifyPeer(presence.participantId);
                    }
                });
        },
    );

    // ========================================
    // PRESENCE JOIN LISTENER
    // ========================================

    console.log(
        "[LDR Signaling] Before presence join listener:",
        channel.state,
    );

    channel.on(
        "presence",
        { event: "join" },
        ({ newPresences }) => {
            newPresences.forEach((presence) => {
                const metadata = presence as unknown as LDRPresence;

                if (
                    typeof metadata.participantId === "string"
                ) {
                    notifyPeer(metadata.participantId);
                }
            });
        },
    );

    // ========================================
    // SUBSCRIBE
    // ========================================

    console.log(
        "[LDR Signaling] Before subscribe:",
        channel.state,
    );

    await new Promise<void>((resolve, reject) => {
        channel.subscribe((status, error) => {
            console.log(
                "[LDR Signaling] Channel status:",
                status,
                "State:",
                channel.state,
            );

            if (error) {
                console.error(
                    "[LDR Signaling] Channel error:",
                    error,
                );
            }

            if (status === "SUBSCRIBED") {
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
                            `Realtime channel gagal: ${status}`,
                        ),
                );
            }
        });
    }).catch(async (error) => {
        await supabase.removeChannel(channel);
        throw error;
    });

    // ========================================
    // TRACK PRESENCE
    // ========================================

    console.log(
        "[LDR Signaling] Before presence track:",
        channel.state,
    );

    const presenceResult = await channel.track({
        participantId,
    });

    console.log(
        "[LDR Signaling] Presence track result:",
        presenceResult,
    );

    if (presenceResult !== "ok") {
        await supabase.removeChannel(channel);

        throw new Error(
            `Gagal mengumumkan kehadiran: ${presenceResult}`,
        );
    }

    // ========================================
    // RETURN CONNECTION
    // ========================================

    return {
        sendSignal: async (message) => {
            const result = await channel.send({
                type: "broadcast",
                event: "signal",
                payload: message,
            });

            if (result !== "ok") {
                throw new Error(
                    `Gagal mengirim signaling: ${result}`,
                );
            }
        },

        close: async () => {
            console.log(
                "[LDR Signaling] Closing channel:",
                channel.topic,
                channel.state,
            );

            await supabase.removeChannel(channel);
        },
    };
}
