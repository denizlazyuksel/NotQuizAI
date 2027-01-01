/**
 * Prepares a photo for /api/extract-image: phone photos are 3-12 MB, far over the
 * serverless request-body limit, so the image is downscaled and re-encoded as a
 * JPEG data URL in the browser before it is uploaded.
 */

/** Longest edge in pixels after downscaling — enough for handwriting to stay legible. */
const MAX_EDGE = 2200;
/** Keep the data URL comfortably under the server's 4,000,000-character limit. */
const MAX_DATA_URL_CHARS = 3_600_000;

interface Decoded {
  source: CanvasImageSource;
  width: number;
  height: number;
  release: () => void;
}

async function decode(file: Blob): Promise<Decoded> {
  if (typeof createImageBitmap === "function") {
    try {
      // "from-image" applies the EXIF rotation that phone cameras store.
      const bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
      return { source: bitmap, width: bitmap.width, height: bitmap.height, release: () => bitmap.close() };
    } catch {
      // fall through to <img> decoding
    }
  }
  const url = URL.createObjectURL(file);
  try {
    const img = new Image();
    img.decoding = "async";
    await new Promise<void>((resolve, reject) => {
      img.onload = () => resolve();
      img.onerror = () => reject(new Error("image could not be decoded"));
      img.src = url;
    });
    return { source: img, width: img.naturalWidth, height: img.naturalHeight, release: () => URL.revokeObjectURL(url) };
  } catch (e) {
    URL.revokeObjectURL(url);
    throw e;
  }
}

/** Decodes any image the browser can read and returns a size-limited JPEG data URL. */
export async function imageFileToJpegDataUrl(file: Blob): Promise<string> {
  const decoded = await decode(file);
  try {
    if (!decoded.width || !decoded.height) throw new Error("image has no size");
    let scale = Math.min(1, MAX_EDGE / Math.max(decoded.width, decoded.height));
    let quality = 0.85;

    for (let attempt = 0; attempt < 5; attempt++) {
      const canvas = document.createElement("canvas");
      canvas.width = Math.max(1, Math.round(decoded.width * scale));
      canvas.height = Math.max(1, Math.round(decoded.height * scale));
      const ctx = canvas.getContext("2d");
      if (!ctx) throw new Error("canvas is not available");
      ctx.fillStyle = "#ffffff"; // transparent PNG/WebP areas become white, not black
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(decoded.source, 0, 0, canvas.width, canvas.height);
      const dataUrl = canvas.toDataURL("image/jpeg", quality);
      if (!dataUrl.startsWith("data:image/jpeg;base64,")) throw new Error("JPEG encoding failed");
      if (dataUrl.length <= MAX_DATA_URL_CHARS) return dataUrl;
      scale *= 0.8;
      quality = Math.max(0.6, quality - 0.08);
    }
    throw new Error("image could not be reduced enough");
  } finally {
    decoded.release();
  }
}
