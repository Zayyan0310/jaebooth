import { useCallback, useEffect, useRef, useState } from "react";

import type { RefObject } from "react";

import { FilesetResolver, ImageSegmenter } from "@mediapipe/tasks-vision";

interface UseBackgroundRemovalProps {
    videoRef: RefObject<HTMLVideoElement | null>;
    cameraOpen: boolean;
    enabled: boolean;
}

const WASM_PATH = "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision/wasm";

const MODEL_PATH =
    "https://storage.googleapis.com/mediapipe-models/image_segmenter/selfie_multiclass_256x256/float32/latest/selfie_multiclass_256x256.tflite";

const MASK_THRESHOLD = 0.35;
const MASK_RANGE = 0.55;

// Memperhalus noise kecil pada mask foto statis.
function refineMask(maskCanvas: HTMLCanvasElement) {
    const ctx = maskCanvas.getContext("2d");

    if (!ctx) return;

    const { width, height } = maskCanvas;
    const imageData = ctx.getImageData(0, 0, width, height);
    const source = imageData.data;
    const output = new Uint8ClampedArray(source);

    for (let y = 1; y < height - 1; y++) {
        for (let x = 1; x < width - 1; x++) {
            const values: number[] = [];

            for (let dy = -1; dy <= 1; dy++) {
                for (let dx = -1; dx <= 1; dx++) {
                    const index = ((y + dy) * width + (x + dx)) * 4;

                    values.push(source[index + 3]);
                }
            }

            values.sort((a, b) => a - b);

            const index = (y * width + x) * 4;
            output[index + 3] = values[4];
        }
    }

    imageData.data.set(output);
    ctx.putImageData(imageData, 0, 0);
}

// Mengambil foreground dari confidence mask model multiclass.
// Index 0 adalah background, sehingga foreground = 1 - background.
function getForegroundMask(result: {
    confidenceMasks?: Array<{
        getAsFloat32Array: () => Float32Array;
        width: number;
        height: number;
    }>;
    categoryMask?: {
        getAsUint8Array: () => Uint8Array;
        width: number;
        height: number;
    } | null;
}) {
    const confidenceMasks = result.confidenceMasks;

    const backgroundMask = confidenceMasks?.length === 6
        ? confidenceMasks[0]
        : null;

    if (backgroundMask) {
        const backgroundData = backgroundMask.getAsFloat32Array();
        const foregroundData = new Float32Array(backgroundData.length);

        for (let i = 0; i < backgroundData.length; i++) {
            const backgroundConfidence = Math.max(
                0,
                Math.min(1, backgroundData[i]),
            );

            foregroundData[i] = 1 - backgroundConfidence;
        }

        return {
            data: foregroundData,
            width: backgroundMask.width,
            height: backgroundMask.height,
        };
    }

    // Fallback untuk category mask.
    // Pada model multiclass, kategori 0 adalah background.
    if (result.categoryMask) {
        const categoryMask = result.categoryMask;
        const categoryData = categoryMask.getAsUint8Array();

        const foregroundData = new Float32Array(categoryData.length);

        for (let i = 0; i < categoryData.length; i++) {
            foregroundData[i] = categoryData[i] === 0 ? 0 : 1;
        }

        return {
            data: foregroundData,
            width: categoryMask.width,
            height: categoryMask.height,
        };
    }

    return null;
}

// Mengubah confidence menjadi alpha mask.
function createMaskImageData(
    data: Float32Array,
    width: number,
    height: number,
) {
    const imageData = new ImageData(width, height);
    let personPixels = 0;

    for (let i = 0; i < data.length; i++) {
        const pixel = i * 4;

        const confidence = Math.max(
            0,
            Math.min(1, data[i]),
        );

        const alpha = Math.round(
            Math.max(
                0,
                Math.min(
                    1,
                    (confidence - MASK_THRESHOLD) / MASK_RANGE,
                ),
            ) * 255,
        );

        if (alpha > 0) {
            personPixels++;
        }

        imageData.data[pixel] = 255;
        imageData.data[pixel + 1] = 255;
        imageData.data[pixel + 2] = 255;
        imageData.data[pixel + 3] = alpha;
    }

    return {
        imageData,
        personPixels,
    };
}

