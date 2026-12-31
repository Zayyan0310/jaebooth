
import type { HybridPhotoFrame } from "../../../types/hybridTemplate";

interface PhotoFrameEditorProps {
    selectedFrame: HybridPhotoFrame | null;
    canvasWidth: number;
    canvasHeight: number;
    onChange: (frame: HybridPhotoFrame) => void;
}

export default function PhotoFrameEditor({
    selectedFrame,
    canvasWidth,
    canvasHeight,
    onChange,
}: PhotoFrameEditorProps) {
    function updateField(
        field: keyof HybridPhotoFrame,
        value: string | number,
    ) {
        if (!selectedFrame) return;

        let updatedFrame: HybridPhotoFrame = {
            ...selectedFrame,
            [field]: value,
        };

        if (field === "x") {
            const x = Math.max(
                0,
                Math.min(canvasWidth - updatedFrame.width, Number(value)),
            );

            updatedFrame.x = Math.round(x);
        }

        if (field === "y") {
            const y = Math.max(
                0,
                Math.min(canvasHeight - updatedFrame.height, Number(value)),
            );

            updatedFrame.y = Math.round(y);
        }

        if (field === "width") {
            updatedFrame.width = Math.round(
                Math.max(
                    24,
                    Math.min(
                        canvasWidth - updatedFrame.x,
                        Number(value),
                    ),
                ),
            );
        }

        if (field === "height") {
            updatedFrame.height = Math.round(
                Math.max(
                    24,
                    Math.min(
                        canvasHeight - updatedFrame.y,
                        Number(value),
                    ),
                ),
            );
        }

        if (field === "order") {
            updatedFrame.order = Math.max(1, Math.round(Number(value)));
        }

        if (field === "rotation") {
            updatedFrame.rotation = Math.max(
                -180,
                Math.min(180, Number(value)),
            );
        }

        if (field === "label") {
            updatedFrame.label = String(value);
        }

        onChange(updatedFrame);
    }

    function NumberField({
        label,
        field,
        value,
        min,
        max,
    }: {
        label: string;
        field: keyof HybridPhotoFrame;
        value: number;
        min?: number;
        max?: number;
    }) {
        return (
            <label className="block">
                <span className="mb-2 block font-mono text-[10px] tracking-widest text-charcoal-muted">
                    {label}
                </span>

                <input
                    type="number"
                    value={value}
                    min={min}
                    max={max}
                    onChange={(event) =>
                        updateField(field, Number(event.target.value))
                    }
                    className="w-full border border-charcoal/20 bg-ivory px-3 py-3 font-mono text-sm outline-none focus:border-tomato"
                />
            </label>
        );
    }

    if (!selectedFrame) {
        return (
            <section className="border border-charcoal/15 bg-cream p-6">
                <p className="font-mono text-[10px] tracking-[0.2em] text-tomato">
                    FRAME PROPERTIES
                </p>

                <div className="py-10 text-center">
                    <span className="text-3xl text-charcoal/20">▧</span>

                    <p className="mt-3 font-mono text-[10px] tracking-widest text-charcoal-muted">
                        SELECT A PHOTO FRAME
                    </p>

                    <p className="mt-2 text-xs text-charcoal-muted">
                        Select a frame on the canvas to edit its properties.
                    </p>
                </div>
            </section>
        );
    }

    return (
        <section className="border border-charcoal/15 bg-cream p-5">
            <div className="mb-6">
                <p className="font-mono text-[10px] tracking-[0.2em] text-tomato">
                    FRAME PROPERTIES / EDITOR
                </p>

                <h3 className="mt-1 font-display text-xl">
                    {selectedFrame.label}
                </h3>

                <p className="mt-1 font-mono text-[9px] text-charcoal-muted">
                    ID / {selectedFrame.id.slice(0, 8)}
                </p>
            </div>

            <div className="space-y-5">
                <label className="block">
                    <span className="mb-2 block font-mono text-[10px] tracking-widest text-charcoal-muted">
                        FRAME LABEL
                    </span>

                    <input
                        type="text"
                        value={selectedFrame.label}
                        onChange={(event) =>
                            updateField("label", event.target.value)
                        }
                        className="w-full border border-charcoal/20 bg-ivory px-3 py-3 text-sm outline-none focus:border-tomato"
                    />
                </label>

                <div>
                    <p className="mb-3 font-mono text-[10px] tracking-widest text-charcoal-muted">
                        POSITION / PIXELS
                    </p>

                    <div className="grid grid-cols-2 gap-3">
                        <NumberField
                            label="X POSITION"
                            field="x"
                            value={selectedFrame.x}
                            min={0}
                            max={canvasWidth - selectedFrame.width}
                        />

                        <NumberField
                            label="Y POSITION"
                            field="y"
                            value={selectedFrame.y}
                            min={0}
                            max={canvasHeight - selectedFrame.height}
                        />
                    </div>
                </div>

                <div>
                    <p className="mb-3 font-mono text-[10px] tracking-widest text-charcoal-muted">
                        DIMENSIONS / PIXELS
                    </p>

                    <div className="grid grid-cols-2 gap-3">
                        <NumberField
                            label="WIDTH"
                            field="width"
                            value={selectedFrame.width}
                            min={24}
                            max={canvasWidth - selectedFrame.x}
                        />

                        <NumberField
                            label="HEIGHT"
                            field="height"
                            value={selectedFrame.height}
                            min={24}
                            max={canvasHeight - selectedFrame.y}
                        />
                    </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                    <NumberField
                        label="ORDER"
                        field="order"
                        value={selectedFrame.order}
                        min={1}
                    />

                    <NumberField
                        label="ROTATION (DEG)"
                        field="rotation"
                        value={selectedFrame.rotation ?? 0}
                        min={-180}
                        max={180}
                    />
                </div>
            </div>

            <div className="mt-6 border-t border-charcoal/10 pt-4">
                <p className="font-mono text-[9px] leading-5 text-charcoal-muted">
                    CANVAS: {canvasWidth} × {canvasHeight} PX
                </p>

                <p className="font-mono text-[9px] leading-5 text-charcoal-muted">
                    FRAME: {selectedFrame.width} × {selectedFrame.height} PX
                </p>
            </div>
        </section>
    );
}
