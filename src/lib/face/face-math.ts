/**
 * Precision-first face-embedding math & validation utilities (v3).
 *
 * Uses 128-D descriptors from @vladmandic/face-api (MIT licensed).
 *
 * Why v3 is strictly more accurate (especially for South Asian / wedding datasets):
 *   - Enforces a DUAL-METRIC gate: BOTH Euclidean L2 distance AND Cosine Similarity
 *     must pass simultaneously.
 *   - Replaces naive min(orig, mirrored) with Test-Time Augmentation (TTA) embedding
 *     fusion (`fuseQueryDescriptors`) to suppress camera noise & mirror bias without
 *     artificially lowering impostor distances.
 *   - Applies an adaptive best-match margin filter (`filterByIdentityMargin`) so a
 *     borderline stranger cannot sneak in behind a guest's tight real matches.
 *   - Raw embeddings and numeric distances are NEVER returned to public clients;
 *     only coarse confidence bands ("high" | "medium" | "low") leave the server.
 */

export const FACE_MODEL_VERSION = "vladmandic-face-api-128d-v3";
export const FACE_EMBEDDING_DIM = 128;

export const FACE_MATCH_THRESHOLDS = {
  /** Strong same-identity match (both L2 & Cosine must pass) */
  highMaxDistance: 0.40,
  highMinCosine: 0.955,
  /** Likely same-identity match (both L2 & Cosine must pass) */
  mediumMaxDistance: 0.45,
  mediumMinCosine: 0.942,
  /** Strict ceiling — calibrated to reject cross-person pairs (observed ≥ 0.49 in live tests) */
  lowMaxDistance: 0.47,
  lowMinCosine: 0.935,
  /** Adaptive margin above best match L2 (candidates above highMaxDistance are pruned if too far) */
  maxMarginAboveBest: 0.16,
  /** Maximum disagreement allowed between original & mirrored selfie passes before ignoring mirror */
  maxTtaPairDistance: 0.38,
} as const;

export type ConfidenceBand = "high" | "medium" | "low";

export function isValidDescriptor(value: unknown): value is number[] {
  if (!Array.isArray(value) || value.length !== FACE_EMBEDDING_DIM) return false;
  for (let i = 0; i < value.length; i += 1) {
    const n = value[i];
    if (typeof n !== "number" || !Number.isFinite(n) || Math.abs(n) > 10) {
      return false;
    }
  }
  return true;
}

export function euclideanDistance(a: readonly number[], b: readonly number[]): number {
  if (a.length !== b.length || a.length === 0) {
    throw new Error("Descriptor length mismatch.");
  }
  let sum = 0;
  for (let i = 0; i < a.length; i += 1) {
    const diff = a[i] - b[i];
    sum += diff * diff;
  }
  return Math.sqrt(sum);
}

export function cosineSimilarity(a: readonly number[], b: readonly number[]): number {
  if (a.length !== b.length || a.length === 0) {
    throw new Error("Descriptor length mismatch.");
  }
  let dot = 0;
  let normA = 0;
  let normB = 0;
  for (let i = 0; i < a.length; i += 1) {
    dot += a[i] * b[i];
    normA += a[i] * a[i];
    normB += b[i] * b[i];
  }
  const denom = Math.sqrt(normA) * Math.sqrt(normB);
  if (denom === 0) return 0;
  return dot / denom;
}

/**
 * Computes a single robust query embedding via Test-Time Augmentation (TTA) fusion:
 * averages valid descriptors (e.g. original + horizontally mirrored selfie) ONLY when
 * they agree closely, suppressing random sensor/lighting noise without loosening the
 * matching threshold like `min()` does.
 */
export function fuseQueryDescriptors(descriptors: readonly (readonly number[])[]): number[] {
  if (descriptors.length === 0) {
    throw new Error("At least one descriptor is required.");
  }
  const primary = Array.from(descriptors[0]);
  if (descriptors.length === 1) return primary;

  const accepted: (readonly number[])[] = [primary];
  for (let i = 1; i < descriptors.length; i += 1) {
    const candidate = descriptors[i];
    if (euclideanDistance(primary, candidate) <= FACE_MATCH_THRESHOLDS.maxTtaPairDistance) {
      accepted.push(candidate);
    }
  }
  if (accepted.length === 1) return primary;

  const fused = new Array<number>(primary.length).fill(0);
  for (const vec of accepted) {
    for (let j = 0; j < vec.length; j += 1) {
      fused[j] += vec[j];
    }
  }
  for (let j = 0; j < fused.length; j += 1) {
    fused[j] /= accepted.length;
  }
  return fused;
}

/**
 * Dual-metric identity classifier: requires BOTH Euclidean L2 distance AND
 * Cosine Similarity to meet the tier criteria.
 */
