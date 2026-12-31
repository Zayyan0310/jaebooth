const svgImageCache = new Map<string, Promise<HTMLImageElement>>();

export function loadThemeSvg(
    svg: string,
): Promise<HTMLImageElement> {
    const cached = svgImageCache.get(svg);

    if (cached) {
        return cached;
    }

    const imagePromise = new Promise<HTMLImageElement>(
        (resolve, reject) => {
            const image = new Image();

            const blob = new Blob([svg], {
                type: "image/svg+xml;charset=utf-8",
            });

            const objectUrl = URL.createObjectURL(blob);

            image.onload = () => {
                URL.revokeObjectURL(objectUrl);
                resolve(image);
            };

            image.onerror = () => {
                URL.revokeObjectURL(objectUrl);
                svgImageCache.delete(svg);
                reject(
                    new Error("Failed to load JAÉBOOTH theme SVG"),
                );
            };

            image.src = objectUrl;
        },
    );

    svgImageCache.set(svg, imagePromise);

    return imagePromise;
}

export async function drawThemeSvg(
    ctx: CanvasRenderingContext2D,
    svg: string,
    x: number,
    y: number,
    width: number,
    height: number,
): Promise<void> {
    const image = await loadThemeSvg(svg);

    ctx.drawImage(image, x, y, width, height);
}

export function drawPaperTexture(
    ctx: CanvasRenderingContext2D,
    width: number,
    height: number,
    scale: number,
): void {
    ctx.save();

    // Subtle paper grain.
    for (let i = 0; i < 1100; i++) {
        const x = ((i * 7919) % 10007) / 10007 * width;
        const y = ((i * 6271) % 9973) / 9973 * height;

        const size = (i % 3 === 0 ? 0.65 : 0.35) * scale;
        const opacity = i % 5 === 0 ? 0.075 : 0.035;

        ctx.fillStyle = `rgba(41, 37, 31, ${opacity})`;
        ctx.fillRect(x, y, size, size);
    }

    // Fine paper fibers.
    ctx.strokeStyle = "rgba(120, 110, 98, 0.055)";
    ctx.lineWidth = 0.45 * scale;

    for (let i = 0; i < 150; i++) {
        const x = ((i * 3571) % 9967) / 9967 * width;
        const y = ((i * 4729) % 9941) / 9941 * height;
        const length = (3 + (i % 8)) * scale;

        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(
            x + length,
            y + ((i % 3) - 1) * 0.7 * scale,
        );
        ctx.stroke();
    }

    ctx.restore();
}
