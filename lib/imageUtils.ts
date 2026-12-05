export interface CompressedImageResult {
  base64: string;
  mimeType: "image/jpeg";
  sizeKb: number;
  width: number;
  height: number;
  previewDataUrl: string;
}

const MAX_IMAGE_WIDTH = 1024;
const JPEG_QUALITY = 0.75;

function encodeCanvasToJpeg(
  canvas: HTMLCanvasElement,
  width: number,
  height: number
): CompressedImageResult {
  const dataUrl = canvas.toDataURL("image/jpeg", JPEG_QUALITY);
  const commaIdx = dataUrl.indexOf(",");
  const base64 = commaIdx !== -1 ? dataUrl.slice(commaIdx + 1) : dataUrl;
  const sizeKb = Math.max(1, Math.round((base64.length * 3) / 4 / 1024));

  return {
    base64,
    mimeType: "image/jpeg",
    sizeKb,
    width,
    height,
    previewDataUrl: dataUrl,
  };
}

function getScaledDimensions(
  naturalWidth: number,
  naturalHeight: number
): { width: number; height: number } {
  if (naturalWidth <= MAX_IMAGE_WIDTH) {
    return { width: naturalWidth, height: naturalHeight };
  }
  const ratio = MAX_IMAGE_WIDTH / naturalWidth;
  return {
    width: MAX_IMAGE_WIDTH,
    height: Math.max(1, Math.round(naturalHeight * ratio)),
  };
}

/**
 * Compresses an uploaded/fetched image Blob or File on an HTML5 Canvas
 * to <=1024px width at JPEG quality 0.75 and returns base64 + size telemetry.
 */
export async function compressImageToBase64(
  fileOrBlob: Blob | File
): Promise<CompressedImageResult> {
  const objectUrl = URL.createObjectURL(fileOrBlob);

  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const element = new Image();
      element.onload = () => resolve(element);
      element.onerror = () =>
        reject(new Error("Could not decode image for compression."));
      element.src = objectUrl;
    });

    const { width, height } = getScaledDimensions(
      img.naturalWidth || img.width,
      img.naturalHeight || img.height
    );

    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;

    const ctx = canvas.getContext("2d");
    if (!ctx) {
      throw new Error("Canvas 2D context is unavailable.");
    }

    ctx.drawImage(img, 0, 0, width, height);
    return encodeCanvasToJpeg(canvas, width, height);
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

/**
 * Captures the active frame from a live HTMLVideoElement and compresses it
 * using the exact same <=1024px / 0.75 JPEG pipeline.
 */
export function captureVideoFrameToBase64(
  video: HTMLVideoElement
): CompressedImageResult {
  const srcWidth = video.videoWidth || 1024;
  const srcHeight = video.videoHeight || 768;
  const { width, height } = getScaledDimensions(srcWidth, srcHeight);

  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;

  const ctx = canvas.getContext("2d");
  if (!ctx) {
    throw new Error("Canvas 2D context is unavailable.");
  }

  ctx.drawImage(video, 0, 0, width, height);
  return encodeCanvasToJpeg(canvas, width, height);
}
