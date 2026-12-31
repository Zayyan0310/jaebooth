import { useCallback, useEffect, useRef, useState } from "react";

export function useCamera() {
    const videoRef = useRef<HTMLVideoElement>(null);
    const streamRef = useRef<MediaStream | null>(null);
    const requestIdRef = useRef(0);

    const [cameraOpen, setCameraOpen] = useState(false);
    const [cameraError, setCameraError] = useState("");

    useEffect(() => {
        if (!cameraOpen) return;

        const video = videoRef.current;
        const stream = streamRef.current;

        if (!video || !stream) return;

        video.srcObject = stream;

        video.play().catch((error) => {
            console.error("Video playback error:", error);
            setCameraError("Unable to display camera preview.");
        });

        return () => {
            video.pause();
            video.srcObject = null;
        };
    }, [cameraOpen]);

    const stopCamera = useCallback(() => {
        requestIdRef.current += 1;

        streamRef.current?.getTracks().forEach((track) => {
            track.stop();
        });

        streamRef.current = null;
        setCameraOpen(false);
    }, []);

    const startCamera = useCallback(async () => {
        const requestId = ++requestIdRef.current;

        setCameraError("");

        if (!navigator.mediaDevices?.getUserMedia) {
            setCameraError(
                "Camera is not supported. Please use HTTPS or localhost.",
            );
            return;
        }

        try {
            streamRef.current?.getTracks().forEach((track) => {
                track.stop();
            });

            streamRef.current = null;
            setCameraOpen(false);

            const stream = await navigator.mediaDevices.getUserMedia({
                video: {
                    facingMode: "user",
                    width: { ideal: 1920 },
                    height: { ideal: 1080 },
                },
                audio: false,
            });

            if (requestId !== requestIdRef.current) {
                stream.getTracks().forEach((track) => {
                    track.stop();
                });
                return;
            }

            streamRef.current = stream;
            setCameraOpen(true);
        } catch (error) {
            if (requestId !== requestIdRef.current) return;

            console.error("Camera access error:", error);

            setCameraError(
                "Unable to access camera. Check browser permission and make sure no other application is using the camera.",
            );
        }
    }, []);

    useEffect(() => {
        return () => {
            requestIdRef.current += 1;

            streamRef.current?.getTracks().forEach((track) => {
                track.stop();
            });

            streamRef.current = null;
        };
    }, []);

    const clearCameraError = useCallback(() => {
        setCameraError("");
    }, []);

    return {
        videoRef,
        cameraOpen,
        cameraError,
        startCamera,
        stopCamera,
        clearCameraError,
    };
}
