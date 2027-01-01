
import { useEffect, useRef, useState } from "react";
import type { ChangeEvent } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import type { PhotoboothTemplate } from "../types/template";

import {
    ArrowLeft,
    X,
} from "lucide-react";

import { generateSinglePhotobooth } from "../services/singlePhotoboothService";
import {
    createSingleStudioSession,
    getCurrentSingleStudioSession,
    updateSingleStudioSession,
} from "../services/singleStudioSessionService";

import type {
    SingleStudioConfiguration,
} from "../services/singleStudioSessionService";

import {
    restoreSingleStudioPhotos,
    restoreSingleStudioFinalPhoto,
    saveSingleStudioPhoto,
    saveSingleStudioFinalPhoto,
    clearSingleStudioFinalPhoto,
} from "../services/singleStudioPhotoService";

import { ensureAnonymousAuth } from "../services/sessionService";

import { useCamera } from "../hooks/useCamera";
import { useBackgroundRemoval } from "../hooks/useBackgroundRemoval";
import { useSinglePhotos } from "../hooks/useSinglePhotos";
import { useSinglePhotoboothResult } from "../hooks/useSinglePhotoboothResult";
import { useSingleTemplates } from "../hooks/useSingleTemplates";

import { SingleCameraPanel } from "../components/single/SingleCameraPanel";
import { SinglePhotoSlots } from "../components/single/SinglePhotoSlots";
import { SingleTemplatePanel } from "../components/single/SingleTemplatePanel";
import { SingleResultPanel } from "../components/single/SingleResultPanel";
import { SingleLivePreview } from "../components/single/SingleLivePreview";

import {
    SingleEffectStudio,
    type BackgroundMode,
    type PhotoEffect,
    BACKDROP_OPTIONS,
} from "../components/single/SingleEffectStudio";

async function fileToDataUrl(file: File): Promise<string> {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();

        reader.onload = () => {
            if (typeof reader.result === "string") {
                resolve(reader.result);
            } else {
                reject(new Error("Unable to read selected image."));
            }
        };

        reader.onerror = () => {
            reject(new Error("Failed to read selected image."));
        };

        reader.readAsDataURL(file);
    });
}

async function composePhotoWithBackdrop(
    foregroundUrl: string,
    backdropColor: string,
): Promise<string> {
    const image = new Image();
    image.src = foregroundUrl;

    await new Promise<void>((resolve, reject) => {
        image.onload = () => resolve();
        image.onerror = () =>
            reject(new Error("Unable to load foreground image."));
    });

    const canvas = document.createElement("canvas");
    canvas.width = image.naturalWidth;
    canvas.height = image.naturalHeight;

    const ctx = canvas.getContext("2d");

    if (!ctx) {
        throw new Error("Unable to create backdrop canvas.");
    }

    ctx.fillStyle = backdropColor;
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    ctx.drawImage(image, 0, 0, canvas.width, canvas.height);

    return canvas.toDataURL("image/png");
}

const MAX_SINGLE_SLOTS = 8;

const DEFAULT_BACKDROP =
    BACKDROP_OPTIONS.find((item) => item.id === "ivory")?.color ??
    "#F4EEE5";

    function isTemplateCompatible(
    template: PhotoboothTemplate,
    totalSlots: number,
): boolean {
    const hybrid = template.configuration.hybrid;

    if (hybrid?.enabled) {
        return (
            (hybrid.modes.single?.photoFrames.length ?? 0) ===
            totalSlots
        );
    }

    return template.configuration.photoSlots === totalSlots;
}

