"use client";

/**
 * Browser-side @vladmandic/face-api loader & high-accuracy 128-D descriptor extractor.
 *
 * All model weights are served locally from `/models` (bundled in `public/models`),
 * so scanning works cleanly offline/on LAN without flaky external CDN dependencies
 * and without sending guest selfies to any unapproved third-party API.
 *
 * Accuracy improvements (v2):
 *  - Uses SSD MobileNet v1 consistently for BOTH event photos and guest selfies so
 *    face alignment & bounding boxes match closely (reduces L2 distance vs TinyFace).
 *  - Respects EXIF orientation on mobile phone photos via createImageBitmap when supported.
 *  - Extracts both original AND horizontally mirrored selfie descriptors so mirrored
 *    front-camera selfies still match un-mirrored event DSLR photographs accurately.
 *  - Dual-pass fallback (SSD → TinyFaceDetector) for group/low-light wedding shots.
 */

import type * as FaceApiType from "@vladmandic/face-api";
import { FACE_EMBEDDING_DIM } from "./face-math";

const MODEL_BASE_URL = "/models";

let faceApiPromise: Promise<typeof FaceApiType> | null = null;
let modelsLoadedPromise: Promise<void> | null = null;

async function getFaceApi(): Promise<typeof FaceApiType> {
  if (!faceApiPromise) {
    faceApiPromise = import("@vladmandic/face-api/dist/face-api.esm.js") as Promise<
      typeof FaceApiType
    >;
  }
  return faceApiPromise;
}

export async function ensureFaceModelsLoaded(): Promise<typeof FaceApiType> {
  const faceapi = await getFaceApi();
  if (!modelsLoadedPromise) {
    modelsLoadedPromise = (async () => {
      try {
        await Promise.all([
          faceapi.nets.ssdMobilenetv1.loadFromUri(MODEL_BASE_URL),
          faceapi.nets.tinyFaceDetector.loadFromUri(MODEL_BASE_URL),
          faceapi.nets.faceLandmark68Net.loadFromUri(MODEL_BASE_URL),
          faceapi.nets.faceRecognitionNet.loadFromUri(MODEL_BASE_URL),
        ]);
      } catch (err) {
        modelsLoadedPromise = null;
        throw err;
      }
    })();
  }
  await modelsLoadedPromise;
  return faceapi;
}

type DrawableSource = {
  source: CanvasImageSource;
  width: number;
  height: number;
  cleanup?: () => void;
};

async function loadOrientationSafeSource(src: string): Promise<DrawableSource> {
  // Handle data URLs and same-origin/CORS URLs using EXIF-aware createImageBitmap when available
  if (typeof createImageBitmap === "function") {
    try {
      const res = await fetch(src);
      const blob = await res.blob();
      const bitmap = await createImageBitmap(blob, { imageOrientation: "from-image" });
      return {
        source: bitmap,
        width: bitmap.width,
        height: bitmap.height,
        cleanup: () => bitmap.close(),
      };
    } catch {
      // Fallback to HTMLImageElement below
    }
  }

  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () =>
      resolve({
        source: img,
        width: img.naturalWidth || img.width,
        height: img.naturalHeight || img.height,
      });
    img.onerror = () => reject(new Error("Could not load image for face scan."));
    img.src = src;
  });
}

function drawToCanvas(
  drawable: DrawableSource,
  maxSide: number,
  options?: { mirror?: boolean }
): HTMLCanvasElement {
  const scale = Math.min(1, maxSide / Math.max(drawable.width, drawable.height, 1));
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(drawable.width * scale));
  canvas.height = Math.max(1, Math.round(drawable.height * scale));
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas 2D context unavailable.");
  if (options?.mirror) {
    ctx.translate(canvas.width, 0);
    ctx.scale(-1, 1);
  }
  ctx.drawImage(drawable.source, 0, 0, canvas.width, canvas.height);
  return canvas;
}

