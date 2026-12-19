/**
 * Client-side image compression and WebP conversion for low-storage uploads.
 */

export interface WebPCompressionOptions {
  /** Maximum width or height in pixels while preserving aspect ratio. */
  maxDimension?: number;
  /** WebP encoder quality from 0 to 1. */
  quality?: number;
}

const DEFAULT_MAX_DIMENSION = 1024;
const DEFAULT_QUALITY = 0.78;

function replaceExtensionWithWebP(filename: string): string {
  const base = filename.replace(/\.[^.]+$/, '') || 'product-image';
  return `${base}.webp`;
}

function loadImageElement(file: File): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const objectUrl = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(objectUrl);
      resolve(img);
    };
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error('Could not read the selected image file.'));
    };
    img.src = objectUrl;
  });
}

function canvasToWebPBlob(canvas: HTMLCanvasElement, quality: number): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (!blob) {
          reject(new Error('Browser failed to convert image to WebP.'));
          return;
        }
        resolve(blob);
      },
      'image/webp',
      quality
    );
  });
}

/**
 * Compresses and converts an image File to WebP format (max 1024px, quality 0.78 by default).
 * Always returns a File with `.webp` extension and `image/webp` MIME type.
 */
export async function compressImageToWebP(
  file: File,
  options: WebPCompressionOptions = {}
): Promise<File> {
  const maxDimension = options.maxDimension ?? DEFAULT_MAX_DIMENSION;
  const quality = options.quality ?? DEFAULT_QUALITY;

  const img = await loadImageElement(file);
  const srcWidth = img.naturalWidth || img.width;
  const srcHeight = img.naturalHeight || img.height;

  if (!srcWidth || !srcHeight) {
    throw new Error('Invalid image dimensions.');
  }

  let targetWidth = srcWidth;
  let targetHeight = srcHeight;
  if (srcWidth > maxDimension || srcHeight > maxDimension) {
    const ratio = Math.min(maxDimension / srcWidth, maxDimension / srcHeight);
    targetWidth = Math.max(1, Math.round(srcWidth * ratio));
    targetHeight = Math.max(1, Math.round(srcHeight * ratio));
  }

  const canvas = document.createElement('canvas');
  canvas.width = targetWidth;
  canvas.height = targetHeight;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Canvas 2D context is unavailable for WebP conversion.');
  }

  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(img, 0, 0, targetWidth, targetHeight);

  const blob = await canvasToWebPBlob(canvas, quality);
  return new File([blob], replaceExtensionWithWebP(file.name), {
    type: 'image/webp',
    lastModified: Date.now(),
  });
}

/**
 * Converts a Blob/File to a base64 Data URL (used for local demo mode previews).
 */
export function fileToDataUrl(file: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error('Failed to read image data.'));
    reader.readAsDataURL(file);
  });
}

