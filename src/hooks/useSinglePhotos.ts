import { useCallback, useState } from "react";

export const SINGLE_LAYOUT_OPTIONS = [
    { totalSlots: 2, columns: 1, rows: 2, label: "2 Photos · 1 × 2" },
    { totalSlots: 3, columns: 1, rows: 3, label: "3 Photos · 1 × 3" },
    { totalSlots: 4, columns: 1, rows: 4, label: "4 Photos · 1 × 4" },
    { totalSlots: 4, columns: 2, rows: 2, label: "4 Photos · 2 × 2" },
    { totalSlots: 6, columns: 2, rows: 3, label: "6 Photos · 2 × 3" },
    { totalSlots: 8, columns: 2, rows: 4, label: "8 Photos · 2 × 4" },
] as const;

export function useSinglePhotos(initialSlots = 4) {
    const initialLayout = SINGLE_LAYOUT_OPTIONS.find(
        (option) => option.totalSlots === initialSlots,
    ) ?? SINGLE_LAYOUT_OPTIONS[2];

    const [selectedLayout, setSelectedLayout] = useState<
        (typeof SINGLE_LAYOUT_OPTIONS)[number]
    >(initialLayout);

    const [photos, setPhotos] = useState<(string | null)[]>(
        () => Array.from({ length: initialLayout.totalSlots }, () => null),
    );

    const [originalPhotos, setOriginalPhotos] = useState<(string | null)[]>(
        () => Array.from({ length: initialLayout.totalSlots }, () => null),
    );

    // Menyimpan hasil pemisahan subjek dengan background transparan.
    const [foregroundPhotos, setForegroundPhotos] = useState<
        (string | null)[]
    >(
        () => Array.from({ length: initialLayout.totalSlots }, () => null),
    );

    const [activeSlot, setActiveSlot] = useState(0);

    const totalSlots = selectedLayout.totalSlots;
    const columns = selectedLayout.columns;
    const rows = selectedLayout.rows;

    const findNextEmptySlot = useCallback(
        (items: (string | null)[]) => {
            const index = items.findIndex((photo) => photo === null);

            // Jika semua slot sudah terisi, jangan kembali ke Slot 1.
            return index === -1 ? items.length : index;
        },
        [],
    );

    const addPhoto = useCallback(
        (
            image: string,
            originalImage: string = image,
            foregroundImage: string | null = null,
        ) => {
            if (activeSlot < 0 || activeSlot >= totalSlots) return;

            const nextPhotos = [...photos];
            nextPhotos[activeSlot] = image;

            setPhotos(nextPhotos);

            const nextOriginals = [...originalPhotos];
            nextOriginals[activeSlot] = originalImage;

            setOriginalPhotos(nextOriginals);

            const nextForegrounds = [...foregroundPhotos];
            nextForegrounds[activeSlot] = foregroundImage;

            setForegroundPhotos(nextForegrounds);

            setActiveSlot(findNextEmptySlot(nextPhotos));
        },
        [
            activeSlot,
            totalSlots,
            photos,
            originalPhotos,
            foregroundPhotos,
            findNextEmptySlot,
        ],
    );

    const addPhotos = useCallback(
        (
            images: string[],
            originals: string[] = images,
            foregrounds: (string | null)[] = [],
        ) => {
            const nextPhotos = [...photos];
            const nextOriginals = [...originalPhotos];
            const nextForegrounds = [...foregroundPhotos];

            images.forEach((image, index) => {
                const targetIndex = activeSlot + index;

                if (targetIndex < totalSlots) {
                    nextPhotos[targetIndex] = image;
                    nextOriginals[targetIndex] = originals[index] ?? image;
                    nextForegrounds[targetIndex] = foregrounds[index] ?? null;
                }
            });

            setPhotos(nextPhotos);
            setOriginalPhotos(nextOriginals);
            setForegroundPhotos(nextForegrounds);
            setActiveSlot(findNextEmptySlot(nextPhotos));
        },
        [
            activeSlot,
            totalSlots,
            photos,
            originalPhotos,
            foregroundPhotos,
            findNextEmptySlot,
        ],
    );

    const updatePhoto = useCallback(
        (index: number, image: string) => {
            setPhotos((current) => {
                const next = [...current];

                if (index >= 0 && index < next.length) {
                    next[index] = image;
                }

                return next;
            });
        },
        [],
    );

    const updateForegroundPhoto = useCallback(
        (index: number, image: string | null) => {
            setForegroundPhotos((current) => {
                const next = [...current];

                if (index >= 0 && index < next.length) {
                    next[index] = image;
                }

                return next;
            });
        },
        [],
    );

    const restoreOriginalPhoto = useCallback(
        (index: number) => {
            if (index < 0 || index >= originalPhotos.length) return;

            const original = originalPhotos[index];

            if (!original) return;

            setPhotos((current) => {
                const next = [...current];
                next[index] = original;
                return next;
            });

            setForegroundPhotos((current) => {
                const next = [...current];
                next[index] = null;
                return next;
            });
        },
        [originalPhotos],
    );

    const removePhoto = useCallback((index: number) => {
        if (index < 0 || index >= totalSlots) return;

        setPhotos((current) => {
            const next = [...current];
            next[index] = null;
            return next;
        });

        setOriginalPhotos((current) => {
            const next = [...current];
            next[index] = null;
            return next;
        });

        setForegroundPhotos((current) => {
            const next = [...current];
            next[index] = null;
            return next;
        });

        setActiveSlot(index);
    }, [totalSlots]);

    const changePhotoLayout = useCallback(
        (layoutIndex: number) => {
            const nextLayout = SINGLE_LAYOUT_OPTIONS[layoutIndex];

            if (!nextLayout) return;

            setSelectedLayout(nextLayout);

            setPhotos((current) =>
                Array.from(
                    { length: nextLayout.totalSlots },
                    (_, index) => current[index] ?? null,
                )
            );

            setOriginalPhotos((current) =>
                Array.from(
                    { length: nextLayout.totalSlots },
                    (_, index) => current[index] ?? null,
                )
            );

            setForegroundPhotos((current) =>
                Array.from(
                    { length: nextLayout.totalSlots },
                    (_, index) => current[index] ?? null,
                )
            );

            setActiveSlot(0);
        },
        [],
    );

    const clearPhotos = useCallback(() => {
        setPhotos(Array.from({ length: totalSlots }, () => null));
        setOriginalPhotos(Array.from({ length: totalSlots }, () => null));
        setForegroundPhotos(Array.from({ length: totalSlots }, () => null));
        setActiveSlot(0);
    }, [totalSlots]);

    const restorePhotos = useCallback(
        (
            layoutIndex: number,
            restoredPhotos: (string | null)[],
            restoredOriginalPhotos: (string | null)[],
            restoredForegroundPhotos: (string | null)[],
            restoredActiveSlot: number,
        ) => {
            const layout = SINGLE_LAYOUT_OPTIONS[layoutIndex];

            if (!layout) return;

            setSelectedLayout(layout);

            setPhotos(
                Array.from(
                    { length: layout.totalSlots },
                    (_, index) => restoredPhotos[index] ?? null,
                ),
            );

            setOriginalPhotos(
                Array.from(
                    { length: layout.totalSlots },
                    (_, index) => restoredOriginalPhotos[index] ?? null,
                ),
            );

            setForegroundPhotos(
                Array.from(
                    { length: layout.totalSlots },
                    (_, index) => restoredForegroundPhotos[index] ?? null,
                ),
            );

            const firstEmptySlot = restoredPhotos
                .slice(0, layout.totalSlots)
                .findIndex((photo) => photo === null);

            setActiveSlot(
                restoredActiveSlot >= 0 &&
                    restoredActiveSlot < layout.totalSlots
                    ? restoredActiveSlot
                    : firstEmptySlot === -1
                    ? 0
                    : firstEmptySlot,
            );
        },
        [],
    );

    const completedPhotos = photos.filter(
        (photo) => photo !== null,
    ).length;

    const allPhotosReady = completedPhotos === totalSlots &&
        photos.length === totalSlots;

    return {
        totalSlots,
        columns,
        rows,
        selectedLayout,
        selectedLayoutIndex: SINGLE_LAYOUT_OPTIONS.indexOf(selectedLayout),

        photos,
        setPhotos,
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
        restoreOriginalPhoto,
        removePhoto,
        changePhotoLayout,
        clearPhotos,
        restorePhotos,

        layoutOptions: SINGLE_LAYOUT_OPTIONS,
    };
}
