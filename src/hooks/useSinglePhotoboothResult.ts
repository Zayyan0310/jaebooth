import { useCallback, useEffect, useRef, useState } from "react";

export function useSinglePhotoboothResult() {
    const [finalImage, setFinalImage] = useState<string | null>(null);
    const [generating, setGenerating] = useState(false);
    const [error, setError] = useState("");

    const finalUrlRef = useRef<string | null>(null);

    const clearFinalImage = useCallback(() => {
        if (finalUrlRef.current) {
            URL.revokeObjectURL(finalUrlRef.current);
            finalUrlRef.current = null;
        }

        setFinalImage(null);
    }, []);

    const setResult = useCallback((blob: Blob) => {
        if (finalUrlRef.current) {
            URL.revokeObjectURL(finalUrlRef.current);
        }

        const url = URL.createObjectURL(blob);

        finalUrlRef.current = url;
        setFinalImage(url);
    }, []);

    const downloadResult = useCallback(() => {
        if (!finalImage) return;

        const link = document.createElement("a");
        link.href = finalImage;
        link.download = "twoframe-photobooth.jpg";

        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
    }, [finalImage]);

    useEffect(() => {
        return () => {
            if (finalUrlRef.current) {
                URL.revokeObjectURL(finalUrlRef.current);
            }
        };
    }, []);

    return {
        finalImage,
        generating,
        setGenerating,
        error,
        setError,
        clearFinalImage,
        setResult,
        downloadResult,
    };
}