function normalizeDescriptor(d: Float32Array | number[]): number[] {
  const arr = Array.from(d).map((n) => Number(n));
  if (arr.length !== FACE_EMBEDDING_DIM) {
    throw new Error("Unexpected face descriptor dimension.");
  }
  return arr;
}

async function detectPrimaryFaceDescriptor(
  faceapi: typeof FaceApiType,
  canvas: HTMLCanvasElement
): Promise<{ descriptor: number[]; faceCount: number } | null> {
  // Use SSD MobileNet v1 FIRST to match the exact detector used when indexing event photos
  let detections = await faceapi
    .detectAllFaces(canvas, new faceapi.SsdMobilenetv1Options({ minConfidence: 0.35 }))
    .withFaceLandmarks()
    .withFaceDescriptors();

  if (detections.length === 0) {
    detections = await faceapi
      .detectAllFaces(canvas, new faceapi.TinyFaceDetectorOptions({ inputSize: 416, scoreThreshold: 0.3 }))
      .withFaceLandmarks()
      .withFaceDescriptors();
  }

  if (detections.length === 0) return null;

  const best = [...detections].sort(
    (a, b) =>
      b.detection.box.width * b.detection.box.height -
      a.detection.box.width * a.detection.box.height
  )[0];

  return {
    descriptor: normalizeDescriptor(best.descriptor),
    faceCount: detections.length,
  };
}

/**
 * Extracts high-accuracy 128-D descriptors from a guest selfie.
 * Returns BOTH the original and horizontally mirrored descriptor so mirrored
 * front-camera phone selfies match un-mirrored DSLR wedding photos reliably.
 */
export async function extractSelfieDescriptor(dataUrlOrUrl: string): Promise<{
  descriptor: number[];
  descriptors: number[][];
  faceCount: number;
}> {
  const faceapi = await ensureFaceModelsLoaded();
  const drawable = await loadOrientationSafeSource(dataUrlOrUrl);
  try {
    const originalCanvas = drawToCanvas(drawable, 896);
    const primary = await detectPrimaryFaceDescriptor(faceapi, originalCanvas);
    if (!primary) {
      throw new Error("No clear face detected. Please face the camera in good lighting and try again.");
    }

    const descriptors: number[][] = [primary.descriptor];
    try {
      const mirroredCanvas = drawToCanvas(drawable, 896, { mirror: true });
      const mirrored = await detectPrimaryFaceDescriptor(faceapi, mirroredCanvas);
      if (mirrored) {
        descriptors.push(mirrored.descriptor);
      }
    } catch {
      // Original descriptor alone is sufficient if mirror pass fails
    }

    return {
      descriptor: primary.descriptor,
      descriptors,
      faceCount: primary.faceCount,
    };
  } finally {
    drawable.cleanup?.();
  }
}

/**
 * Extracts ALL face 128-D descriptors from an event photograph (group shots, portraits, candids).
 * Uses higher resolution (1280px) + lower minConfidence (0.35) so smaller background faces
 * in wedding photos are accurately indexed.
 */
export async function extractEventPhotoDescriptors(imageUrl: string): Promise<number[][]> {
  const faceapi = await ensureFaceModelsLoaded();
  const drawable = await loadOrientationSafeSource(imageUrl);
  try {
    const canvas = drawToCanvas(drawable, 1280);

    let detections = await faceapi
      .detectAllFaces(canvas, new faceapi.SsdMobilenetv1Options({ minConfidence: 0.35 }))
      .withFaceLandmarks()
      .withFaceDescriptors();

    if (detections.length === 0) {
      detections = await faceapi
        .detectAllFaces(canvas, new faceapi.TinyFaceDetectorOptions({ inputSize: 512, scoreThreshold: 0.3 }))
        .withFaceLandmarks()
        .withFaceDescriptors();
    }

    return detections.map((det) => normalizeDescriptor(det.descriptor));
  } finally {
    drawable.cleanup?.();
  }
}
