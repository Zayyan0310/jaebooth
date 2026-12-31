
import { useCallback, useEffect, useRef, useState } from "react";
import { useLocation, useNavigate, useParams } from "react-router-dom";

import {
    createInvitation,
    getSessionPhotos,
    getSessionTemplate,
    getFinalPhotoboothResult,
    uploadFinalPhotoboothResult,
    subscribeToSessionPhotos,
    subscribeToSessionStatus,
    subscribeToParticipantStatus,
    uploadSessionPhoto,
    getSessionPhotoEdits,
    subscribeToSessionPhotoEdits,
    uploadEditedSessionPhoto,
    saveSessionPhotoEdit,
    type SessionPhoto,
    type FinalPhotoboothResult,
    type SessionTemplate,
} from "../services/sessionService";

import {
    getLDRStudioSettings,
    subscribeToLDRStudioSettings,
    updateLDRStudioSettings,
    type LDRStudioSettings,
    type LDRStudioSettingsConnection,
} from "../services/ldrStudioSettingsService";

import {
    createLDRStudioCaptureChannel,
    type LDRStudioCaptureCommand,
    type LDRStudioCaptureConnection,
} from "../services/ldrStudioCaptureService";

import { supabase } from "../services/supabase";

import {
    createLDRWebRTCConnection,
    type LDRWebRTCConnection,
} from "../services/ldrWebRTCService";

import {
    composeFinalPhotoboothImage,
    composeLDRPhotoboothPreview,
} from "../components/FinalPhotoboothComposer";

import { useLDRBackgroundRemoval } from "../hooks/useLDRBackgroundRemoval";

import {
    LDR_BACKDROP_OPTIONS,
    type LDRPhotoEditWithUrl,
} from "../types/ldrEffectStudio";

interface StudioLocationState {
    participantId?: string;
    participantRole?: "A" | "B";
    displayName?: string;
}