export function classifyMatchMetrics(distance: number, cosineSim: number): ConfidenceBand | null {
  if (!Number.isFinite(distance) || !Number.isFinite(cosineSim) || distance < 0) return null;

  if (
    distance <= FACE_MATCH_THRESHOLDS.highMaxDistance &&
    cosineSim >= FACE_MATCH_THRESHOLDS.highMinCosine
  ) {
    return "high";
  }
  if (
    distance <= FACE_MATCH_THRESHOLDS.mediumMaxDistance &&
    cosineSim >= FACE_MATCH_THRESHOLDS.mediumMinCosine
  ) {
    return "medium";
  }
  if (
    distance <= FACE_MATCH_THRESHOLDS.lowMaxDistance &&
    cosineSim >= FACE_MATCH_THRESHOLDS.lowMinCosine
  ) {
    return "low";
  }
  return null;
}

/**
 * Backward-compatible L2-only helper (uses strict v3 L2 tiers).
 */
export function classifyConfidenceBand(distance: number): ConfidenceBand | null {
  if (!Number.isFinite(distance) || distance < 0) return null;
  if (distance <= FACE_MATCH_THRESHOLDS.highMaxDistance) return "high";
  if (distance <= FACE_MATCH_THRESHOLDS.mediumMaxDistance) return "medium";
  if (distance <= FACE_MATCH_THRESHOLDS.lowMaxDistance) return "low";
  return null;
}

/**
 * Adaptive margin guard: prevents weak borderline faces from sneaking into a guest's
 * gallery when the guest already has crisp tight matches in the same event.
 * Always keeps rock-solid `high` matches (`distance <= 0.40`).
 */
export function filterByIdentityMargin<T extends { distance: number; band: ConfidenceBand }>(
  candidates: readonly T[]
): T[] {
  if (candidates.length <= 1) return [...candidates];
  const bestDistance = Math.min(...candidates.map((c) => c.distance));
  const cutoff = bestDistance + FACE_MATCH_THRESHOLDS.maxMarginAboveBest;
  return candidates.filter(
    (c) => c.band === "high" || c.distance <= cutoff
  );
}

/**
 * Kept for backwards compatibility in tests/utilities; prefer `fuseQueryDescriptors`
 * for real guest matching to avoid false-positive inflation.
 */
export function minDescriptorDistance(
  queryDescriptors: readonly (readonly number[])[],
  target: readonly number[]
): number {
  let best = Number.POSITIVE_INFINITY;
  for (const q of queryDescriptors) {
    const d = euclideanDistance(q, target);
    if (d < best) best = d;
  }
  return best;
}

export function toVectorLiteral(descriptor: readonly number[]): string {
  return `[${descriptor.map((n) => Number(n.toFixed(6))).join(",")}]`;
}

export function parseVectorLiteral(raw: unknown): number[] | null {
  if (Array.isArray(raw)) {
    return isValidDescriptor(raw) ? raw : null;
  }
  if (typeof raw !== "string") return null;
  const trimmed = raw.trim();
  if (!trimmed.startsWith("[") || !trimmed.endsWith("]")) return null;
  const parts = trimmed
    .slice(1, -1)
    .split(",")
    .map((p) => Number(p.trim()));
  return isValidDescriptor(parts) ? parts : null;
}

export function compareDescriptorBands(a: ConfidenceBand, b: ConfidenceBand): number {
  const rank: Record<ConfidenceBand, number> = { high: 3, medium: 2, low: 1 };
  return rank[b] - rank[a];
}

export function summarizeUserAgent(userAgent: string | null): {
  deviceType: "mobile" | "tablet" | "desktop";
  summary: string;
} {
  const ua = userAgent ?? "";
  const isTablet = /iPad|Tablet|PlayBook|Silk|(Android(?!.*Mobile))/i.test(ua);
  const isMobile = !isTablet && /iPhone|iPod|Android.*Mobile|Mobile|BlackBerry|IEMobile/i.test(ua);
  const deviceType = isTablet ? "tablet" : isMobile ? "mobile" : "desktop";

  let os = "Unknown OS";
  if (/iPhone|iPad|iPod/i.test(ua)) os = "iOS";
  else if (/Android/i.test(ua)) os = "Android";
  else if (/Windows/i.test(ua)) os = "Windows";
  else if (/Macintosh|Mac OS/i.test(ua)) os = "macOS";
  else if (/Linux/i.test(ua)) os = "Linux";

  let browser = "Browser";
  if (/Edg\//i.test(ua)) browser = "Edge";
  else if (/Chrome\//i.test(ua) && !/Edg\//i.test(ua)) browser = "Chrome";
  else if (/Safari\//i.test(ua) && !/Chrome\//i.test(ua)) browser = "Safari";
  else if (/Firefox\//i.test(ua)) browser = "Firefox";

  return { deviceType, summary: `${os} · ${browser}` };
}