export function useBackgroundRemoval({
    videoRef,
    cameraOpen,
    enabled,
}: UseBackgroundRemovalProps) {
    const canvasRef = useRef<HTMLCanvasElement>(null);

    const segmenterRef = useRef<ImageSegmenter | null>(null);

    // Segmenter khusus foto statis.
    const imageSegmenterRef = useRef<ImageSegmenter | null>(null);

    const imageSegmenterPromiseRef = useRef<Promise<ImageSegmenter> | null>(
        null,
    );

    const [loading, setLoading] = useState(false);
    const [ready, setReady] = useState(false);
    const [error, setError] = useState("");

    // Inisialisasi segmenter IMAGE.
    const getImageSegmenter = useCallback(async () => {
        if (imageSegmenterRef.current) {
            return imageSegmenterRef.current;
        }

        if (!imageSegmenterPromiseRef.current) {
            imageSegmenterPromiseRef.current = (async () => {
                const vision = await FilesetResolver.forVisionTasks(
                    WASM_PATH,
                );

                const segmenter = await ImageSegmenter.createFromOptions(
                    vision,
                    {
                        baseOptions: {
                            modelAssetPath: MODEL_PATH,
                            delegate: "CPU",
                        },
                        runningMode: "IMAGE",
                        outputCategoryMask: true,
                        outputConfidenceMasks: true,
                    },
                );

                imageSegmenterRef.current = segmenter;

                return segmenter;
            })();
        }

        try {
            return await imageSegmenterPromiseRef.current;
        } catch (err) {
            imageSegmenterPromiseRef.current = null;
            throw err;
        }
    }, []);

    // Menghapus background dari satu foto.
    const removeBackgroundFromImage = useCallback(
        async (imageUrl: string): Promise<string> => {
            const image = new Image();

            await new Promise<void>((resolve, reject) => {
                image.onload = () => resolve();

                image.onerror = () => {
                    reject(
                        new Error("Unable to load the selected photo."),
                    );
                };

                image.src = imageUrl;
            });

            const width = image.naturalWidth;
            const height = image.naturalHeight;

            if (!width || !height) {
                throw new Error("Invalid image dimensions.");
            }

            const segmenter = await getImageSegmenter();

            const result = segmenter.segment(image);
            const foregroundMask = getForegroundMask(result);

            if (!foregroundMask) {
                throw new Error(
                    "Unable to detect the subject in this photo.",
                );
            }

            const {
                data: maskData,
                width: maskWidth,
                height: maskHeight,
            } = foregroundMask;

            const outputCanvas = document.createElement("canvas");
            outputCanvas.width = width;
            outputCanvas.height = height;

            const outputCtx = outputCanvas.getContext("2d");

            if (!outputCtx) {
                throw new Error("Unable to create output canvas.");
            }

            const maskCanvas = document.createElement("canvas");
            maskCanvas.width = maskWidth;
            maskCanvas.height = maskHeight;

            const maskCtx = maskCanvas.getContext("2d");

            if (!maskCtx) {
                throw new Error("Unable to create mask canvas.");
            }

            const {
                imageData: maskImageData,
                personPixels,
            } = createMaskImageData(
                maskData,
                maskWidth,
                maskHeight,
            );

            if (personPixels < maskData.length * 0.005) {
                throw new Error(
                    "No clear subject was detected in this photo.",
                );
            }

            maskCtx.putImageData(maskImageData, 0, 0);

            refineMask(maskCanvas);

            // Gambar foto asli.
            outputCtx.drawImage(
                image,
                0,
                0,
                width,
                height,
            );

            // Terapkan mask pada foto.
            outputCtx.globalCompositeOperation = "destination-in";
            outputCtx.filter = "blur(1.5px)";

            outputCtx.drawImage(
                maskCanvas,
                0,
                0,
                width,
                height,
            );

            outputCtx.filter = "none";
            outputCtx.globalCompositeOperation = "source-over";

            return outputCanvas.toDataURL("image/png");
        },
        [getImageSegmenter],
    );

    // Pemrosesan kamera live menggunakan VIDEO.
    useEffect(() => {
        const canvas = canvasRef.current;
        const ctx = canvas?.getContext("2d");

        if (!cameraOpen || !enabled) {
            setReady(false);
            setLoading(false);

            if (canvas && ctx) {
                ctx.clearRect(0, 0, canvas.width, canvas.height);
            }

            return;
        }

        let cancelled = false;
        let animationFrame = 0;
        let lastVideoTime = -1;
        let lastProcessedAt = 0;

        const processingCanvas = document.createElement("canvas");
        const processingCtx = processingCanvas.getContext("2d");

        const MAX_PROCESSING_WIDTH = 640;
        const MAX_PROCESSING_HEIGHT = 360;
        const TARGET_FPS = 15;
        const FRAME_INTERVAL = 1000 / TARGET_FPS;

        const initialize = async () => {
            setLoading(true);
            setReady(false);
            setError("");

            try {
                const vision = await FilesetResolver.forVisionTasks(
                    WASM_PATH,
                );

                if (cancelled) return;

                const segmenter = await ImageSegmenter.createFromOptions(
                    vision,
                    {
                        baseOptions: {
                            modelAssetPath: MODEL_PATH,
                            delegate: "CPU",
                        },
                        runningMode: "VIDEO",
                        outputCategoryMask: true,
                        outputConfidenceMasks: true,
                    },
                );

                if (cancelled) {
                    segmenter.close();
                    return;
                }

                segmenterRef.current = segmenter;

                if (!canvas || !ctx) {
                    throw new Error(
                        "Unable to initialize camera canvas.",
                    );
                }

                const maskCanvas = document.createElement("canvas");
                const maskCtx = maskCanvas.getContext("2d");

                if (!maskCtx) {
                    throw new Error(
                        "Unable to initialize mask canvas.",
                    );
                }

                setReady(true);
                setLoading(false);

                const processFrame = () => {
                    if (cancelled) return;

                    const video = videoRef.current;

                    if (
                        !video ||
                        video.readyState <
                            HTMLMediaElement.HAVE_CURRENT_DATA ||
                        video.videoWidth === 0 ||
                        video.videoHeight === 0
                    ) {
                        animationFrame = requestAnimationFrame(processFrame);
                        return;
                    }

                    const now = performance.now();

                    if (
                        video.currentTime !== lastVideoTime &&
                        now - lastProcessedAt >= FRAME_INTERVAL
                    ) {
                        lastVideoTime = video.currentTime;
                        lastProcessedAt = now;

                        const width = video.videoWidth;
                        const height = video.videoHeight;

                        if (!processingCtx) {
                            throw new Error(
                                "Unable to initialize processing canvas.",
                            );
                        }

                        const scale = Math.min(
                            MAX_PROCESSING_WIDTH / width,
                            MAX_PROCESSING_HEIGHT / height,
                            1,
                        );

                        const processingWidth = Math.round(width * scale);
                        const processingHeight = Math.round(height * scale);

                        processingCanvas.width = processingWidth;
                        processingCanvas.height = processingHeight;

                        processingCtx.drawImage(
                            video,
                            0,
                            0,
                            processingWidth,
                            processingHeight,
                        );

                        if (
                            canvas.width !== width ||
                            canvas.height !== height
                        ) {
                            canvas.width = width;
                            canvas.height = height;
                        }

                        try {
                            segmenter.segmentForVideo(
                                processingCanvas,
                                now,
                                (result) => {
                                    if (cancelled) return;

                                    const foregroundMask = getForegroundMask(
                                        result,
                                    );

                                    if (!foregroundMask) {
                                        ctx.clearRect(
                                            0,
                                            0,
                                            width,
                                            height,
                                        );

                                        ctx.drawImage(
                                            video,
                                            0,
                                            0,
                                            width,
                                            height,
                                        );

                                        return;
                                    }

                                    const {
                                        data: maskData,
                                        width: maskWidth,
                                        height: maskHeight,
                                    } = foregroundMask;

                                    if (
                                        maskCanvas.width !== maskWidth ||
                                        maskCanvas.height !== maskHeight
                                    ) {
                                        maskCanvas.width = maskWidth;
                                        maskCanvas.height = maskHeight;
                                    }

                                    const {
                                        imageData,
                                        personPixels,
                                    } = createMaskImageData(
                                        maskData,
                                        maskWidth,
                                        maskHeight,
                                    );

                                    if (
                                        personPixels <
                                            maskData.length * 0.005
                                    ) {
                                        ctx.clearRect(
                                            0,
                                            0,
                                            width,
                                            height,
                                        );

                                        ctx.drawImage(
                                            video,
                                            0,
                                            0,
                                            width,
                                            height,
                                        );

                                        return;
                                    }

                                    maskCtx.putImageData(
                                        imageData,
                                        0,
                                        0,
                                    );

                                    ctx.clearRect(
                                        0,
                                        0,
                                        width,
                                        height,
                                    );

                                    ctx.globalCompositeOperation =
                                        "source-over";

                                    ctx.drawImage(
                                        video,
                                        0,
                                        0,
                                        width,
                                        height,
                                    );

                                    ctx.globalCompositeOperation =
                                        "destination-in";

                                    ctx.drawImage(
                                        maskCanvas,
                                        0,
                                        0,
                                        width,
                                        height,
                                    );

                                    ctx.globalCompositeOperation =
                                        "source-over";
                                },
                            );
                        } catch (frameError) {
                            console.error(
                                "Background processing error:",
                                frameError,
                            );

                            ctx.globalCompositeOperation = "source-over";

                            ctx.clearRect(
                                0,
                                0,
                                width,
                                height,
                            );

                            ctx.drawImage(
                                video,
                                0,
                                0,
                                width,
                                height,
                            );
                        }
                    }

                    animationFrame = requestAnimationFrame(processFrame);
                };

                processFrame();
            } catch (err) {
                console.error(
                    "Background removal initialization error:",
                    err,
                );

                if (!cancelled) {
                    setError(
                        "Unable to initialize background removal.",
                    );

                    setLoading(false);
                    setReady(false);
                }
            }
        };

        initialize();

        return () => {
            cancelled = true;

            cancelAnimationFrame(animationFrame);

            segmenterRef.current?.close();
            segmenterRef.current = null;
        };
    }, [cameraOpen, enabled, videoRef]);

    // Tutup segmenter foto saat hook dilepas.
    useEffect(() => {
        return () => {
            imageSegmenterRef.current?.close();
            imageSegmenterRef.current = null;
            imageSegmenterPromiseRef.current = null;
        };
    }, []);

    return {
        canvasRef,
        loading,
        ready,
        error,
        removeBackgroundFromImage,
    };
}