export default function StudioPage() {
    const { sessionId } = useParams<{ sessionId: string }>();
    const location = useLocation();
    const navigate = useNavigate();

    const state = location.state as StudioLocationState | null;

    const {
        removeBackground,
        dispose: disposeBackgroundRemoval,
    } = useLDRBackgroundRemoval();

    useEffect(() => {
        return () => {
            disposeBackgroundRemoval();
        };
    }, [disposeBackgroundRemoval]);

    // ============================================
    // REFS
    // ============================================

    const studioSettingsConnectionRef = useRef<LDRStudioSettingsConnection | null>(
        null,
    );

    const studioCaptureConnectionRef =
        useRef<LDRStudioCaptureConnection | null>(null);

    const capturePhotoRef = useRef<() => Promise<void>>(
        async () => {},
    );

    const captureIntervalRef = useRef<number | null>(null);
    const captureLockRef = useRef(false);
    const activeCaptureIdRef = useRef<string | null>(null);

    const videoRef = useRef<HTMLVideoElement>(null);
    const remoteVideoRef = useRef<HTMLVideoElement>(null);

    const streamRef = useRef<MediaStream | null>(null);
    const webRTCRef = useRef<LDRWebRTCConnection | null>(null);
    const webRTCConnectingRef = useRef(false);

    const refreshingRef = useRef(false);

    // ============================================
    // PHOTO STATES
    // ============================================

    const [photos, setPhotos] = useState<(string | null)[]>([]);
    const [partnerPhotos, setPartnerPhotos] = useState<(string | null)[]>([]);

    const [sessionPhotoRecords, setSessionPhotoRecords] = useState<SessionPhoto[]>([]);
    const [photoEdits, setPhotoEdits] = useState<LDRPhotoEditWithUrl[]>([]);

    const [previewUrl, setPreviewUrl] = useState<string | null>(null);
    const [isGeneratingPreview, setIsGeneratingPreview] = useState(false);

    const [activeSlot, setActiveSlot] = useState<number | null>(0);

    // ============================================
    // CAMERA STATES
    // ============================================

    const [cameraReady, setCameraReady] = useState(false);
    const [isStartingCamera, setIsStartingCamera] = useState(false);
    const [cameraError, setCameraError] = useState("");
    const [isCameraOn, setIsCameraOn] = useState(false);

    const [remoteConnectionState, setRemoteConnectionState] =
        useState<RTCPeerConnectionState | "waiting">("waiting");

    const [webRTCError, setWebRTCError] = useState("");

    // ============================================
    // UPLOAD STATES
    // ============================================

    const [uploadingSlot, setUploadingSlot] = useState<number | null>(null);
    const [uploadError, setUploadError] = useState("");

    const [isLoadingPhotos, setIsLoadingPhotos] = useState(true);
    const [isLoadingPhotoEdits, setIsLoadingPhotoEdits] = useState(true);
    const [isRefreshingPhotos, setIsRefreshingPhotos] = useState(false);

    // ============================================
    // INVITATION STATES
    // ============================================

    const [invitationUrl, setInvitationUrl] = useState("");
    const [isCreatingInvitation, setIsCreatingInvitation] = useState(false);
    const [invitationError, setInvitationError] = useState("");
    const [invitationCopied, setInvitationCopied] = useState(false);

    // ============================================
    // TEMPLATE AND FINAL RESULT
    // ============================================

    const [sessionTemplate, setSessionTemplate] =
        useState<SessionTemplate | null>(null);

    const [finalResult, setFinalResult] =
        useState<FinalPhotoboothResult | null>(null);

    const [isComposingFinal, setIsComposingFinal] = useState(false);
    const [finalResultError, setFinalResultError] = useState("");

    // ============================================
    // SHARED STUDIO SETTINGS
    // ============================================

    const [studioSettings, setStudioSettings] =
        useState<LDRStudioSettings | null>(null);

    const [isLoadingStudioSettings, setIsLoadingStudioSettings] =
        useState(true);

    const [isSavingStudioSettings, setIsSavingStudioSettings] =
        useState(false);

    const [studioSettingsError, setStudioSettingsError] =
        useState("");

    // ============================================
    // SYNCHRONIZED CAPTURE STATES
    // ============================================

    const [countdownValue, setCountdownValue] = useState<number | null>(null);
    const [isCaptureBusy, setIsCaptureBusy] = useState(false);
    const [captureError, setCaptureError] = useState("");

    // ============================================
    // PARTICIPANT INFORMATION
    // ============================================

    const role = state?.participantRole;
    const participantId = state?.participantId;
    const displayName = state?.displayName ?? "Guest";
    const [isParticipationStatusLoading, setIsParticipationStatusLoading] =
        useState(true);

    const [hasCompletedParticipation, setHasCompletedParticipation] =
        useState(false);

    const [partnerHasCompletedParticipation, setPartnerHasCompletedParticipation] =
    useState(false);

    const [isCompletingParticipation, setIsCompletingParticipation] =
        useState(false);

    const [isSessionCompleted, setIsSessionCompleted] =
        useState(false);

    const [completionError, setCompletionError] = useState("");

    // ============================================
    // PARTICIPANT STATUS AND HEARTBEAT
    // ============================================

    useEffect(() => {
        if (!sessionId || !participantId) return;

        let cancelled = false;

        async function loadParticipationStatus() {
            try {
                const [participantResult, sessionResult] = await Promise.all([
                    supabase
                        .from("photobooth_participants")
                        .select("id, participant_role, completed_at")
                        .eq("session_id", sessionId!)
                        .order("participant_role"),

                    supabase
                        .from("photobooth_sessions")
                        .select("status")
                        .eq("id", sessionId!)
                        .maybeSingle(),
                ]);

                if (participantResult.error) {
                    throw participantResult.error;
                }

                if (sessionResult.error) {
                    throw sessionResult.error;
                }

                if (cancelled) return;

                const participants = participantResult.data ?? [];

                const ownParticipant = participants.find(
                    (participant) => participant.id === participantId,
                );

                const partner = participants.find(
                    (participant) => participant.id !== participantId,
                );

                setHasCompletedParticipation(
                    Boolean(ownParticipant?.completed_at),
                );

                setPartnerHasCompletedParticipation(
                    Boolean(partner?.completed_at),
                );

                setIsSessionCompleted(
                    sessionResult.data?.status === "completed",
                );
            } catch (error) {
                console.error(
                    "[LDR Heartbeat] Failed to load participation status:",
                    error,
                );
            } finally {
                if (!cancelled) {
                    setIsParticipationStatusLoading(false);
                }
            }
        }

        void loadParticipationStatus();

        return () => {
            cancelled = true;
        };
    }, [sessionId, participantId]);

    useEffect(() => {
        if (
            !sessionId ||
            !participantId ||
            isParticipationStatusLoading ||
            hasCompletedParticipation
        ) {
            return;
        }

        let cancelled = false;
        let heartbeatInProgress = false;
        let lastActivityAt = Date.now();

        function recordActivity() {
            if (document.visibilityState === "visible") {
                lastActivityAt = Date.now();
            }
        }

        async function sendHeartbeat() {
            if (
                cancelled ||
                heartbeatInProgress ||
                document.visibilityState !== "visible" ||
                Date.now() - lastActivityAt > 2 * 60_000
            ) {
                return;
            }

            heartbeatInProgress = true;

            try {
                const { error } = await supabase.rpc(
                    "heartbeat_photobooth_session",
                    {
                        p_session_id: sessionId!,
                    },
                );

                if (error) {
                    console.error(
                        "[LDR Heartbeat] Failed:",
                        error.message,
                    );
                }
            } catch (error) {
                console.error(
                    "[LDR Heartbeat] Unexpected error:",
                    error,
                );
            } finally {
                heartbeatInProgress = false;
            }
        }

        const activityEvents = [
            "pointerdown",
            "pointermove",
            "keydown",
            "touchstart",
            "wheel",
        ] as const;

        activityEvents.forEach((eventName) => {
            window.addEventListener(eventName, recordActivity, {
                passive: true,
            });
        });

        document.addEventListener("visibilitychange", recordActivity);

        // Heartbeat pertama ketika Studio dibuka.
        void sendHeartbeat();

        // Periksa aktivitas setiap 60 detik.
        const interval = window.setInterval(() => {
            void sendHeartbeat();
        }, 60_000);

        return () => {
            cancelled = true;
            window.clearInterval(interval);

            activityEvents.forEach((eventName) => {
                window.removeEventListener(eventName, recordActivity);
            });

            document.removeEventListener(
                "visibilitychange",
                recordActivity,
            );
        };
    }, [
        sessionId,
        participantId,
        isParticipationStatusLoading,
        hasCompletedParticipation,
    ]);

    // ============================================
    // TEMPLATE PHOTO CONFIGURATION
    // ============================================

    const configuredSlots = sessionTemplate?.photoSlots ?? 4;

    const totalPhotoSlots =
        Number.isInteger(configuredSlots) &&
        configuredSlots >= 2 &&
        configuredSlots <= 12 &&
        configuredSlots % 2 === 0
            ? configuredSlots
            : 4;

    const photosPerParticipant = totalPhotoSlots / 2;

    const completedPhotos = photos.filter(Boolean).length;
    const partnerCompletedPhotos = partnerPhotos.filter(Boolean).length;

    const allSessionPhotosCompleted =
        completedPhotos + partnerCompletedPhotos === totalPhotoSlots;

    // ============================================
    // LOAD PHOTOS
    // ============================================

    const loadSessionPhotos = useCallback(async () => {
        if (!sessionId || !participantId || !role) return;

        try {
            const sessionPhotos = await getSessionPhotos(sessionId);

            setSessionPhotoRecords(sessionPhotos);

            const ownPhotos: (string | null)[] =
                Array(photosPerParticipant).fill(null);

            const otherPhotos: (string | null)[] =
                Array(photosPerParticipant).fill(null);

            sessionPhotos.forEach((photo: SessionPhoto) => {
                const target =
                    photo.participant_id === participantId
                        ? ownPhotos
                        : otherPhotos;

                if (
                    photo.photo_order >= 1 &&
                    photo.photo_order <= photosPerParticipant
                ) {
                    target[photo.photo_order - 1] = photo.signed_url;
                }
            });

            setPhotos(ownPhotos);
            setPartnerPhotos(otherPhotos);

            const firstEmpty = ownPhotos.findIndex(
                (photo) => photo === null,
            );

            setActiveSlot(firstEmpty === -1 ? null : firstEmpty);

            return ownPhotos;
        } catch (error) {
            console.error("Load session photos error:", error);

            setUploadError(
                error instanceof Error
                    ? error.message
                    : "Unable to load session photos.",
            );

            throw error;
        } finally {
            setIsLoadingPhotos(false);
        }
    }, [
        sessionId,
        participantId,
        role,
        photosPerParticipant,
    ]);

    useEffect(() => {
        if (!sessionId || !participantId || !role) return;

        void loadSessionPhotos();

        const channel = subscribeToSessionPhotos(
            sessionId,
            () => void loadSessionPhotos(),
        );

        return () => {
            void channel.unsubscribe();
        };
    }, [sessionId, participantId, role, loadSessionPhotos]);

    // ============================================
    // SESSION STATUS REALTIME
    // ============================================

    useEffect(() => {
        if (!sessionId || !participantId) return;

        const channel = subscribeToSessionStatus(
            sessionId,
            async () => {
                try {
                    const { data, error } = await supabase
                        .from("photobooth_sessions")
                        .select("status")
                        .eq("id", sessionId)
                        .maybeSingle();

                    if (error) throw error;

                    if (data) {
                        setIsSessionCompleted(data.status === "completed");
                    }
                } catch (error) {
                    console.error(
                        "[LDR Session Status] Realtime update failed:",
                        error,
                    );
                }
            },
        );

        return () => {
            void channel.unsubscribe();
        };
    }, [sessionId, participantId]);

    // ============================================
    // PARTICIPANT STATUS REALTIME
    // ============================================

    useEffect(() => {
        if (!sessionId || !participantId || !role) return;

        const channel = subscribeToParticipantStatus(
            sessionId,
            async () => {
                try {
                    const { data, error } = await supabase
                        .from("photobooth_participants")
                        .select("id, participant_role, completed_at")
                        .eq("session_id", sessionId);

                    if (error) throw error;

                    const partner = (data ?? []).find(
                        (participant) =>
                            participant.id !== participantId,
                    );

                    setPartnerHasCompletedParticipation(
                        Boolean(partner?.completed_at),
                    );

                    const ownParticipant = (data ?? []).find(
                        (participant) =>
                            participant.id === participantId,
                    );

                    if (ownParticipant) {
                        setHasCompletedParticipation(
                            Boolean(ownParticipant.completed_at),
                        );
                    }
                } catch (error) {
                    console.error(
                        "[LDR Participant Status] Realtime update failed:",
                        error,
                    );
                }
            },
        );

        return () => {
            void channel.unsubscribe();
        };
    }, [sessionId, participantId, role]);

    // ============================================
    // LOAD PHOTO EDITS
    // ============================================

    const loadSessionPhotoEdits = useCallback(async () => {
        if (!sessionId) return;

        try {
            const edits = await getSessionPhotoEdits(sessionId);

            setPhotoEdits(edits);
            setIsLoadingPhotoEdits(false);

            return edits;
        } catch (error) {
            console.error("Load session photo edits error:", error);
            throw error;
        }
    }, [sessionId]);

    useEffect(() => {
        if (!sessionId) return;

        void loadSessionPhotoEdits().catch((error) => {
            console.error("Initial photo edits load error:", error);
        });

        const channel = subscribeToSessionPhotoEdits(
            sessionId,
            () => {
                void loadSessionPhotoEdits().catch((error) => {
                    console.error("Realtime photo edits load error:", error);
                });
            },
        );

        return () => {
            void channel.unsubscribe();
        };
    }, [sessionId, loadSessionPhotoEdits]);

    // ============================================
    // LOAD TEMPLATE
    // ============================================

    useEffect(() => {
        if (!sessionId) return;

        let cancelled = false;

        async function loadTemplate() {
            try {
                const template = await getSessionTemplate(sessionId!);

                if (!cancelled) {
                    setSessionTemplate(template);
                }
            } catch (error) {
                console.error("Load session template error:", error);

                if (!cancelled) {
                    setFinalResultError(
                        error instanceof Error
                            ? error.message
                            : "Unable to load session template.",
                    );
                }
            }
        }

        void loadTemplate();

        return () => {
            cancelled = true;
        };
    }, [sessionId]);

    // ============================================
    // GENERATE SHARED TEMPLATE PREVIEW
    // ============================================

    useEffect(() => {
        if (!sessionTemplate || !participantId) {
            setPreviewUrl(null);
            return;
        }

        let cancelled = false;

        async function generatePreview() {
            setIsGeneratingPreview(true);

            try {
                const preview = await composeLDRPhotoboothPreview(
                    sessionTemplate!.template,
                    sessionPhotoRecords,
                    participantId!,
                    totalPhotoSlots,
                    photoEdits,
                    studioSettings ?? undefined,
                );

                if (!cancelled) {
                    setPreviewUrl(preview);
                }
            } catch (error) {
                console.error("Generate LDR preview error:", error);

                if (!cancelled) {
                    setPreviewUrl(null);
                }
            } finally {
                if (!cancelled) {
                    setIsGeneratingPreview(false);
                }
            }
        }

        void generatePreview();

        return () => {
            cancelled = true;
        };
        }, [
        sessionTemplate,
        sessionPhotoRecords,
        participantId,
        totalPhotoSlots,
        photoEdits,
        studioSettings,
    ]);

    // ============================================
// LOAD AND SUBSCRIBE TO SHARED STUDIO SETTINGS
// ============================================

useEffect(() => {
    if (!sessionId || !participantId || !role) return;

    let cancelled = false;
    let initializationTimer: number | null = null;

    async function initializeStudioSettings() {
        try {
            console.log("[LDR Settings] Loading settings...");

            const settings = await getLDRStudioSettings(sessionId!);

            if (!cancelled) {
                setStudioSettings(settings);
                setStudioSettingsError("");
                setIsLoadingStudioSettings(false);
            }
        } catch (error) {
            console.error(
                "[LDR Settings] Load settings error:",
                error,
            );

            if (!cancelled) {
                setStudioSettingsError(
                    error instanceof Error
                        ? error.message
                        : "Unable to load Studio settings.",
                );

                setIsLoadingStudioSettings(false);
            }

            return;
        }

        if (cancelled) return;

        try {
            console.log(
                "[LDR Settings] Initializing Realtime subscription...",
            );

            const connection = await subscribeToLDRStudioSettings(
                sessionId!,
                (settings) => {
                    if (cancelled) return;

                    console.log(
                        "[LDR Settings] Received settings:",
                        settings,
                    );

                    setStudioSettings(settings);
                    setStudioSettingsError("");
                },
            );

            if (cancelled) {
                console.log(
                    "[LDR Settings] Initialization cancelled. Closing connection.",
                );

                await connection.close();
                return;
            }

            studioSettingsConnectionRef.current = connection;

            console.log(
                "[LDR Settings] Connection stored successfully.",
            );

            setStudioSettingsError("");
        } catch (error) {
            console.error(
                "[LDR Settings] Subscription error:",
                error,
            );

            if (!cancelled) {
                setStudioSettingsError(
                    error instanceof Error
                        ? `Realtime settings unavailable: ${error.message}`
                        : "Realtime settings unavailable.",
                );
            }
        }
    }

    initializationTimer = window.setTimeout(() => {
        if (!cancelled) {
            void initializeStudioSettings();
        }
    }, 100);

    return () => {
        console.log(
            "[LDR Settings] useEffect cleanup triggered.",
        );

        cancelled = true;

        if (initializationTimer !== null) {
            window.clearTimeout(initializationTimer);
            initializationTimer = null;
        }

        const connection = studioSettingsConnectionRef.current;

        studioSettingsConnectionRef.current = null;

        if (connection) {
            console.log(
                "[LDR Settings] Closing active connection.",
            );

            void connection.close();
        }
    };
}, [sessionId, participantId, role]);

    // ============================================
    // UPDATE SHARED STUDIO SETTINGS
    // PERSON A ONLY
    // ============================================

    async function handleUpdateStudioSettings(
        nextSettings: LDRStudioSettings,
    ) {
        if (
            !sessionId ||
            role !== "A" ||
            isSavingStudioSettings ||
            !studioSettings
        ) {
            return;
        }

        setIsSavingStudioSettings(true);
        setStudioSettingsError("");

        try {
            const connection = studioSettingsConnectionRef.current;

            if (!connection) {
                throw new Error(
                    "Studio settings Realtime connection is not ready.",
                );
            }

            const savedSettings = await updateLDRStudioSettings({
                sessionId,
                settings: nextSettings,
            });

            // Update tampilan Person A.
            setStudioSettings(savedSettings);

            // Kirim melalui koneksi Realtime yang sudah aktif.
            await connection.sendSettings(savedSettings);

        } catch (error) {
            console.error(
                "[LDR Settings] Update error:",
                error,
            );

            setStudioSettingsError(
                error instanceof Error
                    ? error.message
                    : "Unable to update Studio settings.",
            );
        } finally {
            setIsSavingStudioSettings(false);
        }
    }

    // ============================================
    // CHECK FINAL RESULT
    // ============================================

    const refreshFinalResult = useCallback(async () => {
        if (!sessionId) return;

        try {
            const result = await getFinalPhotoboothResult(sessionId);

            if (result) {
                setFinalResult(result);
                setFinalResultError("");
            }

            return result;
        } catch (error) {
            console.error("Load final result error:", error);

            setFinalResultError(
                error instanceof Error
                    ? error.message
                    : "Unable to load final result.",
            );

            return null;
        }
    }, [sessionId]);

    useEffect(() => {
        if (!sessionId) return;

        void refreshFinalResult();

        const interval = window.setInterval(() => {
            void refreshFinalResult();
        }, 3000);

        return () => {
            window.clearInterval(interval);
        };
    }, [sessionId, refreshFinalResult]);

    // ============================================
    // MANUAL REFRESH PHOTOS
    // ============================================

    const handleRefreshPhotos = useCallback(async () => {
        if (refreshingRef.current) return;

        refreshingRef.current = true;
        setIsRefreshingPhotos(true);
        setUploadError("");

        try {
            await loadSessionPhotos();
            await refreshFinalResult();
        } catch (error) {
            console.error("Refresh photos error:", error);

            setUploadError(
                error instanceof Error
                    ? error.message
                    : "Unable to refresh photos.",
            );
        } finally {
            refreshingRef.current = false;
            setIsRefreshingPhotos(false);
        }
    }, [loadSessionPhotos, refreshFinalResult]);

    // ============================================
    // CREATE FINAL COMPOSITE - MANUAL BY HOST
    // ============================================

    async function handleCreateFinalImage() {
        if (
            !sessionId ||
            !participantId ||
            role !== "A" ||
            !sessionTemplate ||
            finalResult ||
            isLoadingPhotos ||
            isLoadingPhotoEdits ||
            isComposingFinal
        ) {
            return;
        }

        const ownPhotoCount = sessionPhotoRecords.filter(
            (photo) => photo.participant_id === participantId,
        ).length;

        const partnerPhotoCount = sessionPhotoRecords.filter(
            (photo) => photo.participant_id !== participantId,
        ).length;

        if (
            ownPhotoCount !== photosPerParticipant ||
            partnerPhotoCount !== photosPerParticipant
        ) {
            setFinalResultError(
                "Both participants must complete all photo slots first.",
            );
            return;
        }

        setIsComposingFinal(true);
        setFinalResultError("");

        try {
            const imageBlob = await composeFinalPhotoboothImage(
                sessionTemplate.template,
                sessionPhotoRecords,
                participantId,
                totalPhotoSlots,
                photoEdits,
                studioSettings ?? undefined,
            );

            if (imageBlob.size === 0) {
                throw new Error("Final image is empty.");
            }

            await uploadFinalPhotoboothResult(
                sessionId,
                participantId,
                imageBlob,
            );

            const result =
                await getFinalPhotoboothResult(sessionId);

            if (!result) {
                throw new Error(
                    "Final image uploaded, but result could not be retrieved.",
                );
            }

            setFinalResult(result);
        } catch (error) {
            console.error("Create final image error:", error);

            setFinalResultError(
                error instanceof Error
                    ? error.message
                    : "Unable to create final photobooth image.",
            );
        } finally {
            setIsComposingFinal(false);
        }
    }

    // ============================================
    // CAMERA CLEANUP
    // ============================================

    const stopCamera = useCallback(() => {
        void webRTCRef.current?.close();
        webRTCRef.current = null;

        streamRef.current?.getTracks().forEach((track) => track.stop());
        streamRef.current = null;

        if (videoRef.current) {
            videoRef.current.srcObject = null;
        }

        if (remoteVideoRef.current) {
            remoteVideoRef.current.srcObject = null;
        }

        setIsCameraOn(false);
        setCameraReady(false);
        setRemoteConnectionState("waiting");
        setWebRTCError("");
    }, []);

    useEffect(() => {
        return () => {
            streamRef.current?.getTracks().forEach((track) => track.stop());
            streamRef.current = null;
        };
    }, []);

    // ============================================
    // CAMERA INITIALIZATION
    // ============================================

    async function startCamera() {
        if (isStartingCamera || isCameraOn) return;

        setCameraError("");
        setWebRTCError("");
        setIsStartingCamera(true);
        setCameraReady(false);

        try {
            if (!navigator.mediaDevices?.getUserMedia) {
                throw new Error(
                    "Camera access is not supported. Use HTTPS or localhost.",
                );
            }

            const mediaStream = await navigator.mediaDevices.getUserMedia({
                video: {
                    facingMode: { ideal: "user" },
                    width: { ideal: 1280 },
                    height: { ideal: 720 },
                },
                audio: false,
            });

            streamRef.current = mediaStream;

            const video = videoRef.current;

            if (!video) {
                mediaStream.getTracks().forEach((track) => track.stop());
                streamRef.current = null;

                throw new Error("Camera preview element is unavailable.");
            }

            video.srcObject = mediaStream;
            await video.play();

            setIsCameraOn(true);
        } catch (error) {
            streamRef.current?.getTracks().forEach((track) => track.stop());
            streamRef.current = null;

            setCameraError(
                error instanceof Error
                    ? error.message
                    : "Unable to access your camera.",
            );
        } finally {
            setIsStartingCamera(false);
        }
    }

    // ============================================
    // WEBRTC - CONNECT PARTNER CAMERA
    // ============================================

    useEffect(() => {
        if (
            !sessionId ||
            !participantId ||
            !role ||
            !isCameraOn ||
            !streamRef.current
        ) {
            return;
        }

        const currentSessionId = sessionId;
        const currentParticipantId = participantId;
        const currentRole = role;
        const localStream = streamRef.current;

        let cancelled = false;
        let connection: LDRWebRTCConnection | null = null;

        setRemoteConnectionState("waiting");
        setWebRTCError("");

        async function connectToPartner() {
            if (
                cancelled ||
                webRTCConnectingRef.current ||
                webRTCRef.current
            ) {
                return;
            }

            webRTCConnectingRef.current = true;

            try {
                const partnerRole = currentRole === "A" ? "B" : "A";

                const { data: partner, error } = await supabase
                    .from("photobooth_participants")
                    .select("id")
                    .eq("session_id", currentSessionId)
                    .eq("participant_role", partnerRole)
                    .neq("id", currentParticipantId)
                    .maybeSingle();

                if (error) {
                    throw error;
                }

                if (!partner) {
                    setRemoteConnectionState("waiting");
                    return;
                }

                if (cancelled || !localStream.active) {
                    return;
                }

                setRemoteConnectionState("connecting");

                const newConnection = await createLDRWebRTCConnection({
                    sessionId: currentSessionId,
                    participantId: currentParticipantId,
                    partnerParticipantId: partner.id,
                    participantRole: currentRole,
                    localStream,

                    onRemoteStream: (remoteStream) => {
                        if (
                            cancelled ||
                            !remoteVideoRef.current
                        ) {
                            return;
                        }

                        if (
                            remoteVideoRef.current.srcObject !== remoteStream
                        ) {
                            remoteVideoRef.current.srcObject = remoteStream;
                        }

                        void remoteVideoRef.current.play().catch((error) => {
                            console.error(
                                "Remote camera playback error:",
                                error,
                            );
                        });
                    },

                    onConnectionStateChange: (connectionState) => {
                        if (cancelled) return;

                        setRemoteConnectionState(connectionState);
                    },
                });

                if (cancelled) {
                    await newConnection.close();
                    return;
                }

                connection = newConnection;
                webRTCRef.current = newConnection;
            } catch (error) {
                console.error("WebRTC connection error:", error);

                if (!cancelled) {
                    setRemoteConnectionState("disconnected");

                    setWebRTCError(
                        error instanceof Error
                            ? error.message
                            : "Unable to connect to your partner's camera.",
                    );
                }
            } finally {
                webRTCConnectingRef.current = false;
            }
        }

        void connectToPartner();

        const interval = window.setInterval(() => {
            void connectToPartner();
        }, 3000);

        return () => {
            cancelled = true;
            window.clearInterval(interval);

            const activeConnection = connection;

            if (activeConnection) {
                if (webRTCRef.current === activeConnection) {
                    webRTCRef.current = null;
                }

                void activeConnection.close();
            }

            if (remoteVideoRef.current) {
                remoteVideoRef.current.srcObject = null;
            }

            setRemoteConnectionState("waiting");
        };
    }, [sessionId, participantId, role, isCameraOn]);

    // ============================================
    // CAPTURE AND UPLOAD LOCAL PHOTO
    // ============================================

    async function capturePhoto() {
        const video = videoRef.current;

        if (
            !video ||
            !cameraReady ||
            activeSlot === null ||
            !sessionId ||
            !participantId ||
            video.videoWidth === 0 ||
            video.videoHeight === 0 ||
            finalResult
        ) {
            setCameraError("Camera is not ready. Please try again.");
            return;
        }

        const capturedSlot = activeSlot;

        const canvas = document.createElement("canvas");
        canvas.width = video.videoWidth;
        canvas.height = video.videoHeight;

        const context = canvas.getContext("2d");

        if (!context) {
            setCameraError("Unable to process your photo.");
            return;
        }

        context.translate(canvas.width, 0);
        context.scale(-1, 1);
        context.drawImage(video, 0, 0, canvas.width, canvas.height);

        const photoData = canvas.toDataURL("image/jpeg", 0.9);

        setUploadingSlot(capturedSlot);
        setUploadError("");
        setCameraError("");

        try {
            // 1. Simpan foto original terlebih dahulu.
            await uploadSessionPhoto(
                sessionId,
                participantId,
                capturedSlot + 1,
                photoData,
            );

            // 2. Jalankan background removal jika diaktifkan.
            if (studioSettings?.background_mode === "remove") {
                try {
                    const uploadedPhotos = await getSessionPhotos(sessionId);

                    const uploadedPhoto = uploadedPhotos.find(
                        (photo) =>
                            photo.participant_id === participantId &&
                            photo.photo_order === capturedSlot + 1,
                    );

                    if (!uploadedPhoto) {
                        throw new Error(
                            "Uploaded photo record could not be found.",
                        );
                    }

                    // Generate transparent PNG.
                    const transparentBlob = await removeBackground(
                        uploadedPhoto.signed_url,
                    );

                    // Upload hasil background removal.
                    const editedStoragePath = await uploadEditedSessionPhoto(
                        sessionId,
                        participantId,
                        uploadedPhoto.id,
                        transparentBlob,
                    );

                    // Simpan metadata hasil edit.
                    await saveSessionPhotoEdit(
                        uploadedPhoto.id,
                        {
                            background_mode: "remove",
                            backdrop_color: studioSettings.backdrop_color,
                            effect: studioSettings.effect,
                            edited_storage_path: editedStoragePath,
                        },
                    );

                    // Refresh hasil edit agar preview ikut diperbarui.
                    await loadSessionPhotoEdits();
                } catch (backgroundError) {
                    console.error(
                        "LDR background removal error:",
                        backgroundError,
                    );

                    setUploadError(
                        backgroundError instanceof Error
                            ? `Photo uploaded, but background removal failed: ${backgroundError.message}`
                            : "Photo uploaded, but background removal failed.",
                    );
                }
            }

            // 3. Refresh foto original.
            const updatedOwnPhotos = await loadSessionPhotos();

            const nextEmptySlot = updatedOwnPhotos
                ? updatedOwnPhotos.findIndex((photo) => photo === null)
                : -1;

            setActiveSlot(
                nextEmptySlot === -1 ? null : nextEmptySlot,
            );
        } catch (error) {
            console.error("Upload photo error:", error);

            setUploadError(
                error instanceof Error
                    ? error.message
                    : "Unable to upload your photo.",
            );
        } finally {
            setUploadingSlot(null);
        }
    }

    capturePhotoRef.current = capturePhoto;

    // ============================================
    // SYNCHRONIZED CAPTURE COUNTDOWN
    // ============================================

    function beginSynchronizedCountdown(
        command: LDRStudioCaptureCommand,
    ) {
        if (
            captureLockRef.current ||
            activeCaptureIdRef.current === command.captureId
        ) {
            return;
        }

        captureLockRef.current = true;
        activeCaptureIdRef.current = command.captureId;

        setIsCaptureBusy(true);
        setCaptureError("");
        setCameraError("");

        const updateCountdown = () => {
            const remainingMs = command.captureAt - Date.now();

            if (remainingMs <= 0) {
                if (captureIntervalRef.current !== null) {
                    window.clearInterval(captureIntervalRef.current);
                    captureIntervalRef.current = null;
                }

                setCountdownValue(null);

                void capturePhotoRef.current().finally(() => {
                    captureLockRef.current = false;
                    activeCaptureIdRef.current = null;
                    setIsCaptureBusy(false);
                });

                return;
            }

            setCountdownValue(
                Math.max(1, Math.ceil(remainingMs / 1000)),
            );
        };

        updateCountdown();

        captureIntervalRef.current = window.setInterval(
            updateCountdown,
            50,
        );
    }

    // ============================================
    // START SYNCHRONIZED CAPTURE
    // ============================================

    async function handleStartSynchronizedCapture() {
        if (!sessionId) {
            setCaptureError("Session ID tidak tersedia.");
            return;
        }

        if (!participantId) {
            setCaptureError("Participant ID tidak tersedia.");
            return;
        }

        if (!studioSettings) {
            setCaptureError("Studio settings belum berhasil dimuat.");
            return;
        }

        if (!studioCaptureConnectionRef.current) {
            setCaptureError(
                "Capture synchronization belum terhubung. Tunggu beberapa saat lalu coba lagi.",
            );
            return;
        }

        if (!isCameraOn) {
            setCaptureError("Kamera belum dinyalakan.");
            return;
        }

        if (!cameraReady) {
            setCaptureError(
                "Kamera sedang mempersiapkan video. Tunggu sampai kamera siap.",
            );
            return;
        }

        if (activeSlot === null) {
            setCaptureError("Semua slot foto sudah terisi.");
            return;
        }

        if (uploadingSlot !== null) {
            setCaptureError("Foto sebelumnya masih sedang diunggah.");
            return;
        }

        if (isCaptureBusy || captureLockRef.current) {
            setCaptureError("Proses capture sedang berlangsung.");
            return;
        }

        if (finalResult) {
            setCaptureError("Hasil akhir sudah dibuat.");
            return;
        }

        const countdownSeconds = studioSettings.countdown_seconds;

        const command: LDRStudioCaptureCommand = {
            captureId: crypto.randomUUID(),
            fromParticipantId: participantId,
            captureAt: Date.now() + countdownSeconds * 1000,
            countdownSeconds,
        };

        captureLockRef.current = true;
        activeCaptureIdRef.current = command.captureId;

        setIsCaptureBusy(true);
        setCaptureError("");

        try {
            await studioCaptureConnectionRef.current.sendCaptureCommand(
                command,
            );

            captureLockRef.current = false;
            activeCaptureIdRef.current = null;

            beginSynchronizedCountdown(command);
        } catch (error) {
            console.error("Start synchronized capture error:", error);

            captureLockRef.current = false;
            activeCaptureIdRef.current = null;

            setIsCaptureBusy(false);
            setCountdownValue(null);

            setCaptureError(
                error instanceof Error
                    ? error.message
                    : "Unable to start synchronized capture.",
            );
        }
    }

    // ============================================
    // SUBSCRIBE TO SYNCHRONIZED CAPTURE COMMANDS
    // ============================================

    useEffect(() => {
        if (!sessionId || !participantId || !role) return;

        let cancelled = false;
        let initializationTimer: number | null = null;

        async function initializeCaptureChannel() {
            try {
                console.log("[LDR Capture] Initializing channel...");

                const connection = await createLDRStudioCaptureChannel(
                    sessionId!,
                    participantId!,
                    (command) => {
                        if (cancelled) return;

                        console.log(
                            "[LDR Capture] Received capture command:",
                            command,
                        );

                        beginSynchronizedCountdown(command);
                    },
                );

                if (cancelled) {
                    console.log(
                        "[LDR Capture] Initialization cancelled. Closing connection.",
                    );

                    await connection.close();
                    return;
                }

                studioCaptureConnectionRef.current = connection;

                console.log(
                    "[LDR Capture] Connection stored successfully.",
                );

                setCaptureError("");
            } catch (error) {
                console.error(
                    "[LDR Capture] Initialization error:",
                    error,
                );

                if (!cancelled) {
                    setCaptureError(
                        error instanceof Error
                            ? error.message
                            : "Unable to connect capture synchronization.",
                    );
                }
            }
        }

        initializationTimer = window.setTimeout(() => {
            if (!cancelled) {
                void initializeCaptureChannel();
            }
        }, 100);

        return () => {
            console.log(
                "[LDR Capture] useEffect cleanup triggered.",
            );

            cancelled = true;

            if (initializationTimer !== null) {
                window.clearTimeout(initializationTimer);
                initializationTimer = null;
            }

            const connection = studioCaptureConnectionRef.current;
            studioCaptureConnectionRef.current = null;

            if (connection) {
                console.log(
                    "[LDR Capture] Closing active connection.",
                );

                void connection.close();
            }

            if (captureIntervalRef.current !== null) {
                window.clearInterval(captureIntervalRef.current);
                captureIntervalRef.current = null;
            }

            captureLockRef.current = false;
            activeCaptureIdRef.current = null;
        };
    }, [sessionId, participantId, role]);

    // ============================================
    // RETAKE PHOTO
    // ============================================

    async function retakePhoto(index: number) {
        if (
            !sessionId ||
            !participantId ||
            uploadingSlot !== null ||
            isCaptureBusy ||
            finalResult
        ) {
            return;
        }

        setUploadError("");

        try {
            const existingPhoto = await getSessionPhotos(sessionId);

            const target = existingPhoto.find(
                (photo) =>
                    photo.participant_id === participantId &&
                    photo.photo_order === index + 1,
            );

            if (target) {
                const { error } = await supabaseDeletePhoto(
                    participantId,
                    index + 1,
                );

                if (error) throw error;
            }

            await loadSessionPhotos();
            setActiveSlot(index);

            if (role === "A") {
                setInvitationUrl("");
                setInvitationCopied(false);
            }
        } catch (error) {
            setUploadError(
                error instanceof Error
                    ? error.message
                    : "Unable to retake this photo.",
            );
        }
    }

    // ============================================
    // INVITATION
    // ============================================

    async function handleCreateInvitation() {
        if (
            !sessionId ||
            role !== "A" ||
            isCreatingInvitation ||
            invitationUrl
        ) {
            return;
        }

        setIsCreatingInvitation(true);
        setInvitationError("");

        try {
            const invitation = await createInvitation(sessionId);
            setInvitationUrl(invitation.invitation_url);
        } catch (error) {
            setInvitationError(
                error instanceof Error
                    ? error.message
                    : "Unable to create invitation.",
            );
        } finally {
            setIsCreatingInvitation(false);
        }
    }

    async function handleCopyInvitation() {
        if (!invitationUrl) return;

        try {
            await navigator.clipboard.writeText(invitationUrl);
            setInvitationCopied(true);
            window.setTimeout(() => setInvitationCopied(false), 2000);
        } catch {
            setInvitationError("Unable to copy invitation link.");
        }
    }

    // ============================================
    // DOWNLOAD FINAL IMAGE
    // ============================================

    async function handleDownloadFinal() {
        if (!finalResult?.signed_url) return;

        try {
            const response = await fetch(finalResult.signed_url);

            if (!response.ok) {
                throw new Error("Unable to download final image.");
            }

            const blob = await response.blob();
            const objectUrl = URL.createObjectURL(blob);

            const link = document.createElement("a");
            link.href = objectUrl;
            link.download = "twoframe-final.jpg";

            document.body.appendChild(link);
            link.click();
            link.remove();

            URL.revokeObjectURL(objectUrl);
        } catch (error) {
            setFinalResultError(
                error instanceof Error
                    ? error.message
                    : "Unable to download final image.",
            );
        }
    }

    // ============================================
    // COMPLETE PARTICIPATION
    // ============================================

    async function handleCompleteParticipation() {
        if (
            !sessionId ||
            !participantId ||
            !finalResult ||
            isCompletingParticipation ||
            hasCompletedParticipation
        ) {
            return;
        }

        setIsCompletingParticipation(true);
        setCompletionError("");

        try {
            const { data, error } = await supabase.rpc(
                "complete_photobooth_participation",
                {
                    p_session_id: sessionId,
                },
            );

            if (error) {
                throw error;
            }

            const result = data as {
                success: boolean;
                session_completed: boolean;
                completed_participants?: number;
                completed_at?: string;
            };

            if (!result?.success) {
                throw new Error("Unable to complete participation.");
            }

            setHasCompletedParticipation(true);
            setIsSessionCompleted(result.session_completed);
        } catch (error) {
            console.error(
                "[LDR Completion] Failed:",
                error,
            );

            setCompletionError(
                error instanceof Error
                    ? error.message
                    : "Unable to finish this session.",
            );
        } finally {
            setIsCompletingParticipation(false);
        }
    }

    
    // ============================================
    // INVALID SESSION
    // ============================================

    if (!sessionId || !participantId || !role) {
        return (
            <main className="flex min-h-screen items-center justify-center bg-ivory px-6 text-charcoal">
                <div className="w-full max-w-xl border border-parchment bg-cream p-8 text-center md:p-12">
                    <p className="mb-4 font-mono text-[10px] uppercase tracking-[0.25em] text-tomato">
                        JAÉBOOTH / STUDIO
                    </p>

                    <h1 className="font-display text-3xl uppercase md:text-4xl">
                        Session unavailable.
                    </h1>

                    <p className="mt-3 text-sm text-charcoal-muted">
                        We couldn't find the information needed to open this studio.
                    </p>

                    <button
                        onClick={() => navigate("/")}
                        className="mt-7 bg-tomato px-6 py-3 text-xs font-bold uppercase tracking-wider text-white transition hover:bg-burgundy-deep"
                    >
                        Back to home
                    </button>
                </div>
            </main>
        );
    }

    // ============================================
    // STUDIO UI
    // ============================================

    const remoteCameraConnected =
        remoteConnectionState === "connected";

    const connectionLabel =
        remoteConnectionState === "connected"
            ? "Connected"
            : remoteConnectionState === "connecting"
              ? "Connecting..."
              : remoteConnectionState === "disconnected"
                ? "Disconnected"
                : remoteConnectionState === "failed"
                  ? "Connection failed"
                  : "Waiting for partner";

    return (
        <main className="min-h-screen bg-ivory text-charcoal">
            {/* HEADER */}

            <header className="border-b border-parchment bg-cream px-5 py-4 md:px-10">
                <div className="mx-auto flex max-w-7xl items-center justify-between gap-4">
                    <button
                        onClick={() => {
                            stopCamera();
                            navigate("/");
                        }}
                        className="text-xs font-medium text-charcoal-muted transition hover:text-tomato"
                    >
                        ← Back home
                    </button>

                    <div className="text-center">
                        <h1 className="font-display text-xl tracking-tight">
                            JAÉBOOTH<span className="text-tomato">®</span>
                        </h1>
                        <p className="mt-1 font-mono text-[8px] uppercase tracking-[0.25em] text-stone">
                            Two places, one frame
                        </p>
                    </div>

                    <span className="font-mono text-[9px] uppercase tracking-wider text-stone">
                        LDR / {role}
                    </span>
                </div>
            </header>

            <div className="mx-auto max-w-7xl px-5 py-8 md:px-10 md:py-12">
                {/* INTRO */}

                <section className="mb-10 flex flex-col justify-between gap-6 border-b border-parchment pb-8 md:flex-row md:items-end">
                    <div>
                        <div className="mb-3 flex items-center gap-2">
                            <span className="h-2 w-2 rounded-full bg-tomato" />
                            <p className="font-mono text-[9px] uppercase tracking-[0.2em] text-tomato">
                                Long distance photo experience
                            </p>
                        </div>

                        <h2 className="font-display text-4xl uppercase leading-none tracking-tight sm:text-5xl md:text-6xl">
                            Different places.
                            <span className="block text-tomato">
                                Same frame.
                            </span>
                        </h2>

                        <p className="mt-4 max-w-xl text-sm leading-6 text-charcoal-muted">
                            Welcome, {displayName}. Bring your cameras together
                            and capture {photosPerParticipant} moments for your side.
                        </p>
                    </div>

                    <div className="flex items-center gap-3 border border-parchment bg-cream px-4 py-3">
                        <span className="font-display text-2xl text-tomato">
                            {role}
                        </span>
                        <div>
                            <p className="font-mono text-[9px] uppercase tracking-wider text-stone">
                                Your position
                            </p>
                            <p className="text-xs font-medium text-charcoal">
                                Person {role} · {role === "A" ? "Left side" : "Right side"}
                            </p>
                        </div>
                    </div>
                </section>

                {/* CAMERA ROOM */}

                <section>
                    <div className="mb-5 flex flex-wrap items-end justify-between gap-4">
                        <div>
                            <p className="font-mono text-[9px] uppercase tracking-[0.18em] text-tomato">
                                01 / Live capture
                            </p>
                            <h2 className="mt-1 font-serif text-3xl">
                                The camera room.
                            </h2>
                            <p className="mt-1 text-xs text-charcoal-muted">
                                Two cameras. One shared moment.
                            </p>
                        </div>

                        <span className="border border-parchment bg-cream px-3 py-2 font-mono text-[9px] uppercase tracking-wider">
                            PERSON {role}
                        </span>
                    </div>

                    {/* DUAL CAMERA PREVIEW */}

                    <div className="border border-charcoal bg-charcoal p-2 shadow-[5px_5px_0px_0px_rgba(41,37,31,0.10)] sm:p-3">
                        <div className="relative grid aspect-[16/9] grid-cols-2 overflow-hidden bg-charcoal md:aspect-[2/1]">
                            {/* PERSON A */}

                            <div className="relative min-w-0 border-r border-white/15">
                                <video
                                    ref={role === "A" ? videoRef : remoteVideoRef}
                                    autoPlay
                                    muted
                                    playsInline
                                    onCanPlay={
                                        role === "A"
                                            ? () => setCameraReady(true)
                                            : undefined
                                    }
                                    className={`h-full w-full object-cover ${
                                        role === "A" ? "scale-x-[-1]" : ""
                                    } ${
                                        (role === "A"
                                            ? isCameraOn
                                            : remoteCameraConnected)
                                            ? "block"
                                            : "hidden"
                                    }`}
                                />

                                {!(role === "A"
                                    ? isCameraOn
                                    : remoteCameraConnected) && (
                                    <div className="absolute inset-0 flex items-center justify-center px-2 text-center text-xs text-ivory/50">
                                        {role === "A"
                                            ? "Person A camera"
                                            : "Waiting for Person A"}
                                    </div>
                                )}

                                <div className="absolute bottom-3 left-3 bg-charcoal/80 px-3 py-2 font-mono text-[9px] uppercase tracking-widest text-ivory">
                                    Person A
                                </div>

                                <div className="absolute left-3 top-3 flex items-center gap-2 bg-charcoal/75 px-3 py-2">
                                    <span
                                        className={`h-1.5 w-1.5 rounded-full ${
                                            role === "A" && isCameraOn
                                                ? "bg-film-green"
                                                : role === "B" && remoteCameraConnected
                                                  ? "bg-film-green"
                                                  : "bg-stone"
                                        }`}
                                    />
                                    <span className="font-mono text-[8px] uppercase tracking-widest text-ivory">
                                        {role === "A"
                                            ? isCameraOn
                                                ? "Live"
                                                : "Offline"
                                            : remoteCameraConnected
                                              ? "Live"
                                              : "Offline"}
                                    </span>
                                </div>
                            </div>

                            {/* PERSON B */}

                            <div className="relative min-w-0">
                                <video
                                    ref={role === "B" ? videoRef : remoteVideoRef}
                                    autoPlay
                                    muted
                                    playsInline
                                    onCanPlay={
                                        role === "B"
                                            ? () => setCameraReady(true)
                                            : undefined
                                    }
                                    className={`h-full w-full object-cover ${
                                        role === "B" ? "scale-x-[-1]" : ""
                                    } ${
                                        (role === "B"
                                            ? isCameraOn
                                            : remoteCameraConnected)
                                            ? "block"
                                            : "hidden"
                                    }`}
                                />

                                {!(role === "B"
                                    ? isCameraOn
                                    : remoteCameraConnected) && (
                                    <div className="absolute inset-0 flex items-center justify-center px-2 text-center text-xs text-ivory/50">
                                        {role === "B"
                                            ? "Person B camera"
                                            : "Waiting for Person B"}
                                    </div>
                                )}

                                <div className="absolute bottom-3 left-3 bg-charcoal/80 px-3 py-2 font-mono text-[9px] uppercase tracking-widest text-ivory">
                                    Person B
                                </div>

                                <div className="absolute left-3 top-3 flex items-center gap-2 bg-charcoal/75 px-3 py-2">
                                    <span
                                        className={`h-1.5 w-1.5 rounded-full ${
                                            role === "B" && isCameraOn
                                                ? "bg-film-green"
                                                : role === "A" && remoteCameraConnected
                                                  ? "bg-film-green"
                                                  : "bg-stone"
                                        }`}
                                    />
                                    <span className="font-mono text-[8px] uppercase tracking-widest text-ivory">
                                        {role === "B"
                                            ? isCameraOn
                                                ? "Live"
                                                : "Offline"
                                            : remoteCameraConnected
                                              ? "Live"
                                              : "Offline"}
                                    </span>
                                </div>
                            </div>

                            {/* SYNCHRONIZED COUNTDOWN */}

                            {countdownValue !== null && (
                                <div className="absolute inset-0 z-20 flex flex-col items-center justify-center bg-charcoal/75">
                                    <p className="mb-3 font-mono text-[10px] uppercase tracking-[0.3em] text-ivory/80">
                                        Get ready
                                    </p>

                                    <span
                                        key={countdownValue}
                                        className="font-display text-8xl leading-none text-analog-yellow md:text-9xl"
                                    >
                                        {countdownValue}
                                    </span>

                                    <p className="mt-4 font-mono text-[9px] uppercase tracking-[0.25em] text-ivory/70">
                                        JAÉBOOTH · SYNCHRONIZED CAPTURE
                                    </p>
                                </div>
                            )}

                            {/* UPLOAD STATUS */}

                            {countdownValue === null && uploadingSlot !== null && (
                                <div className="absolute inset-0 z-20 flex items-center justify-center bg-charcoal/75">
                                    <p className="font-mono text-xs uppercase tracking-widest text-ivory">
                                        Developing your photo...
                                    </p>
                                </div>
                            )}
                        </div>

                        <div className="flex items-center justify-between px-1 pt-3">
                            <span className="font-display text-sm tracking-wide text-ivory">
                                JAÉBOOTH
                            </span>
                            <span className="font-mono text-[8px] uppercase tracking-wider text-ivory/50">
                                TWO CAMERAS / ONE MEMORY
                            </span>
                        </div>
                    </div>

                    {/* CONNECTION STATUS */}

                    <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-b border-parchment pb-4">
                        <div className="flex items-center gap-2">
                            <span
                                className={`h-2 w-2 rounded-full ${
                                    remoteCameraConnected
                                        ? "bg-film-green"
                                        : "bg-stone"
                                }`}
                            />
                            <span className="text-xs text-charcoal-muted">
                                Partner camera: {connectionLabel}
                            </span>
                        </div>

                        {remoteCameraConnected && (
                            <span className="font-mono text-[9px] uppercase tracking-wider text-film-green">
                                Partner connected
                            </span>
                        )}
                    </div>

                    {/* ERRORS */}

                    {webRTCError && (
                        <p className="mt-3 border border-tomato/25 bg-tomato/10 p-3 text-sm text-burgundy">
                            {webRTCError}
                        </p>
                    )}

                    {captureError && (
                        <p className="mt-3 border border-tomato/25 bg-tomato/10 p-4 text-sm text-burgundy">
                            {captureError}
                        </p>
                    )}

                    {cameraError && (
                        <p className="mt-3 border border-tomato/25 bg-tomato/10 p-4 text-sm text-burgundy">
                            {cameraError}
                        </p>
                    )}

                    {uploadError && (
                        <p className="mt-3 border border-tomato/25 bg-tomato/10 p-4 text-sm text-burgundy">
                            {uploadError}
                        </p>
                    )}

                    {/* CAMERA CONTROLS */}

                    <div className="mt-5 flex flex-wrap gap-3">
                        {!isCameraOn ? (
                            <button
                                onClick={startCamera}
                                disabled={
                                    isStartingCamera ||
                                    Boolean(finalResult) ||
                                    isCaptureBusy
                                }
                                className="bg-tomato px-7 py-3.5 text-xs font-bold uppercase tracking-wider text-white transition hover:bg-burgundy-deep disabled:cursor-not-allowed disabled:opacity-40"
                            >
                                {isStartingCamera
                                    ? "Starting camera..."
                                    : "Turn on camera"}
                            </button>
                        ) : (
                            <>
                                <button
                                    onClick={handleStartSynchronizedCapture}
                                    disabled={
                                        activeSlot === null ||
                                        !cameraReady ||
                                        uploadingSlot !== null ||
                                        isCaptureBusy ||
                                        !studioSettings ||
                                        isLoadingStudioSettings ||
                                        Boolean(finalResult)
                                    }
                                    className="bg-tomato px-7 py-3.5 text-xs font-bold uppercase tracking-wider text-white transition hover:bg-burgundy-deep disabled:cursor-not-allowed disabled:opacity-40"
                                >
                                    {uploadingSlot !== null
                                        ? "Uploading photo..."
                                        : countdownValue !== null
                                          ? `Capturing in ${countdownValue}...`
                                          : activeSlot === null
                                            ? "Photos completed"
                                            : isCaptureBusy
                                              ? "Preparing capture..."
                                              : `Capture photo ${activeSlot + 1}`}
                                </button>

                                <button
                                    onClick={stopCamera}
                                    disabled={isCaptureBusy}
                                    className="border border-charcoal/20 bg-cream px-7 py-3.5 text-xs font-bold uppercase tracking-wider text-charcoal transition hover:border-tomato hover:text-tomato disabled:opacity-40"
                                >
                                    Turn off camera
                                </button>
                            </>
                        )}
                    </div>
                </section>

                {/* SETTINGS + TEMPLATE PREVIEW */}

                <div className="mt-14 grid items-start gap-10 md:grid-cols-2">
                    {/* STUDIO SETTINGS */}

                    <section className="min-w-0">
                        <div className="mb-6 border-b border-parchment pb-4">
                            <p className="font-mono text-[9px] uppercase tracking-[0.18em] text-tomato">
                                02 / Shared configuration
                            </p>

                            <div className="mt-2 flex flex-wrap items-center justify-between gap-3">
                                <h2 className="font-serif text-3xl">
                                    Studio settings.
                                </h2>

                                <span className="border border-parchment bg-cream px-3 py-2 font-mono text-[8px] uppercase tracking-wider text-charcoal-muted">
                                    {role === "A"
                                        ? "Host · Editable"
                                        : "Guest · View only"}
                                </span>
                            </div>
                        </div>

                        {isLoadingStudioSettings ? (
                            <p className="py-4 text-sm text-charcoal-muted">
                                Loading shared studio settings...
                            </p>
                        ) : studioSettings ? (
                            <div className="space-y-5">
                                {/* BACKGROUND MODE */}

                                <div>
                                    <label className="mb-2 block font-mono text-[9px] uppercase tracking-widest text-charcoal-muted">
                                        Background
                                    </label>

                                    <select
                                        value={studioSettings.background_mode}
                                        disabled={
                                            role !== "A" ||
                                            isSavingStudioSettings
                                        }
                                        onChange={(event) => {
                                            void handleUpdateStudioSettings({
                                                ...studioSettings,
                                                background_mode:
                                                    event.target.value as LDRStudioSettings["background_mode"],
                                            });
                                        }}
                                        className="w-full border border-parchment bg-cream px-4 py-3 text-sm outline-none transition focus:border-tomato disabled:opacity-60"
                                    >
                                        <option value="original">
                                            Original Background
                                        </option>
                                        <option value="remove">
                                            Remove Background
                                        </option>
                                    </select>
                                </div>

                                {/* BACKDROP COLOR */}

                                <div>
                                    <label className="mb-2 block font-mono text-[9px] uppercase tracking-widest text-charcoal-muted">
                                        Backdrop color
                                    </label>

                                    <div className="flex items-center gap-3">
                                        <div
                                            className="h-12 w-12 shrink-0 border border-parchment"
                                            style={{
                                                backgroundColor: studioSettings.backdrop_color,
                                            }}
                                        />

                                        <select
                                            value={studioSettings.backdrop_color}
                                            disabled={
                                                role !== "A" ||
                                                isSavingStudioSettings ||
                                                studioSettings.background_mode !== "remove"
                                            }
                                            onChange={(event) => {
                                                void handleUpdateStudioSettings({
                                                    ...studioSettings,
                                                    backdrop_color: event.target.value,
                                                });
                                            }}
                                            className="w-full border border-parchment bg-cream px-4 py-3 text-sm outline-none transition focus:border-tomato disabled:opacity-60"
                                        >
                                            {LDR_BACKDROP_OPTIONS.map((option) => (
                                                <option key={option.id} value={option.color}>
                                                    {option.name}
                                                </option>
                                            ))}
                                        </select>
                                    </div>

                                    {studioSettings.background_mode !== "remove" && (
                                        <p className="mt-2 text-xs text-stone">
                                            Enable Remove Background to use the backdrop color.
                                        </p>
                                    )}
                                </div>

                                {/* PHOTO EFFECT */}

                                <div>
                                    <label className="mb-2 block font-mono text-[9px] uppercase tracking-widest text-charcoal-muted">
                                        Photo effect
                                    </label>

                                    <select
                                        value={studioSettings.effect}
                                        disabled={
                                            role !== "A" ||
                                            isSavingStudioSettings
                                        }
                                        onChange={(event) => {
                                            void handleUpdateStudioSettings({
                                                ...studioSettings,
                                                effect:
                                                    event.target.value as LDRStudioSettings["effect"],
                                            });
                                        }}
                                        className="w-full border border-parchment bg-cream px-4 py-3 text-sm outline-none transition focus:border-tomato disabled:opacity-60"
                                    >
                                        <option value="original">Original</option>
                                        <option value="vintage">Vintage</option>
                                        <option value="monochrome">Monochrome</option>
                                        <option value="warm">Warm</option>
                                        <option value="cool">Cool</option>
                                        <option value="soft-glow">Soft Glow</option>
                                        <option value="bright">Bright</option>
                                        <option value="contrast">Contrast</option>
                                    </select>
                                </div>

                                {/* COUNTDOWN */}

                                <div>
                                    <label className="mb-2 block font-mono text-[9px] uppercase tracking-widest text-charcoal-muted">
                                        Capture countdown
                                    </label>

                                    <select
                                        value={studioSettings.countdown_seconds}
                                        disabled={
                                            role !== "A" ||
                                            isSavingStudioSettings
                                        }
                                        onChange={(event) => {
                                            void handleUpdateStudioSettings({
                                                ...studioSettings,
                                                countdown_seconds:
                                                    Number(event.target.value) as LDRStudioSettings["countdown_seconds"],
                                            });
                                        }}
                                        className="w-full border border-parchment bg-cream px-4 py-3 text-sm outline-none transition focus:border-tomato disabled:opacity-60"
                                    >
                                        <option value={3}>3 Seconds</option>
                                        <option value={5}>5 Seconds</option>
                                        <option value={10}>10 Seconds</option>
                                    </select>
                                </div>

                                {isSavingStudioSettings && (
                                    <p className="font-mono text-[9px] uppercase tracking-wider text-stone">
                                        Saving shared settings...
                                    </p>
                                )}
                            </div>
                        ) : (
                            <p className="text-sm text-charcoal-muted">
                                Studio settings are unavailable.
                            </p>
                        )}

                        {studioSettingsError && (
                            <p className="mt-4 border border-tomato/25 bg-tomato/10 p-3 text-sm text-burgundy">
                                {studioSettingsError}
                            </p>
                        )}

                        {role === "B" && studioSettings && (
                            <p className="mt-4 border-l-2 border-analog-yellow pl-3 text-xs leading-5 text-charcoal-muted">
                                These settings are controlled by Person A and shared with both participants.
                            </p>
                        )}
                    </section>

                    {/* TEMPLATE PREVIEW */}

                    <section className="min-w-0">
                        <div className="mb-6 flex items-end justify-between gap-3 border-b border-parchment pb-4">
                            <div>
                                <p className="font-mono text-[9px] uppercase tracking-[0.18em] text-tomato">
                                    03 / Live composition
                                </p>
                                <h2 className="mt-2 font-serif text-3xl">
                                    Your shared print.
                                </h2>
                            </div>

                            <button
                                onClick={handleRefreshPhotos}
                                disabled={
                                    isRefreshingPhotos ||
                                    isLoadingPhotos
                                }
                                className="border border-charcoal/20 px-4 py-2 font-mono text-[9px] uppercase tracking-wider transition hover:border-tomato hover:text-tomato disabled:opacity-40"
                            >
                                {isRefreshingPhotos
                                    ? "Refreshing..."
                                    : "Refresh"}
                            </button>
                        </div>

                        {/* TEMPLATE IMAGE */}

                        <div className="flex min-h-[220px] items-center justify-center border border-parchment bg-charcoal p-3">
                            {isGeneratingPreview ? (
                                <p className="py-12 font-mono text-[10px] uppercase tracking-wider text-ivory/60">
                                    Updating template preview...
                                </p>
                            ) : previewUrl ? (
                                <div className="w-full bg-cream p-3">
                                    <img
                                        src={previewUrl}
                                        alt="JAÉBOOTH shared template preview"
                                        className="h-auto w-full object-contain"
                                    />
                                </div>
                            ) : (
                                <div className="py-12 text-center">
                                    <p className="font-display text-3xl text-ivory/40">
                                        JAÉBOOTH
                                    </p>
                                    <p className="mt-2 text-xs text-ivory/50">
                                        {sessionTemplate
                                            ? "Your template preview will appear here."
                                            : "Loading session template..."}
                                    </p>
                                </div>
                            )}
                        </div>

                        {/* SHARED PROGRESS */}

                        <div className="mt-5 border-b border-parchment pb-5">
                            <div className="flex items-center justify-between gap-3">
                                <p className="font-mono text-[9px] uppercase tracking-widest text-charcoal-muted">
                                    Shared progress
                                </p>
                                <p className="font-mono text-xs tabular-nums text-charcoal-muted">
                                    {completedPhotos + partnerCompletedPhotos}/{totalPhotoSlots}
                                </p>
                            </div>

                            <div className="mt-3 h-2 w-full overflow-hidden bg-parchment">
                                <div
                                    className="h-full bg-tomato transition-all duration-500"
                                    style={{
                                        width: `${
                                            ((completedPhotos + partnerCompletedPhotos) /
                                                totalPhotoSlots) *
                                            100
                                        }%`,
                                    }}
                                />
                            </div>

                            <p className="mt-3 font-serif text-xl">
                                {completedPhotos + partnerCompletedPhotos}/{totalPhotoSlots} photos captured.
                            </p>

                            {isLoadingPhotos && (
                                <p className="mt-2 text-xs text-stone">
                                    Loading session photos...
                                </p>
                            )}
                        </div>

                        {/* RETAKE */}

                        <div className="mt-5">
                            <p className="mb-3 font-mono text-[9px] uppercase tracking-widest text-charcoal-muted">
                                Your photos
                            </p>

                            <div className="flex flex-wrap gap-2">
                                {photos.map((photo, index) =>
                                    photo ? (
                                        <button
                                            key={`retake-${index}`}
                                            onClick={() => retakePhoto(index)}
                                            disabled={
                                                uploadingSlot !== null ||
                                                isCaptureBusy ||
                                                Boolean(finalResult)
                                            }
                                            className="border border-parchment bg-cream px-3 py-2 text-xs transition hover:border-tomato hover:text-tomato disabled:opacity-30"
                                        >
                                            Retake {index + 1}
                                        </button>
                                    ) : (
                                        <span
                                            key={`empty-${index}`}
                                            className="border border-dashed border-parchment px-3 py-2 text-xs text-stone"
                                        >
                                            Photo {index + 1} pending
                                        </span>
                                    ),
                                )}
                            </div>
                        </div>

                        {/* INVITATION */}

                        {role === "A" && (
                            <div className="mt-8 border-t border-parchment pt-6">
                                <p className="mb-3 font-mono text-[9px] uppercase tracking-widest text-tomato">
                                    Invite your partner
                                </p>

                                {!invitationUrl ? (
                                    <button
                                        onClick={handleCreateInvitation}
                                        disabled={isCreatingInvitation}
                                        className="w-full bg-charcoal px-5 py-3.5 text-xs font-bold uppercase tracking-wider text-ivory transition hover:bg-tomato disabled:opacity-40"
                                    >
                                        {isCreatingInvitation
                                            ? "Creating invitation..."
                                            : "Create invitation link"}
                                    </button>
                                ) : (
                                    <>
                                        <p className="mb-3 text-sm text-charcoal-muted">
                                            Your partner can now join your frame.
                                        </p>

                                        <p className="break-all border border-parchment bg-cream p-3 text-xs">
                                            {invitationUrl}
                                        </p>

                                        <button
                                            onClick={handleCopyInvitation}
                                            className="mt-3 w-full bg-tomato px-5 py-3.5 text-xs font-bold uppercase tracking-wider text-white transition hover:bg-burgundy-deep"
                                        >
                                            {invitationCopied
                                                ? "Link copied!"
                                                : "Copy invitation link"}
                                        </button>
                                    </>
                                )}

                                {invitationError && (
                                    <p className="mt-4 text-sm text-burgundy">
                                        {invitationError}
                                    </p>
                                )}
                            </div>
                        )}
                    </section>
                </div>

                
                {/* FINAL PHOTOBOOTH */}

                <section className="mt-16 border-t border-parchment pt-10">
                    <div className="mx-auto max-w-2xl">
                        <div className="mb-7 text-center">
                            <p className="font-mono text-[9px] uppercase tracking-[0.2em] text-tomato">
                                04 / The finished memory
                            </p>

                            <h2 className="mt-2 font-display text-4xl uppercase md:text-5xl">
                                One frame.
                                <span className="text-tomato"> Forever.</span>
                            </h2>

                            <p className="mx-auto mt-3 max-w-lg text-sm leading-6 text-charcoal-muted">
                                Your moments, brought together into one keepsake.
                            </p>
                        </div>

                        {isComposingFinal && (
                            <p className="mb-6 text-center text-sm text-charcoal-muted">
                                All {totalPhotoSlots} photos are ready. Creating your final photobooth...
                            </p>
                        )}

                        {!finalResult && !isComposingFinal && (
                            <p className="mb-6 text-center text-sm text-charcoal-muted">
                                {allSessionPhotosCompleted
                                    ? role === "A"
                                        ? "All photos are ready. Review your edits, then finish your final photo."
                                        : "All photos are ready. Waiting for Person A to create the final photo."
                                    : `Your final photo will appear here when both participants have completed their ${photosPerParticipant} photo slots.`}
                            </p>
                        )}

                        {!finalResult && role === "A" && (
                            <button
                                onClick={handleCreateFinalImage}
                                disabled={
                                    !allSessionPhotosCompleted ||
                                    isLoadingPhotos ||
                                    isLoadingPhotoEdits ||
                                    !sessionTemplate ||
                                    isComposingFinal
                                }
                                className="w-full bg-tomato px-6 py-4 text-xs font-bold uppercase tracking-wider text-white transition hover:bg-burgundy-deep disabled:cursor-not-allowed disabled:opacity-40"
                            >
                                {isComposingFinal
                                    ? "Creating final photo..."
                                    : "Finish & create final photo"}
                            </button>
                        )}

                        {finalResult && (
                            <div className="border border-parchment bg-cream p-3 shadow-[5px_5px_0px_0px_rgba(41,37,31,0.08)] sm:p-5">
                                <div className="mb-3 flex items-center justify-between">
                                    <span className="font-mono text-[8px] uppercase tracking-widest text-stone">
                                        JAÉBOOTH / FINAL PRINT
                                    </span>

                                    <span className="font-mono text-[8px] text-tomato">
                                        KEEP THIS MOMENT
                                    </span>
                                </div>

                                <img
                                    src={finalResult.signed_url}
                                    alt="JAÉBOOTH final photobooth"
                                    className="h-auto w-full"
                                />

                                <p className="mb-4 mt-4 text-center text-xs text-charcoal-muted">
                                    Your shared JAÉBOOTH photo is ready.
                                </p>

                                <button
                                    onClick={handleDownloadFinal}
                                    className="w-full bg-charcoal px-6 py-4 text-xs font-bold uppercase tracking-wider text-ivory transition hover:bg-tomato"
                                >
                                    Download final photo
                                </button>

                                <div className="mt-4 border-t border-parchment pt-4">
                                    {isSessionCompleted ? (
                                        <div className="bg-green-50 p-4 text-center">
                                            <p className="text-xs font-bold uppercase tracking-wider text-green-800">
                                                Session completed
                                            </p>

                                            <p className="mt-2 text-sm text-green-700">
                                                Both participants have finished. Your session photos will be automatically deleted after 5 minutes.
                                            </p>
                                        </div>
                                    ) : hasCompletedParticipation ? (
                                        <div className="bg-parchment/50 p-4 text-center">
                                            <p className="text-xs font-bold uppercase tracking-wider text-charcoal">
                                                Waiting for your partner
                                            </p>

                                            <p className="mt-2 text-sm text-charcoal-muted">
                                                Your completion has been saved.
                                                {partnerHasCompletedParticipation
                                                    ? " Your partner has also finished. Finalizing the session..."
                                                    : " Your partner still needs to press Selesai."}
                                            </p>
                                        </div>
                                    ) : partnerHasCompletedParticipation ? (
                                        <div className="bg-parchment/50 p-4 text-center">
                                            <p className="text-xs font-bold uppercase tracking-wider text-charcoal">
                                                Your partner has finished
                                            </p>

                                            <p className="mt-2 text-sm text-charcoal-muted">
                                                Your partner has pressed Selesai. Press Selesai when you are ready.
                                            </p>

                                            <button
                                                onClick={handleCompleteParticipation}
                                                disabled={
                                                    isCompletingParticipation ||
                                                    isParticipationStatusLoading
                                                }
                                                className="mt-4 w-full bg-tomato px-6 py-4 text-xs font-bold uppercase tracking-wider text-white transition hover:bg-burgundy-deep disabled:cursor-not-allowed disabled:opacity-40"
                                            >
                                                {isCompletingParticipation
                                                    ? "Saving completion..."
                                                    : "Selesai"}
                                            </button>
                                        </div>
                                    ) : (
                                        <>
                                            <p className="mb-3 text-center text-xs leading-5 text-charcoal-muted">
                                                Once you finish, your partner will be notified that you are done.
                                            </p>

                                            <button
                                                onClick={handleCompleteParticipation}
                                                disabled={
                                                    isCompletingParticipation ||
                                                    isParticipationStatusLoading
                                                }
                                                className="w-full bg-tomato px-6 py-4 text-xs font-bold uppercase tracking-wider text-white transition hover:bg-burgundy-deep disabled:cursor-not-allowed disabled:opacity-40"
                                            >
                                                {isCompletingParticipation
                                                    ? "Saving completion..."
                                                    : "Selesai"}
                                            </button>
                                        </>
                                    )}

                                    {completionError && (
                                        <p className="mt-3 border border-tomato/25 bg-tomato/10 p-3 text-sm text-burgundy">
                                            {completionError}
                                        </p>
                                    )}
                                </div>
                            </div>
                        )}

                        {finalResultError && (
                            <p className="mt-5 border border-tomato/25 bg-tomato/10 p-4 text-sm text-burgundy">
                                {finalResultError}
                            </p>
                        )}
                    </div>
                </section>

                {/* FOOTER */}

                <footer className="mt-16 flex flex-col justify-between gap-3 border-t border-parchment pt-6 sm:flex-row sm:items-center">
                    <span className="font-display text-sm tracking-wide">
                        JAÉBOOTH<span className="text-tomato">®</span>
                    </span>

                    <span className="font-mono text-[8px] uppercase tracking-wider text-stone">
                        Not just a picture. It's a little memory.
                    </span>
                </footer>
            </div>
        </main>
    );

// ============================================
// DELETE PHOTO METADATA AND STORAGE OBJECT
// ============================================

async function supabaseDeletePhoto(
    participantId: string,
    photoOrder: number,
) {
    const { supabase } = await import("../services/supabase");

    const { data, error } = await supabase
        .from("photobooth_photos")
        .select("storage_path")
        .eq("participant_id", participantId)
        .eq("photo_order", photoOrder)
        .maybeSingle();

    if (error) return { error };

    if (data?.storage_path) {
        const { error: storageError } = await supabase.storage
            .from("photobooth-photos")
            .remove([data.storage_path]);

        if (storageError) return { error: storageError };
    }

    const { error: deleteError } = await supabase
        .from("photobooth_photos")
        .delete()
        .eq("participant_id", participantId)
        .eq("photo_order", photoOrder);

    return { error: deleteError };
}

}
