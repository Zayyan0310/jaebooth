import {
    createLDRSignalingChannel,
    type LDRSignalingConnection,
    type LDRSignalMessage,
} from "./ldrSignalingService";

// ============================================
// TYPES
// ============================================

export interface LDRWebRTCConnection {
    peerConnection: RTCPeerConnection;
    close: () => Promise<void>;
}

export interface CreateLDRWebRTCConnectionInput {
    sessionId: string;
    participantId: string;
    partnerParticipantId: string;
    participantRole: "A" | "B";
    localStream: MediaStream;
    onRemoteStream: (stream: MediaStream) => void;
    onConnectionStateChange?: (
        state: RTCPeerConnectionState,
    ) => void;
}

// ============================================
// WEBRTC CONFIGURATION
// ============================================

const ICE_SERVERS: RTCIceServer[] = [
    {
        urls: "stun:stun.l.google.com:19302",
    },
];

// ============================================
// CREATE WEBRTC CONNECTION
// ============================================

export async function createLDRWebRTCConnection(
    input: CreateLDRWebRTCConnectionInput,
): Promise<LDRWebRTCConnection> {
    const {
        sessionId,
        participantId,
        partnerParticipantId,
        participantRole,
        localStream,
        onRemoteStream,
        onConnectionStateChange,
    } = input;

    if (!sessionId || !participantId || !partnerParticipantId) {
        throw new Error("Informasi peserta room tidak lengkap.");
    }

    if (participantId === partnerParticipantId) {
        throw new Error("ID peserta tidak boleh sama.");
    }

    console.log("[LDR WebRTC] Creating connection:", {
        sessionId,
        participantId,
        partnerParticipantId,
        participantRole,
    });

    if (!localStream || localStream.getTracks().length === 0) {
        throw new Error("Stream kamera lokal tidak tersedia.");
    }

    const peerConnection = new RTCPeerConnection({
        iceServers: ICE_SERVERS,
    });

    let signaling: LDRSignalingConnection | null = null;
    let isClosed = false;
    let isCreatingOffer = false;

    const pendingCandidates: RTCIceCandidateInit[] = [];
    const remoteStream = new MediaStream();

    // ========================================
    // ADD LOCAL CAMERA TRACKS
    // ========================================

    localStream.getTracks().forEach((track) => {
        peerConnection.addTrack(track, localStream);
    });

    // ========================================
    // RECEIVE REMOTE CAMERA
    // ========================================

    peerConnection.ontrack = (event) => {
        const incomingStream = event.streams[0];

        if (incomingStream) {
            incomingStream.getTracks().forEach((track) => {
                const exists = remoteStream
                    .getTracks()
                    .some((item) => item.id === track.id);

                if (!exists) {
                    remoteStream.addTrack(track);
                }
            });
        } else {
            const exists = remoteStream
                .getTracks()
                .some((track) => track.id === event.track.id);

            if (!exists) {
                remoteStream.addTrack(event.track);
            }
        }

        onRemoteStream(remoteStream);
    };

    // ========================================
    // CONNECTION STATE
    // ========================================

    peerConnection.onconnectionstatechange = () => {
        onConnectionStateChange?.(
            peerConnection.connectionState,
        );
    };

    // ========================================
    // SEND ICE CANDIDATES
    // ========================================

    peerConnection.onicecandidate = (event) => {
        if (!event.candidate || !signaling || isClosed) {
            return;
        }

        void signaling.sendSignal({
            type: "ice-candidate",
            fromParticipantId: participantId,
            toParticipantId: partnerParticipantId,
            candidate: event.candidate.toJSON(),
        }).catch((error) => {
            console.error("Gagal mengirim ICE candidate:", error);
        });
    };

    // ========================================
    // PROCESS PENDING ICE CANDIDATES
    // ========================================

    const addPendingCandidates = async () => {
        while (
            pendingCandidates.length > 0 &&
            peerConnection.remoteDescription &&
            !isClosed
        ) {
            const candidate = pendingCandidates.shift();

            if (!candidate) {
                continue;
            }

            await peerConnection.addIceCandidate(
                new RTCIceCandidate(candidate),
            );
        }
    };

    // ========================================
    // CREATE OFFER - PERSON A ONLY
    // ========================================

    const createRoomOffer = async () => {
        if (
            participantRole !== "A" ||
            isClosed ||
            isCreatingOffer ||
            peerConnection.signalingState !== "stable" ||
            peerConnection.localDescription
        ) {
            return;
        }

        isCreatingOffer = true;

        try {
            const offer = await peerConnection.createOffer();

            if (isClosed) {
                return;
            }

            await peerConnection.setLocalDescription(offer);

            if (!signaling || isClosed || !peerConnection.localDescription) {
                return;
            }

            await signaling.sendSignal({
                type: "offer",
                fromParticipantId: participantId,
                toParticipantId: partnerParticipantId,
                description: peerConnection.localDescription,
            });
        } catch (error) {
            console.error("Gagal membuat WebRTC offer:", error);
        } finally {
            isCreatingOffer = false;
        }
    };

    // ========================================
    // HANDLE SIGNALING
    // ========================================

    const handleSignal = async (message: LDRSignalMessage) => {
        if (
            isClosed ||
            message.fromParticipantId !== partnerParticipantId ||
            (
                message.toParticipantId !== null &&
                message.toParticipantId !== participantId
            )
        ) {
            return;
        }

        try {
            switch (message.type) {
                case "offer": {
                    if (
                        participantRole !== "B" ||
                        peerConnection.signalingState !== "stable"
                    ) {
                        return;
                    }

                    await peerConnection.setRemoteDescription(
                        new RTCSessionDescription(message.description),
                    );

                    await addPendingCandidates();

                    const answer = await peerConnection.createAnswer();

                    await peerConnection.setLocalDescription(answer);

                    if (!signaling || isClosed) {
                        return;
                    }

                    await signaling.sendSignal({
                        type: "answer",
                        fromParticipantId: participantId,
                        toParticipantId: partnerParticipantId,
                        description: peerConnection.localDescription!,
                    });

                    break;
                }

                case "answer": {
                    if (
                        participantRole !== "A" ||
                        peerConnection.signalingState !== "have-local-offer"
                    ) {
                        return;
                    }

                    await peerConnection.setRemoteDescription(
                        new RTCSessionDescription(message.description),
                    );

                    await addPendingCandidates();

                    break;
                }

                case "ice-candidate": {
                    if (peerConnection.remoteDescription) {
                        await peerConnection.addIceCandidate(
                            new RTCIceCandidate(message.candidate),
                        );
                    } else {
                        pendingCandidates.push(message.candidate);
                    }

                    break;
                }
            }
        } catch (error) {
            console.error("WebRTC signaling error:", error);
        }
    };

    // ========================================
    // SUBSCRIBE SIGNALING
    // ========================================

    let signalingReady = false;
    let partnerDetected = false;

    try {
        console.log("[LDR WebRTC] Creating signaling channel:", {
            sessionId,
            participantId,
        });
        signaling = await createLDRSignalingChannel(
            sessionId,
            participantId,
            (message) => {
                void handleSignal(message);
            },
            (joinedParticipantId) => {
                if (joinedParticipantId !== partnerParticipantId) return;

                partnerDetected = true;

                if (signalingReady) {
                    void createRoomOffer();
                }
            },
        );
    } catch (error) {
        isClosed = true;
        peerConnection.close();

        if (signaling) {
            await signaling.close();
        }

        throw error;
    }

    signalingReady = true;

    if (partnerDetected) {
        await createRoomOffer();
    }

    // ========================================
    // CLEANUP
    // ========================================

    return {
        peerConnection,

        close: async () => {
            if (isClosed) {
                return;
            }

            isClosed = true;

            peerConnection.ontrack = null;
            peerConnection.onicecandidate = null;
            peerConnection.onconnectionstatechange = null;

            peerConnection.close();

            if (signaling) {
                await signaling.close();
                signaling = null;
            }

            remoteStream.getTracks().forEach((track) => {
                track.stop();
            });

            pendingCandidates.length = 0;
        },
    };
}
