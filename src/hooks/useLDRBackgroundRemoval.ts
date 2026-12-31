import { useCallback, useRef, useState } from "react";

import { FilesetResolver, ImageSegmenter } from "@mediapipe/tasks-vision";

const WASM_PATH = "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision/wasm";

const MODEL_PATH =
    "https://storage.googleapis.com/mediapipe-models/image_segmenter/selfie_multiclass_256x256/float32/latest/selfie_multiclass_256x256.tflite";

const MASK_THRESHOLD = 0.35;
const MASK_RANGE = 0.55;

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

export function useLDRBackgroundRemoval() {
    const segmenterRef = useRef<ImageSegmenter | null>(null);

    const segmenterPromiseRef = useRef<Promise<ImageSegmenter> | null>(null);

    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");

    const getImageSegmenter = useCallback(async () => {
        if (segmenterRef.current) {
            return segmenterRef.current;
        }

        if (!segmenterPromiseRef.current) {
            segmenterPromiseRef.current = (async () => {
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

                segmenterRef.current = segmenter;

                return segmenter;
            })();
        }

        try {
            return await segmenterPromiseRef.current;
        } catch (err) {
            segmenterPromiseRef.current = null;
            throw err;
        }
    }, []);

    const removeBackground = useCallback(
        async (imageUrl: string): Promise<Blob> => {
            setLoading(true);
            setError("");

            try {
                const image = new Image();

                await new Promise<void>((resolve, reject) => {
                    image.onload = () => resolve();

                    image.onerror = () => {
                        reject(
                            new Error(
                                "Unable to load the selected photo.",
                            ),
                        );
                    };

                    image.crossOrigin = "anonymous";
                    image.src = imageUrl;
                });

                const width = image.naturalWidth;
                const height = image.naturalHeight;

                if (!width || !height) {
                    throw new Error(
                        "Invalid image dimensions.",
                    );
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

                const {
                    imageData: maskImageData,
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
                    throw new Error(
                        "No clear subject was detected in this photo.",
                    );
                }

                const outputCanvas = document.createElement("canvas");

                outputCanvas.width = width;
                outputCanvas.height = height;

                const outputCtx = outputCanvas.getContext("2d");

                if (!outputCtx) {
                    throw new Error(
                        "Unable to create output canvas.",
                    );
                }

                const maskCanvas = document.createElement("canvas");

                maskCanvas.width = maskWidth;
                maskCanvas.height = maskHeight;

                const maskCtx = maskCanvas.getContext("2d");

                if (!maskCtx) {
                    throw new Error(
                        "Unable to create mask canvas.",
                    );
                }

                maskCtx.putImageData(
                    maskImageData,
                    0,
                    0,
                );

                refineMask(maskCanvas);

                outputCtx.drawImage(
                    image,
                    0,
                    0,
                    width,
                    height,
                );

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

                return await new Promise<Blob>(
                    (resolve, reject) => {
                        outputCanvas.toBlob(
                            (blob) => {
                                if (!blob) {
                                    reject(
                                        new Error(
                                            "Failed to generate transparent PNG.",
                                        ),
                                    );

                                    return;
                                }

                                resolve(blob);
                            },
                            "image/png",
                        );
                    },
                );
            } catch (err) {
                const message = err instanceof Error
                    ? err.message
                    : "Background removal failed.";

                setError(message);

                throw err;
            } finally {
                setLoading(false);
            }
        },
        [getImageSegmenter],
    );

    const dispose = useCallback(() => {
        segmenterRef.current?.close();
        segmenterRef.current = null;
        segmenterPromiseRef.current = null;
    }, []);

    return {
        loading,
        error,
        removeBackground,
        dispose,
    };
}
