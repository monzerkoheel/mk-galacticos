/**
 * dashboard/js/image-optimizer.js
 * ------------------------------------------------------------------
 * Client-side High-Fidelity Image Optimizer for MK Galácticos.
 *
 * Uses Multi-Step Bicubic Canvas Resampling with high smoothing quality.
 * Prevents browser-side downsampling aliasing/moiré artifacts by resizing
 * massive raw uploads (e.g. 2000px+, 4MB+) to crisp, production-grade Retina
 * dimensions (~1200px max) before uploading to the backend API.
 * ------------------------------------------------------------------
 */

const DEFAULT_OPTIONS = {
  maxWidth: 1200,
  maxHeight: 1500,
  quality: 0.92,
  outputType: "image/jpeg", // or "image/webp"
};

/**
 * Optimizes an image File. Returns a Promise resolving to a new, optimized File.
 * If the image is already small (< maxWidth and < maxHeight and < 350KB), returns original.
 *
 * @param {File} file
 * @param {typeof DEFAULT_OPTIONS} [options]
 * @returns {Promise<File>}
 */
export async function optimizeImage(file, options = {}) {
  const opts = { ...DEFAULT_OPTIONS, ...options };

  // Skip SVGs or non-image types
  if (!file || !file.type.startsWith("image/") || file.type === "image/svg+xml") {
    return file;
  }

  return new Promise((resolve) => {
    const reader = new FileReader();
    reader.onerror = () => resolve(file); // fallback on error
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => resolve(file);
      img.onload = () => {
        try {
          const { width, height } = img;

          // If image is already smaller than target bounds and reasonably sized, keep as is
          if (width <= opts.maxWidth && height <= opts.maxHeight && file.size < 400 * 1024) {
            return resolve(file);
          }

          // Compute proportional new dimensions
          let targetW = width;
          let targetH = height;
          const ratio = width / height;

          if (targetW > opts.maxWidth) {
            targetW = opts.maxWidth;
            targetH = Math.round(targetW / ratio);
          }
          if (targetH > opts.maxHeight) {
            targetH = opts.maxHeight;
            targetW = Math.round(targetH * ratio);
          }

          // Ensure even integers
          targetW = Math.max(1, Math.round(targetW));
          targetH = Math.max(1, Math.round(targetH));

          // Multi-step (halving) downsampling for maximum clarity without aliasing
          const canvas = multiStepResize(img, targetW, targetH);

          // Determine export mime type (preserve PNG for transparency if detected)
          const isPng = file.type === "image/png" && hasTransparency(canvas);
          const mimeType = isPng ? "image/png" : opts.outputType;

          canvas.toBlob(
            (blob) => {
              if (!blob || blob.size >= file.size) {
                // If optimized version is somehow larger or failed, return original
                return resolve(file);
              }
              const ext = isPng ? ".png" : mimeType === "image/webp" ? ".webp" : ".jpg";
              const newName = file.name.replace(/\.[^/.]+$/, "") + ext;
              const optimizedFile = new File([blob], newName, {
                type: mimeType,
                lastModified: Date.now(),
              });
              resolve(optimizedFile);
            },
            mimeType,
            opts.quality
          );
        } catch (err) {
          console.warn("[image-optimizer] Optimization fallback due to error:", err);
          resolve(file);
        }
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  });
}

/**
 * Multi-step canvas downsampling algorithm.
 * Stepping down in halves (e.g. 2400 -> 1200) prevents pixel skipping and moiré artifacts.
 */
function multiStepResize(img, targetW, targetH) {
  let curW = img.width;
  let curH = img.height;

  let source = img;
  let curCanvas = document.createElement("canvas");
  curCanvas.width = curW;
  curCanvas.height = curH;
  let ctx = curCanvas.getContext("2d");
  ctx.drawImage(source, 0, 0);

  // Halve step by step until within 2x of target
  while (curW / 2 > targetW && curH / 2 > targetH) {
    curW = Math.round(curW / 2);
    curH = Math.round(curH / 2);

    const stepCanvas = document.createElement("canvas");
    stepCanvas.width = curW;
    stepCanvas.height = curH;
    const stepCtx = stepCanvas.getContext("2d");
    stepCtx.imageSmoothingEnabled = true;
    stepCtx.imageSmoothingQuality = "high";
    stepCtx.drawImage(curCanvas, 0, 0, curW, curH);

    curCanvas = stepCanvas;
  }

  // Final step to exact target dimensions with high smoothing
  const finalCanvas = document.createElement("canvas");
  finalCanvas.width = targetW;
  finalCanvas.height = targetH;
  const finalCtx = finalCanvas.getContext("2d");
  finalCtx.imageSmoothingEnabled = true;
  finalCtx.imageSmoothingQuality = "high";
  finalCtx.drawImage(curCanvas, 0, 0, targetW, targetH);

  return finalCanvas;
}

/**
 * Quick alpha check for PNGs
 */
function hasTransparency(canvas) {
  try {
    const ctx = canvas.getContext("2d");
    const data = ctx.getImageData(0, 0, Math.min(canvas.width, 50), Math.min(canvas.height, 50)).data;
    for (let i = 3; i < data.length; i += 4) {
      if (data[i] < 255) return true;
    }
  } catch (_) {}
  return false;
}
