
import type { ChangeEvent, RefObject } from "react";

import {
    Camera,
    ImagePlus,
    X,
    Sparkles,
    Aperture,
} from "lucide-react";

interface SingleCameraPanelProps {
    videoRef: RefObject<HTMLVideoElement | null>;
    canvasRef: RefObject<HTMLCanvasElement | null>;
    cameraOpen: boolean;
    backgroundReady: boolean;
    backgroundLoading: boolean;
    onStartCamera: () => void;
    onStopCamera: () => void;
    onCapture: () => void | Promise<void>;
    onUpload: (event: ChangeEvent<HTMLInputElement>) => void;
    fileInputRef: RefObject<HTMLInputElement | null>;
}

export function SingleCameraPanel({
    videoRef,
    canvasRef,
    cameraOpen,
    backgroundReady,
    backgroundLoading,
    onStartCamera,
    onStopCamera,
    onCapture,
    onUpload,
    fileInputRef,
}: SingleCameraPanelProps) {
    return (
        <section className="space-y-4">
            {/* Panel heading */}
            <div className="flex items-end justify-between border-b border-parchment pb-3">
                <div>
                    <p className="mb-1 font-mono text-[9px] uppercase tracking-[0.2em] text-tomato">
                        Camera station / 01
                    </p>
                    <h3 className="font-serif text-2xl text-charcoal">
                        Behind the camera
                    </h3>
                </div>

                <div className="flex items-center gap-2 font-mono text-[9px] uppercase tracking-wider text-stone">
                    <span
                        className={`h-2 w-2 rounded-full ${
                            cameraOpen ? "bg-film-green" : "bg-stone/50"
                        }`}
                    />
                    {cameraOpen ? "LIVE" : "STANDBY"}
                </div>
            </div>

            {/* Camera viewfinder */}
            <div className="border border-charcoal bg-charcoal p-2">
                <div className="relative aspect-[4/3] overflow-hidden bg-[#37322B]">
                    {cameraOpen ? (
                        <>
                            <video
                                ref={videoRef}
                                autoPlay
                                muted
                                playsInline
                                className={`absolute inset-0 h-full w-full -scale-x-100 object-cover ${
                                    backgroundReady ? "invisible" : ""
                                }`}
                            />

                            <canvas
                                ref={canvasRef}
                                className={`absolute inset-0 h-full w-full -scale-x-100 object-cover ${
                                    backgroundReady ? "" : "invisible"
                                }`}
                            />

                            {/* Viewfinder decoration */}
                            <div className="pointer-events-none absolute inset-3 border border-white/20">
                                <span className="absolute left-0 top-0 h-4 w-4 border-l-2 border-t-2 border-analog-yellow" />
                                <span className="absolute right-0 top-0 h-4 w-4 border-r-2 border-t-2 border-analog-yellow" />
                                <span className="absolute bottom-0 left-0 h-4 w-4 border-b-2 border-l-2 border-analog-yellow" />
                                <span className="absolute bottom-0 right-0 h-4 w-4 border-b-2 border-r-2 border-analog-yellow" />

                                <span className="absolute left-1/2 top-1/2 h-5 w-5 -translate-x-1/2 -translate-y-1/2 rounded-full border border-white/50" />
                            </div>

                            {/* AI status */}
                            {(backgroundLoading || backgroundReady) && (
                                <div className="absolute left-3 top-3 flex items-center gap-2 border border-white/20 bg-charcoal/85 px-3 py-2 font-mono text-[8px] uppercase tracking-wider text-ivory">
                                    <Sparkles
                                        size={12}
                                        className="text-analog-yellow"
                                    />
                                    {backgroundLoading
                                        ? "Preparing AI"
                                        : "AI Background Active"}
                                </div>
                            )}

                            {/* Capture shutter */}
                            <div className="absolute bottom-4 left-0 right-0 flex justify-center">
                                <button
                                    onClick={onCapture}
                                    className="flex h-16 w-16 items-center justify-center rounded-full border-[5px] border-ivory bg-tomato text-ivory shadow-[0_3px_12px_rgba(0,0,0,0.35)] transition duration-200 hover:scale-105 hover:bg-burgundy active:scale-95"
                                    aria-label="Capture photo"
                                >
                                    <Camera size={23} />
                                </button>
                            </div>
                        </>
                    ) : (
                        <div className="relative flex h-full flex-col items-center justify-center gap-4 text-ivory/60">
                            <div className="flex h-16 w-16 items-center justify-center rounded-full border border-ivory/20">
                                <Aperture
                                    size={34}
                                    strokeWidth={1}
                                    className="text-analog-yellow"
                                />
                            </div>

                            <div className="text-center">
                                <p className="font-mono text-[9px] uppercase tracking-[0.2em]">
                                    Camera preview
                                </p>
                                <p className="mt-1 font-mono text-[8px] uppercase tracking-wider text-ivory/35">
                                    Ready when you are
                                </p>
                            </div>

                            <span className="absolute bottom-3 right-3 font-mono text-[8px] text-ivory/30">
                                JB / 001
                            </span>
                        </div>
                    )}
                </div>

                {/* Camera metadata */}
                <div className="flex items-center justify-between px-1 pt-3 font-mono text-[8px] uppercase tracking-wider text-ivory/50">
                    <span>JAÉBOOTH / CAMERA UNIT</span>
                    <span className="text-analog-yellow">35MM · LIVE</span>
                </div>
            </div>

            {/* Camera actions */}
            <div className="grid grid-cols-2 gap-2">
                {cameraOpen ? (
                    <button
                        onClick={onStopCamera}
                        className="flex min-h-12 items-center justify-center gap-2 border border-parchment bg-cream px-3 py-3 font-mono text-[9px] uppercase tracking-wider text-charcoal transition hover:border-tomato hover:text-tomato"
                    >
                        <X size={15} />
                        Close camera
                    </button>
                ) : (
                    <button
                        onClick={onStartCamera}
                        className="flex min-h-12 items-center justify-center gap-2 bg-tomato px-3 py-3 font-mono text-[9px] uppercase tracking-wider text-ivory transition hover:bg-burgundy"
                    >
                        <Camera size={15} />
                        Open camera
                    </button>
                )}

                <button
                    onClick={() => fileInputRef.current?.click()}
                    className="flex min-h-12 items-center justify-center gap-2 border border-parchment bg-cream px-3 py-3 font-mono text-[9px] uppercase tracking-wider text-charcoal transition hover:border-tomato hover:text-tomato"
                >
                    <ImagePlus size={15} />
                    Upload photos
                </button>

                <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*"
                    multiple
                    className="hidden"
                    onChange={onUpload}
                />
            </div>

            {/* Instruction */}
            <div className="border-l-2 border-analog-yellow bg-cream px-3 py-3">
                <p className="text-xs leading-5 text-charcoal-muted">
                    Select a photo slot first, then capture or upload an image.
                    You can replace any photo whenever you like.
                </p>
            </div>
        </section>
    );
}