export default function SingleStudioPage() {
    const navigate = useNavigate();
    const location = useLocation();

    const startNewSessionRef = useRef(
        (location.state as { startNewSession?: boolean } | null)
            ?.startNewSession === true,
    );

    const sessionInitializationLockRef = useRef(false);
    const sessionMountedRef = useRef(false);

    const [studioSessionId, setStudioSessionId] = useState<string | null>(null);
    const [studioUserId, setStudioUserId] = useState<string | null>(null);
    const [sessionLoading, setSessionLoading] = useState(true);
    const [sessionError, setSessionError] = useState("");
    const [sessionRestored, setSessionRestored] = useState(false);

    // CAMERA
    const {
        videoRef,
        cameraOpen,
        cameraError,
        startCamera,
        stopCamera,
        clearCameraError,
    } = useCamera();

    // PHOTOS
    const {
        totalSlots,
        columns,
        rows,
        selectedLayoutIndex,
        restorePhotos,
        photos,
        originalPhotos,
        foregroundPhotos,
        activeSlot,
        setActiveSlot,
        completedPhotos,
        allPhotosReady,
        addPhoto,
        addPhotos,
        updatePhoto,
        updateForegroundPhoto,
        removePhoto: removePhotoFromHook,
        restoreOriginalPhoto,
        changePhotoLayout,
        layoutOptions,
    } = useSinglePhotos();

    // EFFECT STUDIO SETTINGS
    const [backgroundModes, setBackgroundModes] = useState<BackgroundMode[]>(
        Array(MAX_SINGLE_SLOTS).fill("original"),
    );

    const [backdropColors, setBackdropColors] = useState<string[]>(
        Array(MAX_SINGLE_SLOTS).fill(DEFAULT_BACKDROP),
    );

    const [effects, setEffects] = useState<PhotoEffect[]>(
        Array(MAX_SINGLE_SLOTS).fill("original"),
    );

    // ACTIVE PHOTO SETTINGS
    const activeBackgroundMode =
        backgroundModes[activeSlot] ?? "original";

    const activeBackdropColor =
        backdropColors[activeSlot] ?? DEFAULT_BACKDROP;

    const activeEffect =
        effects[activeSlot] ?? "original";

    const hasActivePhoto = Boolean(photos[activeSlot]);

    // BACKGROUND REMOVAL
    const {
        canvasRef,
        loading: backgroundLoading,
        ready: backgroundReady,
        error: backgroundError,
        removeBackgroundFromImage,
    } = useBackgroundRemoval({
        videoRef,
        cameraOpen,
        enabled: activeBackgroundMode === "remove",
    });

    // RESULT
    const {
        finalImage,
        generating,
        setGenerating,
        error,
        setError,
        clearFinalImage,
        setResult,
        downloadResult,
    } = useSinglePhotoboothResult();

    // TEMPLATES
    const {
        templates,
        selectedTemplate,
        setSelectedTemplate,
        loadingTemplates,
        templateError,
    } = useSingleTemplates();

    
    // RESTORE OR CREATE SINGLE STUDIO SESSION
    useEffect(() => {
        sessionMountedRef.current = true;

        async function restoreSession() {
            // Tunggu sampai template selesai dimuat.
            if (loadingTemplates) return;

            // Cegah inisialisasi berjalan lebih dari sekali.
            if (sessionInitializationLockRef.current) return;

            sessionInitializationLockRef.current = true;

            try {
                setSessionLoading(true);
                setSessionError("");

                // Hapus penanda dari browser history.
                // Refresh berikutnya tidak akan membuat sesi baru.
                if (startNewSessionRef.current) {
                    navigate(location.pathname, {
                        replace: true,
                        state: null,
                    });
                }

                const userId = await ensureAnonymousAuth();

                if (!sessionMountedRef.current) return;

                setStudioUserId(userId);

                // START NEW SESSION
                if (startNewSessionRef.current) {
                    // Tandai bahwa permintaan sesi baru sedang diproses.
                    startNewSessionRef.current = false;

                    // Reset seluruh foto dan hasil sesi sebelumnya.
                    restorePhotos(
                        selectedLayoutIndex,
                        [],
                        [],
                        [],
                        0,
                    );

                    setBackgroundModes(
                        Array(MAX_SINGLE_SLOTS).fill("original"),
                    );

                    setBackdropColors(
                        Array(MAX_SINGLE_SLOTS).fill(DEFAULT_BACKDROP),
                    );

                    setEffects(
                        Array(MAX_SINGLE_SLOTS).fill("original"),
                    );

                    setActiveSlot(0);
                    clearFinalImage();

                    const layout = layoutOptions[selectedLayoutIndex];

                    if (!layout) {
                        throw new Error(
                            "Selected photo layout is invalid.",
                        );
                    }

                    const newTemplate = templates.find((template) =>
                        isTemplateCompatible(
                            template,
                            layout.totalSlots,
                        ),
                    );

                    if (!newTemplate) {
                        throw new Error(
                            "No compatible template is available for this layout.",
                        );
                    }

                    setSelectedTemplate(newTemplate);

                    // Gunakan konfigurasi baru, bukan state lama.
                    const configuration: SingleStudioConfiguration = {
                        layoutIndex: selectedLayoutIndex,
                        activeSlot: 0,
                        backgroundModes: Array(MAX_SINGLE_SLOTS).fill("original"),
                        backdropColors: Array(MAX_SINGLE_SLOTS).fill(DEFAULT_BACKDROP),
                        effects: Array(MAX_SINGLE_SLOTS).fill("original"),
                    };

                    // Hapus sesi Single Studio lama beserta file Storage-nya,
                    // kemudian buat sesi baru.
                    const newSession = await createSingleStudioSession(
                        newTemplate.id,
                        configuration,
                    );

                    if (!sessionMountedRef.current) return;

                    setStudioSessionId(newSession.id);
                    setSessionRestored(true);

                    return;
                }

                // RESTORE EXISTING SESSION
                const session = await getCurrentSingleStudioSession();

                if (!sessionMountedRef.current) return;

                if (!session) {
                    setSessionRestored(true);
                    return;
                }

                setStudioSessionId(session.id);

                const configuration =
                    session.configuration as SingleStudioConfiguration;

                const layoutIndex = configuration.layoutIndex ?? 2;
                const layout = layoutOptions[layoutIndex];

                if (!layout) {
                    throw new Error(
                        "Saved photo layout is invalid.",
                    );
                }

                // Restore previously selected template.
                if (session.template_id) {
                    const savedTemplate = templates.find(
                        (template) => template.id === session.template_id,
                    );

                    if (
                        savedTemplate &&
                        isTemplateCompatible(
                            savedTemplate,
                            layout.totalSlots,
                        )
                    ) {
                        setSelectedTemplate(savedTemplate);
                    }
                }

                // Restore photos.
                const restoredPhotos = await restoreSingleStudioPhotos(
                    session.id,
                    layout.totalSlots,
                );

                if (!sessionMountedRef.current) return;

                restorePhotos(
                    layoutIndex,
                    restoredPhotos.photos,
                    restoredPhotos.originalPhotos,
                    restoredPhotos.foregroundPhotos,
                    configuration.activeSlot ?? 0,
                );

                // Restore background modes.
                setBackgroundModes(
                    Array.from(
                        { length: MAX_SINGLE_SLOTS },
                        (_, index) =>
                            (configuration.backgroundModes?.[index] ??
                                "original") as BackgroundMode,
                    ),
                );

                // Restore backdrop colors.
                setBackdropColors(
                    Array.from(
                        { length: MAX_SINGLE_SLOTS },
                        (_, index) =>
                            configuration.backdropColors?.[index] ??
                            DEFAULT_BACKDROP,
                    ),
                );

                // Restore effects.
                setEffects(
                    Array.from(
                        { length: MAX_SINGLE_SLOTS },
                        (_, index) =>
                            (configuration.effects?.[index] ??
                                "original") as PhotoEffect,
                    ),
                );

                // Restore final photo.
                const finalUrl = await restoreSingleStudioFinalPhoto(
                    session.id,
                );

                if (!sessionMountedRef.current) return;

                if (finalUrl) {
                    const response = await fetch(finalUrl);

                    if (!response.ok) {
                        throw new Error(
                            "Failed to restore final photo.",
                        );
                    }

                    const finalBlob = await response.blob();

                    if (!sessionMountedRef.current) return;

                    setResult(finalBlob);
                }

                setSessionRestored(true);
            } catch (err) {
                console.error(
                    "Single Studio restore error:",
                    err,
                );

                if (sessionMountedRef.current) {
                    setSessionError(
                        err instanceof Error
                            ? err.message
                            : "Failed to restore Single Studio session.",
                    );
                }
            } finally {
                if (sessionMountedRef.current) {
                    setSessionLoading(false);
                }
            }
        }

        void restoreSession();

        return () => {
            sessionMountedRef.current = false;
        };
    }, [
        loadingTemplates,
        templates,
        layoutOptions,
        restorePhotos,
        setResult,
        setSelectedTemplate,
        setActiveSlot,
        clearFinalImage,
        navigate,
        location.pathname,
    ]);


    // SYNC SELECTED TEMPLATE WITH ACTIVE PHOTO LAYOUT
    useEffect(() => {
        if (loadingTemplates) return;

        const compatibleTemplates = templates.filter((template) =>
            isTemplateCompatible(template, totalSlots),
        );

        if (
            selectedTemplate &&
            isTemplateCompatible(selectedTemplate, totalSlots)
        ) {
            return;
        }

        setSelectedTemplate(compatibleTemplates[0] ?? null);
    }, [
        templates,
        totalSlots,
        selectedTemplate,
        loadingTemplates,
        setSelectedTemplate,
    ]);

    // REFS
    const fileInputRef = useRef<HTMLInputElement>(null);
    const generateLockRef = useRef(false);

    const sessionCreationLockRef = useRef(false);
    const photoSaveQueueRef = useRef<Promise<void>>(Promise.resolve());

    const backgroundRequestRef = useRef(0);
    const backdropRequestRef = useRef(0);

    const uploadRequestRef = useRef(0);
    const captureLockRef = useRef(false);
    const captureRequestRef = useRef(0);

    const applyToAllLockRef = useRef(false);

    // CREATE NEW SINGLE STUDIO SESSION
    useEffect(() => {
        if (
            !sessionRestored ||
            sessionLoading ||
            sessionError ||
            studioSessionId ||
            loadingTemplates ||
            !selectedTemplate ||
            sessionCreationLockRef.current
        ) {
            return;
        }

        async function createSession() {
            sessionCreationLockRef.current = true;

            try {
                const configuration: SingleStudioConfiguration = {
                    layoutIndex: selectedLayoutIndex,
                    activeSlot,
                    backgroundModes,
                    backdropColors,
                    effects,
                };

                const session = await createSingleStudioSession(
                    selectedTemplate!.id,
                    configuration,
                );

                setStudioSessionId(session.id);
            } catch (err) {
                console.error(
                    "Single Studio session creation error:",
                    err,
                );

                setSessionError(
                    err instanceof Error
                        ? err.message
                        : "Failed to create Single Studio session.",
                );
            } finally {
                sessionCreationLockRef.current = false;
            }
        }

        void createSession();
    }, [
        sessionRestored,
        sessionLoading,
        sessionError,
        studioSessionId,
        loadingTemplates,
        selectedTemplate,
        selectedLayoutIndex,
        activeSlot,
        backgroundModes,
        backdropColors,
        effects,
    ]);

    // AUTO SAVE SINGLE STUDIO PHOTOS
    useEffect(() => {
        if (
            !sessionRestored ||
            !studioSessionId ||
            !studioUserId ||
            sessionLoading
        ) {
            return;
        }

        const timeoutId = window.setTimeout(() => {
            const sessionId = studioSessionId;
            const userId = studioUserId;

            const photosSnapshot = [...photos];
            const originalPhotosSnapshot = [...originalPhotos];
            const foregroundPhotosSnapshot = [...foregroundPhotos];

            photoSaveQueueRef.current = photoSaveQueueRef.current
                .catch((err) => {
                    console.error(
                        "Previous Single Studio photo save error:",
                        err,
                    );
                })
                .then(async () => {
                    for (let index = 0; index < totalSlots; index++) {
                        await saveSingleStudioPhoto(
                            sessionId,
                            userId,
                            index,
                            originalPhotosSnapshot[index] ?? null,
                            foregroundPhotosSnapshot[index] ?? null,
                            photosSnapshot[index] ?? null,
                        );
                    }
                })
                .catch((err) => {
                    console.error(
                        "Single Studio photo save error:",
                        err,
                    );

                    setSessionError(
                        err instanceof Error
                            ? err.message
                            : "Failed to save Single Studio photos.",
                    );
                });
        }, 700);

        return () => {
            window.clearTimeout(timeoutId);
        };
    }, [
        sessionRestored,
        sessionLoading,
        studioSessionId,
        studioUserId,
        totalSlots,
        photos,
        originalPhotos,
        foregroundPhotos,
    ]);

    // AUTO SAVE SINGLE STUDIO CONFIGURATION
    useEffect(() => {
        if (
            !sessionRestored ||
            !studioSessionId ||
            sessionLoading
        ) {
            return;
        }

        const timeoutId = window.setTimeout(async () => {
            try {
                const configuration: SingleStudioConfiguration = {
                    layoutIndex: selectedLayoutIndex,
                    activeSlot,
                    backgroundModes,
                    backdropColors,
                    effects,
                };

                await updateSingleStudioSession(
                    studioSessionId,
                    selectedTemplate?.id ?? null,
                    configuration,
                );
            } catch (err) {
                console.error(
                    "Single Studio configuration save error:",
                    err,
                );

                setSessionError(
                    err instanceof Error
                        ? err.message
                        : "Failed to save Single Studio configuration.",
                );
            }
        }, 700);

        return () => {
            window.clearTimeout(timeoutId);
        };
    }, [
        sessionRestored,
        sessionLoading,
        studioSessionId,
        selectedTemplate,
        selectedLayoutIndex,
        activeSlot,
        backgroundModes,
        backdropColors,
        effects,
    ]);

    // UPDATE EFFECT SETTINGS
    
    const handleBackgroundModeChange = async (mode: BackgroundMode) => {
        const slot = activeSlot;
        const requestId = ++backgroundRequestRef.current;
        const originalImage = originalPhotos[slot];

        // Terapkan mode langsung agar autosave dapat berjalan.
        setBackgroundModes((previous) =>
            previous.map((value, index) =>
                index === slot ? mode : value,
            ),
        );

        clearFinalImage();
        setError("");

        try {
            // Hapus hasil final lama dari Supabase.
            if (studioSessionId) {
                await clearSingleStudioFinalPhoto(studioSessionId);
            }

            if (requestId !== backgroundRequestRef.current) return;

            if (!originalImage) return;

            if (mode === "original") {
                updatePhoto(slot, originalImage);
                return;
            }

            let foregroundImage = foregroundPhotos[slot];

            if (!foregroundImage) {
                foregroundImage =
                    await removeBackgroundFromImage(originalImage);

                if (requestId !== backgroundRequestRef.current) return;

                updateForegroundPhoto(slot, foregroundImage);
            }

            if (requestId !== backgroundRequestRef.current) return;

            const displayImage = await composePhotoWithBackdrop(
                foregroundImage,
                backdropColors[slot] ?? DEFAULT_BACKDROP,
            );

            if (requestId !== backgroundRequestRef.current) return;

            updatePhoto(slot, displayImage);
        } catch (err) {
            if (requestId !== backgroundRequestRef.current) return;

            console.error("Background mode change error:", err);

            setError(
                err instanceof Error
                    ? err.message
                    : "Failed to change background mode.",
            );
        }
    };
   
    const handleBackdropChange = async (color: string) => {
        const slot = activeSlot;
        const requestId = ++backdropRequestRef.current;

        // Terapkan warna baru agar autosave langsung berjalan.
        setBackdropColors((previous) =>
            previous.map((value, index) =>
                index === slot ? color : value,
            ),
        );

        clearFinalImage();
        setError("");

        try {
            // Hapus hasil final lama dari Supabase.
            if (studioSessionId) {
                await clearSingleStudioFinalPhoto(studioSessionId);
            }

            if (requestId !== backdropRequestRef.current) return;

            if (backgroundModes[slot] !== "remove") return;

            const originalImage = originalPhotos[slot];

            if (!originalImage) return;

            let foregroundImage = foregroundPhotos[slot];

            if (!foregroundImage) {
                foregroundImage =
                    await removeBackgroundFromImage(originalImage);

                if (requestId !== backdropRequestRef.current) return;

                updateForegroundPhoto(slot, foregroundImage);
            }

            if (requestId !== backdropRequestRef.current) return;

            const displayImage = await composePhotoWithBackdrop(
                foregroundImage,
                color,
            );

            if (requestId !== backdropRequestRef.current) return;

            updatePhoto(slot, displayImage);
        } catch (err) {
            if (requestId !== backdropRequestRef.current) return;

            console.error("Backdrop change error:", err);

            setError(
                err instanceof Error
                    ? err.message
                    : "Failed to change photo backdrop.",
            );
        }
    };

    const handleEffectChange = (effect: PhotoEffect) => {
        setEffects((previous) =>
            previous.map((value, index) =>
                index === activeSlot ? effect : value,
            ),
        );

        clearFinalImage();
        setError("");
    };

    // APPLY SETTINGS TO ALL PHOTOS
    const handleApplyToAll = async () => {
        if (applyToAllLockRef.current) return;

        applyToAllLockRef.current = true;

        const backdropColor = activeBackdropColor ?? DEFAULT_BACKDROP;

        setError("");
        clearFinalImage();

        try {
            const nextPhotos = [...photos];
            const nextForegrounds = [...foregroundPhotos];

            for (let i = 0; i < totalSlots; i++) {
                const originalImage = originalPhotos[i];

                if (!originalImage) continue;

                if (activeBackgroundMode === "original") {
                    nextPhotos[i] = originalImage;
                    nextForegrounds[i] = null;
                    continue;
                }

                let foregroundImage = nextForegrounds[i];

                if (!foregroundImage) {
                    foregroundImage =
                        await removeBackgroundFromImage(originalImage);

                    nextForegrounds[i] = foregroundImage;
                }

                nextPhotos[i] = await composePhotoWithBackdrop(
                    foregroundImage,
                    backdropColor,
                );
            }

            for (let i = 0; i < totalSlots; i++) {
                if (!originalPhotos[i]) continue;

                const nextPhoto = nextPhotos[i];

                if (!nextPhoto) continue;

                updatePhoto(i, nextPhoto);
                updateForegroundPhoto(i, nextForegrounds[i]);
            }

            setBackgroundModes(
                Array(MAX_SINGLE_SLOTS).fill(activeBackgroundMode),
            );

            setBackdropColors(
                Array(MAX_SINGLE_SLOTS).fill(backdropColor),
            );

            setEffects(
                Array(MAX_SINGLE_SLOTS).fill(activeEffect),
            );

            const nextEmptySlot = photos.findIndex(
                (photo) => photo === null,
            );

            setActiveSlot(
                nextEmptySlot === -1 ? totalSlots : nextEmptySlot,
            );
        } catch (err) {
            console.error("Apply to all error:", err);

            setError(
                err instanceof Error
                    ? err.message
                    : "Failed to apply settings to all photos.",
            );
        } finally {
            applyToAllLockRef.current = false;
        }
    };

    // RESET ACTIVE PHOTO
    const handleResetEffects = () => {
        const slot = activeSlot;

        restoreOriginalPhoto(slot);

        setBackgroundModes((previous) =>
            previous.map((value, index) =>
                index === slot ? "original" : value,
            ),
        );

        setBackdropColors((previous) =>
            previous.map((value, index) =>
                index === slot ? DEFAULT_BACKDROP : value,
            ),
        );

        setEffects((previous) =>
            previous.map((value, index) =>
                index === slot ? "original" : value,
            ),
        );

        clearFinalImage();
        setError("");
    };

    // CAPTURE PHOTO
    const capturePhoto = async () => {
        if (captureLockRef.current) return;

        const video = videoRef.current;
        const processedCanvas = canvasRef.current;

        if (
            !video ||
            video.readyState < HTMLMediaElement.HAVE_CURRENT_DATA ||
            video.videoWidth === 0 ||
            video.videoHeight === 0
        ) {
            setError("Camera is not ready yet. Please wait a moment.");
            return;
        }

        if (activeSlot < 0 || activeSlot >= totalSlots) {
            setError("Please select a valid photo slot.");
            return;
        }

        captureLockRef.current = true;
        const captureRequestId = ++captureRequestRef.current;

        try {
            const originalCanvas = document.createElement("canvas");
            originalCanvas.width = video.videoWidth;
            originalCanvas.height = video.videoHeight;

            const originalCtx = originalCanvas.getContext("2d");

            if (!originalCtx) {
                throw new Error("Unable to capture original photo.");
            }

            // Simpan foto asli dengan orientasi mirror.
            originalCtx.translate(originalCanvas.width, 0);
            originalCtx.scale(-1, 1);
            originalCtx.drawImage(
                video,
                0,
                0,
                originalCanvas.width,
                originalCanvas.height,
            );

            const originalImage = originalCanvas.toDataURL("image/png");

            let foregroundImage: string | null = null;
            let displayImage = originalImage;

            if (activeBackgroundMode === "remove") {
                if (!backgroundReady || !processedCanvas) {
                    setError("Background removal is not ready yet.");
                    return;
                }

                const foregroundCanvas = document.createElement("canvas");
                foregroundCanvas.width = processedCanvas.width;
                foregroundCanvas.height = processedCanvas.height;

                const foregroundCtx = foregroundCanvas.getContext("2d");

                if (!foregroundCtx) {
                    throw new Error("Unable to capture transparent photo.");
                }

                // Canvas AI sudah transparan dan mengikuti orientasi video.
                foregroundCtx.translate(foregroundCanvas.width, 0);
                foregroundCtx.scale(-1, 1);

                foregroundCtx.drawImage(
                    processedCanvas,
                    0,
                    0,
                    foregroundCanvas.width,
                    foregroundCanvas.height,
                );

                foregroundImage = foregroundCanvas.toDataURL("image/png");

                displayImage = await composePhotoWithBackdrop(
                    foregroundImage,
                    activeBackdropColor,
                );
            }

            if (captureRequestId !== captureRequestRef.current) return;
            addPhoto(displayImage, originalImage, foregroundImage);

            clearFinalImage();
            setError("");
        } catch (err) {
            console.error("Capture error:", err);

            setError(
                err instanceof Error
                    ? err.message
                    : "Failed to capture photo.",
            );
        } finally {
            captureLockRef.current = false;
        }
    };

    // UPLOAD PHOTOS
    const handleFileUpload = async (
        event: ChangeEvent<HTMLInputElement>,
    ) => {
        const files = Array.from(event.target.files ?? []);

        if (files.length === 0) return;

        const uploadRequestId = ++uploadRequestRef.current;

        setError("");

        try {
            const validFiles = files.filter((file) =>
                file.type.startsWith("image/"),
            );

            if (validFiles.length === 0) {
                setError("Please select a valid image file.");
                return;
            }

            const availableSlots = totalSlots - activeSlot;

            if (availableSlots <= 0) {
                setError("There are no available photo slots.");
                return;
            }

            const filesToProcess = validFiles.slice(
                0,
                availableSlots,
            );

            // Convert uploaded files into original data URLs.
            const originalImages = await Promise.all(
                filesToProcess.map((file) => fileToDataUrl(file)),
            );

            let displayImages = [...originalImages];
            const foregroundImages: (string | null)[] =
                originalImages.map(() => null);

            // Remove background when that mode is selected.
            if (activeBackgroundMode === "remove") {
                for (let i = 0; i < originalImages.length; i++) {
                    const foreground =
                        await removeBackgroundFromImage(originalImages[i]);

                    foregroundImages[i] = foreground;

                    displayImages[i] = await composePhotoWithBackdrop(
                        foreground,
                        activeBackdropColor,
                    );
                }
            }

            if (uploadRequestId !== uploadRequestRef.current) return;

            addPhotos(
                displayImages,
                originalImages,
                foregroundImages,
            );

            clearFinalImage();
            setError("");
        } catch (err) {
            if (uploadRequestId !== uploadRequestRef.current) return;

            console.error("Upload error:", err);

            setError(
                err instanceof Error
                    ? err.message
                    : "Failed to process uploaded images.",
            );
        } finally {
            event.target.value = "";
        }
    };

    // REMOVE PHOTO
    const removePhoto = (index: number) => {
        removePhotoFromHook(index);

        clearFinalImage();
        setError("");
    };

    // CHANGE PHOTO LAYOUT
    const handleChangePhotoLayout = (layoutIndex: number) => {
        uploadRequestRef.current += 1;
        captureRequestRef.current += 1;

        const nextLayout = layoutOptions[layoutIndex];

        if (!nextLayout) return;

        const compatibleTemplates = templates.filter((template) =>
            isTemplateCompatible(template, nextLayout.totalSlots),
        );

        if (
            !selectedTemplate ||
            !isTemplateCompatible(selectedTemplate, nextLayout.totalSlots)
        ) {
            setSelectedTemplate(compatibleTemplates[0] ?? null);
        }

        changePhotoLayout(layoutIndex);

        clearFinalImage();
        setError("");
    };

    // SELECT TEMPLATE
    const handleSelectTemplate = async (
        template: typeof selectedTemplate,
    ) => {
        if (!template) return;

        try {
            // Hapus hasil final lama dari Supabase.
            if (studioSessionId) {
                await clearSingleStudioFinalPhoto(studioSessionId);
            }

            // Terapkan template baru.
            setSelectedTemplate(template);
            clearFinalImage();
            setError("");
        } catch (err) {
            console.error("Clear final photo error:", err);

            setError(
                err instanceof Error
                    ? err.message
                    : "Failed to clear previous final photo.",
            );
        }
    };

    // GENERATE FINAL PHOTOBOOTH
    const generateFinalImage = async () => {
        if (generateLockRef.current) return;

        if (!selectedTemplate) {
            setError("Please select a template first.");
            return;
        }

        if (!allPhotosReady) {
            setError("Please complete all photo slots first.");
            return;
        }

        generateLockRef.current = true;
        setGenerating(true);
        setError("");

        try {
            const imageUrls = photos.filter(
                (photo): photo is string => photo !== null,
            );

            const blob = await generateSinglePhotobooth(
                selectedTemplate,
                imageUrls,
                totalSlots,
                columns,
                rows,
                effects,
            );

            if (!studioSessionId || !studioUserId) {
                throw new Error("Single Studio session is not ready.");
            }

            await saveSingleStudioFinalPhoto(
                studioSessionId,
                studioUserId,
                blob,
            );

            setResult(blob);
        } catch (err) {
            console.error("Photobooth generation error:", err);

            setError(
                err instanceof Error
                    ? err.message
                    : "Failed to generate photobooth image.",
            );
        } finally {
            generateLockRef.current = false;
            setGenerating(false);
        }
    };

    
    return (
        <main className="min-h-screen bg-ivory text-charcoal">
            {/* Studio Header */}
            <header className="border-b border-parchment bg-cream px-5 py-4 md:px-10">
                <div className="mx-auto flex max-w-7xl items-center justify-between">
                    <button
                        onClick={() => navigate("/")}
                        className="flex items-center gap-2 text-xs font-medium text-charcoal-muted transition hover:text-tomato"
                    >
                        <ArrowLeft size={16} />
                        Back to home
                    </button>

                    <div className="text-center">
                        <h1 className="font-display text-xl tracking-tight">
                            JAÉBOOTH<span className="text-tomato">®</span>
                        </h1>
                        <p className="mt-1 font-mono text-[8px] uppercase tracking-[0.25em] text-stone">
                            Personal photo lab
                        </p>
                    </div>

                    <span className="font-mono text-[9px] uppercase tracking-wider text-stone">
                        SINGLE / 01
                    </span>
                </div>
            </header>

            <div className="mx-auto max-w-7xl px-5 py-8 md:px-10 md:py-12">
                {/* Intro */}
                <div className="mb-9 flex flex-col justify-between gap-5 border-b border-parchment pb-8 md:flex-row md:items-end">
                    <div>
                        <div className="mb-3 flex items-center gap-2">
                            <span className="h-2 w-2 rounded-full bg-tomato" />
                            <p className="font-mono text-[9px] uppercase tracking-[0.2em] text-tomato">
                                Your personal photobooth
                            </p>
                        </div>

                        <h2 className="font-display text-4xl uppercase leading-none tracking-tight sm:text-5xl md:text-6xl">
                            Make a little
                            <span className="block text-tomato">
                                memory.
                            </span>
                        </h2>

                        <p className="mt-4 max-w-xl text-sm leading-6 text-charcoal-muted">
                            Step in, strike a pose, and make something worth
                            keeping. Your own little photo booth, your own
                            kind of moment.
                        </p>
                    </div>

                    <div className="flex items-center gap-3 border border-parchment bg-cream px-4 py-3">
                        <span className="font-display text-2xl text-tomato">
                            01
                        </span>
                        <div>
                            <p className="font-mono text-[9px] uppercase tracking-wider text-stone">
                                Studio mode
                            </p>
                            <p className="text-xs font-medium text-charcoal">
                                Just for yourself
                            </p>
                        </div>
                    </div>
                </div>

                {/* Error Messages */}
                {(error || cameraError || templateError || backgroundError) && (
                    <div className="mb-6 flex items-start justify-between gap-3 border border-tomato/30 bg-tomato/10 px-4 py-3 text-sm text-burgundy">
                        <span>
                            {error || cameraError || templateError || backgroundError}
                        </span>

                        <button
                            onClick={() => {
                                setError("");
                                clearCameraError();
                            }}
                            aria-label="Dismiss error"
                            className="shrink-0 transition hover:text-tomato"
                        >
                            <X size={16} />
                        </button>
                    </div>
                )}

                {/* Main Studio Workspace */}
                <div className="grid items-start gap-8 xl:grid-cols-[0.9fr_1.2fr_0.9fr]">
                    {/* Camera */}
                    <section className="min-w-0">
                        <div className="mb-4 flex items-center justify-between">
                            <div>
                                <p className="font-mono text-[9px] uppercase tracking-[0.18em] text-tomato">
                                    01 / Capture
                                </p>
                                <h3 className="mt-1 font-serif text-2xl">
                                    Behind the camera
                                </h3>
                            </div>
                            <span className="font-mono text-[9px] text-stone">
                                LIVE FEED
                            </span>
                        </div>

                        <div className="border border-parchment bg-cream p-2">
                            <SingleCameraPanel
                                videoRef={videoRef}
                                canvasRef={canvasRef}
                                cameraOpen={cameraOpen}
                                backgroundReady={backgroundReady}
                                backgroundLoading={backgroundLoading}
                                onStartCamera={startCamera}
                                onStopCamera={stopCamera}
                                onCapture={capturePhoto}
                                onUpload={handleFileUpload}
                                fileInputRef={fileInputRef}
                            />
                        </div>

                        <div className="mt-3 flex items-center justify-between font-mono text-[8px] uppercase tracking-wider text-stone">
                            <span>JAÉBOOTH / CAMERA UNIT</span>
                            <span>35MM INSPIRED</span>
                        </div>
                    </section>

                    {/* Live Preview */}
                    <section className="min-w-0">
                        <div className="mb-4 flex items-center justify-between">
                            <div>
                                <p className="font-mono text-[9px] uppercase tracking-[0.18em] text-tomato">
                                    02 / Composition
                                </p>
                                <h3 className="mt-1 font-serif text-2xl">
                                    Your photo story
                                </h3>
                            </div>

                            <span className="font-mono text-[9px] text-stone">
                                LIVE PREVIEW
                            </span>
                        </div>

                        <div className="border border-charcoal/15 bg-charcoal p-3 shadow-[5px_5px_0px_0px_rgba(41,37,31,0.08)] sm:p-5">
                            <div className="mb-3 flex items-center justify-between">
                                <span className="font-mono text-[8px] uppercase tracking-widest text-ivory/60">
                                    CONTACT SHEET
                                </span>
                                <span className="font-mono text-[8px] text-analog-yellow">
                                    JB / PREVIEW
                                </span>
                            </div>

                            <div className="bg-cream p-2 sm:p-3">
                                <SingleLivePreview
                                    photos={photos}
                                    totalSlots={totalSlots}
                                    columns={columns}
                                    rows={rows}
                                    selectedTemplate={selectedTemplate}
                                    backgroundModes={backgroundModes}
                                    backdropColors={backdropColors}
                                    effects={effects}
                                />
                            </div>

                            <div className="mt-3 flex items-center justify-between">
                                <span className="font-display text-sm tracking-wide text-ivory">
                                    JAÉBOOTH
                                </span>
                                <span className="font-mono text-[8px] uppercase tracking-wider text-ivory/50">
                                    NOT JUST A PICTURE
                                </span>
                            </div>
                        </div>
                    </section>

                    {/* Editing Controls */}
                    <section className="min-w-0 space-y-9">
                        <div>
                            <p className="font-mono text-[9px] uppercase tracking-[0.18em] text-tomato">
                                03 / Your frames
                            </p>
                            <h3 className="mt-1 font-serif text-2xl">
                                Pick your moments.
                            </h3>
                        </div>

                        <SinglePhotoSlots
                            photos={photos}
                            totalSlots={totalSlots}
                            activeSlot={activeSlot}
                            completedPhotos={completedPhotos}
                            layoutOptions={layoutOptions}
                            selectedLayoutIndex={selectedLayoutIndex}
                            onSelectSlot={setActiveSlot}
                            onRemovePhoto={removePhoto}
                            onChangeLayout={handleChangePhotoLayout}
                        />

                        <div className="border-t border-parchment pt-7">
                            <p className="mb-1 font-mono text-[9px] uppercase tracking-[0.18em] text-tomato">
                                04 / Film development
                            </p>
                            <h3 className="mb-5 font-serif text-2xl">
                                Give it a little character.
                            </h3>

                            <SingleEffectStudio
                                activeSlot={activeSlot}
                                hasPhoto={hasActivePhoto}
                                backgroundMode={activeBackgroundMode}
                                backdropColor={activeBackdropColor}
                                effect={activeEffect}
                                onBackgroundModeChange={handleBackgroundModeChange}
                                onBackdropChange={handleBackdropChange}
                                onEffectChange={handleEffectChange}
                                onApplyToAll={handleApplyToAll}
                                onReset={handleResetEffects}
                            />
                        </div>

                        <div className="border-t border-parchment pt-7">
                            <p className="mb-1 font-mono text-[9px] uppercase tracking-[0.18em] text-tomato">
                                05 / Print selection
                            </p>
                            <h3 className="mb-5 font-serif text-2xl">
                                Choose your edition.
                            </h3>

                            <SingleTemplatePanel
                                templates={templates}
                                selectedTemplate={selectedTemplate}
                                onSelectTemplate={handleSelectTemplate}
                                loadingTemplates={loadingTemplates}
                                completedPhotos={completedPhotos}
                                totalSlots={totalSlots}
                                generating={generating}
                                onGenerate={generateFinalImage}
                            />
                        </div>
                    </section>
                </div>

                {/* Final Result */}
                {finalImage && (
                    <section className="mt-12 border-t border-parchment pt-10">
                        <div className="mb-5">
                            <p className="font-mono text-[9px] uppercase tracking-[0.18em] text-tomato">
                                06 / Your finished print
                            </p>
                            <h3 className="mt-1 font-serif text-3xl">
                                One for the memories.
                            </h3>
                        </div>

                        <SingleResultPanel
                            finalImage={finalImage}
                            onDownload={downloadResult}
                        />
                    </section>
                )}

                {/* Footer */}
                <footer className="mt-16 flex flex-col justify-between gap-3 border-t border-parchment pt-5 sm:flex-row sm:items-center">
                    <span className="font-display text-sm tracking-wide">
                        JAÉBOOTH<span className="text-tomato">®</span>
                    </span>

                    <span className="font-mono text-[9px] uppercase tracking-wider text-stone">
                        Not just a picture. It's a little memory.
                    </span>
                </footer>
            </div>
        </main>
    );

}
