import inter from '@fontsource/inter/files/inter-latin-900-normal.woff2?inline';
import slab from '@fontsource/roboto-slab/files/roboto-slab-latin-900-normal.woff2?inline';
import { THUMB_W, THUMB_H } from './thumbnailDesign.js';

// Rasterise the live SVG preview: serialise it, load it as an image and paint it on a canvas.
// Photos are data URLs inside the same document, so the canvas is never tainted.
async function rasterizeThumbnail(svgElement, scale) {
    const svg = svgElement.cloneNode(true);
    const styles = document.createElementNS('http://www.w3.org/2000/svg', 'style');
    styles.textContent = `@font-face{font-family:Inter;font-weight:900;src:url(${inter}) format('woff2')}@font-face{font-family:'Roboto Slab';font-weight:900;src:url(${slab}) format('woff2')}`;
    svg.prepend(styles);
    svg.setAttribute('width', THUMB_W * scale);
    svg.setAttribute('height', THUMB_H * scale);
    const url = URL.createObjectURL(new Blob([new XMLSerializer().serializeToString(svg)], { type: 'image/svg+xml;charset=utf-8' }));
    try {
        const image = new Image();
        await new Promise((resolve, reject) => { image.onload = resolve; image.onerror = () => reject(new Error('The thumbnail could not be rasterised.')); image.src = url; });
        const canvas = document.createElement('canvas');
        canvas.width = THUMB_W * scale;
        canvas.height = THUMB_H * scale;
        canvas.getContext('2d').drawImage(image, 0, 0, canvas.width, canvas.height);
        return canvas;
    } finally {
        URL.revokeObjectURL(url);
    }
}

const encode = (canvas, mimeType, quality) => new Promise((resolve, reject) => {
    canvas.toBlob(blob => {
        if (!blob || blob.type !== mimeType) reject(new Error('Thumbnail encoding failed.'));
        else resolve(blob);
    }, mimeType, quality);
});

export async function renderThumbnailPng(svgElement, scale = 1) {
    return encode(await rasterizeThumbnail(svgElement, scale), 'image/png');
}

export async function renderThumbnailJpg(svgElement, startQuality = 0.95) {
    const canvas = await rasterizeThumbnail(svgElement, 1);
    const qualities = [0.95, 0.85, 0.75, 0.60, 0.45].filter((q) => q <= startQuality + 0.001);
    if (!qualities.length) qualities.push(0.45);
    for (const quality of qualities) {
        const blob = await encode(canvas, 'image/jpeg', quality);
        if (blob.size < 2_000_000) return blob;
    }
    throw new Error('The JPG exceeds 2 MB. Try a smaller photo.');
}
