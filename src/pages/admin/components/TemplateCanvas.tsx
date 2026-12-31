
import { useRef, useState } from "react";

import type {
    HybridPhotoFrame,
} from "../../../types/hybridTemplate";

interface TemplateCanvasProps {
    width: number;
    height: number;
    backgroundUrl: string | null;
    overlayUrl: string | null;
    photoFrames: HybridPhotoFrame[];
    onChange: (frames: HybridPhotoFrame[]) => void;
    onSelect?: (frame: HybridPhotoFrame | null) => void;
}

type DragMode = "move" | "resize" | "rotate";

interface DragState {
    id: string;
    mode: DragMode;
    startX: number;
    startY: number;
    originalX: number;
    originalY: number;
    originalWidth: number;
    originalHeight: number;
    originalRotation: number;
    startAngle: number;
}

export default function TemplateCanvas({
    width,
    height,
    backgroundUrl,
    overlayUrl,
    photoFrames,
    onChange,
    onSelect,
}: TemplateCanvasProps) {
    const canvasRef = useRef<HTMLDivElement>(null);
    const dragRef = useRef<DragState | null>(null);

    const [selectedId, setSelectedId] = useState<string | null>(null);

    function selectFrame(frame: HybridPhotoFrame | null) {
        setSelectedId(frame?.id ?? null);
        onSelect?.(frame);
    }

    function getCanvasPosition(event: React.PointerEvent) {
        const canvas = canvasRef.current;

        if (!canvas) return null;

        const rect = canvas.getBoundingClientRect();

        if (!rect.width || !rect.height) return null;

        return {
            x: (event.clientX - rect.left) * (width / rect.width),
            y: (event.clientY - rect.top) * (height / rect.height),
        };
    }

    function handlePointerDown(
        event: React.PointerEvent<HTMLDivElement>,
        frame: HybridPhotoFrame,
        mode: DragMode,
    ) {
        event.preventDefault();
        event.stopPropagation();

        const position = getCanvasPosition(event);
        const canvas = canvasRef.current;

        if (!position || !canvas) return;

        const centerX = frame.x + frame.width / 2;
        const centerY = frame.y + frame.height / 2;

        const startAngle = Math.atan2(
            position.y - centerY,
            position.x - centerX,
        );

        dragRef.current = {
            id: frame.id,
            mode,
            startX: position.x,
            startY: position.y,
            originalX: frame.x,
            originalY: frame.y,
            originalWidth: frame.width,
            originalHeight: frame.height,
            originalRotation: frame.rotation ?? 0,
            startAngle,
        };

        canvas.setPointerCapture(event.pointerId);
        selectFrame(frame);
    }

    function handlePointerMove(
        event: React.PointerEvent<HTMLDivElement>,
    ) {
        const drag = dragRef.current;
        const position = getCanvasPosition(event);

        if (!drag || !position) return;

        const deltaX = position.x - drag.startX;
        const deltaY = position.y - drag.startY;

        const updatedFrames = photoFrames.map((frame) => {
            if (frame.id !== drag.id) return frame;

            if (drag.mode === "rotate") {
                const centerX =
                    drag.originalX + drag.originalWidth / 2;

                const centerY =
                    drag.originalY + drag.originalHeight / 2;

                const currentAngle = Math.atan2(
                    position.y - centerY,
                    position.x - centerX,
                );

                let deltaAngle = currentAngle - drag.startAngle;

                if (deltaAngle > Math.PI) {
                    deltaAngle -= Math.PI * 2;
                } else if (deltaAngle < -Math.PI) {
                    deltaAngle += Math.PI * 2;
                }

                return {
                    ...frame,
                    rotation:
                        Math.round(
                            (
                                drag.originalRotation +
                                (deltaAngle * 180) / Math.PI
                            ) * 10,
                        ) / 10,
                };
            }

            if (drag.mode === "move") {
                return {
                    ...frame,
                    x: Math.round(
                        Math.max(
                            0,
                            Math.min(
                                width - frame.width,
                                drag.originalX + deltaX,
                            ),
                        ),
                    ),
                    y: Math.round(
                        Math.max(
                            0,
                            Math.min(
                                height - frame.height,
                                drag.originalY + deltaY,
                            ),
                        ),
                    ),
                };
            }

            return {
                ...frame,
                width: Math.round(
                    Math.max(
                        24,
                        Math.min(
                            width - drag.originalX,
                            drag.originalWidth + deltaX,
                        ),
                    ),
                ),
                height: Math.round(
                    Math.max(
                        24,
                        Math.min(
                            height - drag.originalY,
                            drag.originalHeight + deltaY,
                        ),
                    ),
                ),
            };
        });

        onChange(updatedFrames);
    }

    function handlePointerUp(
        event: React.PointerEvent<HTMLDivElement>,
    ) {
        dragRef.current = null;

        const canvas = canvasRef.current;

        if (canvas?.hasPointerCapture(event.pointerId)) {
            canvas.releasePointerCapture(event.pointerId);
        }
    }

    function addPhotoFrame() {
        const nextOrder =
            photoFrames.length > 0
                ? Math.max(...photoFrames.map((frame) => frame.order)) + 1
                : 1;

        const frameWidth = Math.round(width * 0.3);
        const frameHeight = Math.round(frameWidth * 0.75);

        const newFrame: HybridPhotoFrame = {
            id: crypto.randomUUID(),
            label: `PHOTO ${String(nextOrder).padStart(2, "0")}`,
            x: Math.round((width - frameWidth) / 2),
            y: Math.round((height - frameHeight) / 2),
            width: frameWidth,
            height: frameHeight,
            order: nextOrder,
            rotation: 0,
        };

        onChange([...photoFrames, newFrame]);
        selectFrame(newFrame);
    }

    function removeSelectedFrame() {
        if (!selectedId) return;

        onChange(
            photoFrames.filter((frame) => frame.id !== selectedId),
        );

        selectFrame(null);
    }

    return (
        <section className="min-w-0 border border-charcoal/15 bg-cream p-4 md:p-6">
            <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
                <div>
                    <p className="font-mono text-[10px] tracking-[0.2em] text-tomato">
                        VISUAL EDITOR / CANVAS
                    </p>

                    <h3 className="mt-1 font-display text-xl">
                        Template Workspace
                    </h3>

                    <p className="mt-1 font-mono text-[10px] text-charcoal-muted">
                        {width} × {height} PX
                    </p>
                </div>

                <div className="flex flex-wrap gap-2">
                    <button
                        type="button"
                        onClick={addPhotoFrame}
                        className="bg-charcoal px-4 py-2 font-mono text-[10px] tracking-wider text-ivory hover:bg-tomato"
                    >
                        + ADD PHOTO FRAME
                    </button>

                    <button
                        type="button"
                        disabled={!selectedId}
                        onClick={removeSelectedFrame}
                        className="border border-charcoal/20 px-4 py-2 font-mono text-[10px] tracking-wider hover:border-red-500 hover:text-red-600 disabled:cursor-not-allowed disabled:opacity-40"
                    >
                        DELETE FRAME
                    </button>
                </div>
            </div>

            <div className="overflow-auto bg-parchment p-3 md:p-6">
                <div
                    ref={canvasRef}
                    onPointerDown={(event) => {
                        if (event.target === event.currentTarget) {
                            selectFrame(null);
                        }
                    }}
                    onPointerMove={handlePointerMove}
                    onPointerUp={handlePointerUp}
                    onPointerCancel={handlePointerUp}
                    className="relative mx-auto overflow-hidden bg-ivory shadow-xl"
                    style={{
                        width: "100%",
                        maxWidth: "600px",
                        aspectRatio: `${width} / ${height}`,
                        touchAction: "none",
                        backgroundImage: backgroundUrl
                            ? `url("${backgroundUrl}")`
                            : undefined,
                        backgroundSize: "100% 100%",
                        backgroundPosition: "center",
                        backgroundRepeat: "no-repeat",
                    }}
                >
                    {!backgroundUrl && (
                        <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
                            <p className="font-mono text-[10px] tracking-widest text-charcoal/30">
                                TEMPLATE BACKGROUND
                            </p>
                        </div>
                    )}

                    {photoFrames.map((frame) => {
                        const isSelected = selectedId === frame.id;

                        return (
                            <div
                                key={frame.id}
                                onPointerDown={(event) =>
                                    handlePointerDown(event, frame, "move")
                                }
                                onClick={(event) => {
                                    event.stopPropagation();
                                    selectFrame(frame);
                                }}
                                className={`absolute z-10 flex cursor-move select-none items-center justify-center border-2 ${
                                    isSelected
                                        ? "border-tomato bg-dusty-blue/20"
                                        : "border-charcoal bg-dusty-blue/10"
                                }`}
                                style={{
                                    left: `${(frame.x / width) * 100}%`,
                                    top: `${(frame.y / height) * 100}%`,
                                    width: `${(frame.width / width) * 100}%`,
                                    height: `${(frame.height / height) * 100}%`,
                                    transform: `rotate(${frame.rotation ?? 0}deg)`,
                                }}
                            >
                                <div className="pointer-events-none text-center">
                                    <p className="font-mono text-[9px] font-bold tracking-widest text-charcoal">
                                        {frame.label}
                                    </p>

                                    <p className="mt-1 font-mono text-[8px] text-charcoal">
                                        {frame.width} × {frame.height}
                                    </p>
                                </div>

                                {isSelected && (
                                    <>
                                        <div
                                            onPointerDown={(event) =>
                                                handlePointerDown(
                                                    event,
                                                    frame,
                                                    "resize",
                                                )
                                            }
                                            className="absolute -bottom-2 -right-2 z-20 flex h-7 w-7 cursor-nwse-resize items-center justify-center rounded-sm border-2 border-white bg-tomato shadow-md"
                                            title="Drag to resize"
                                        >
                                            <span className="h-2 w-2 border-b-2 border-r-2 border-white" />
                                        </div>

                                        <div
                                            onPointerDown={(event) =>
                                                handlePointerDown(
                                                    event,
                                                    frame,
                                                    "rotate",
                                                )
                                            }
                                            className="absolute -top-10 left-1/2 z-30 flex -translate-x-1/2 cursor-grab flex-col items-center active:cursor-grabbing"
                                            title="Drag to rotate"
                                        >
                                            <div className="h-5 w-0.5 bg-tomato" />

                                            <div className="flex h-7 w-7 items-center justify-center rounded-full border-2 border-white bg-tomato text-sm text-white shadow-md">
                                                ↻
                                            </div>
                                        </div>
                                    </>
                                )}
                            </div>
                        );
                    })}

                    {overlayUrl && (
                        <img
                            src={overlayUrl}
                            alt="Template decorative overlay"
                            draggable={false}
                            className="pointer-events-none absolute inset-0 z-20 h-full w-full select-none object-fill"
                        />
                    )}
                </div>
            </div>

            <div className="mt-4 flex flex-wrap justify-between gap-2 font-mono text-[9px] tracking-wider text-charcoal-muted">
                <span>PHOTO FRAMES: {photoFrames.length}</span>

                <span>
                    {selectedId ? "FRAME SELECTED" : "NO FRAME SELECTED"}
                </span>
            </div>

            <p className="mt-3 text-[10px] leading-5 text-charcoal-muted">
                Drag a frame to move it. Drag the bottom-right handle
                to resize it. Drag the top handle to rotate it.
                Coordinates are stored in original canvas pixels.
            </p>
        </section>
    );
}
