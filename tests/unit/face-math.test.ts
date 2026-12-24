import { describe, expect, it } from "vitest";
import {
  classifyConfidenceBand,
  classifyMatchMetrics,
  cosineSimilarity,
  euclideanDistance,
  FACE_EMBEDDING_DIM,
  filterByIdentityMargin,
  fuseQueryDescriptors,
  isValidDescriptor,
  parseVectorLiteral,
  summarizeUserAgent,
  toVectorLiteral,
} from "@/lib/face/face-math";

describe("face-math 128-D utilities", () => {
  it("validates exact 128-D finite descriptors", () => {
    const valid = Array.from({ length: FACE_EMBEDDING_DIM }, (_, i) => (i % 2 === 0 ? 0.1 : -0.1));
    expect(isValidDescriptor(valid)).toBe(true);
    expect(isValidDescriptor(valid.slice(0, 127))).toBe(false);
    expect(isValidDescriptor([...valid.slice(0, 127), Number.NaN])).toBe(false);
    expect(isValidDescriptor([...valid.slice(0, 127), 99])).toBe(false);
  });

  it("computes Euclidean distance and classifies strict v3 confidence bands", () => {
    const a = Array.from({ length: FACE_EMBEDDING_DIM }, () => 0);
    const b = Array.from({ length: FACE_EMBEDDING_DIM }, () => 0);
    b[0] = 0.35;
    expect(euclideanDistance(a, b)).toBeCloseTo(0.35, 5);
    expect(classifyConfidenceBand(0.35)).toBe("high");
    expect(classifyConfidenceBand(0.43)).toBe("medium");
    expect(classifyConfidenceBand(0.46)).toBe("low");
    // Cross-person South Asian distances (0.49–0.65) must be strictly rejected
    expect(classifyConfidenceBand(0.49)).toBeNull();
    expect(classifyConfidenceBand(0.55)).toBeNull();
    expect(classifyConfidenceBand(0.62)).toBeNull();
  });

  it("enforces dual-metric L2 AND cosine similarity gate", () => {
    expect(classifyMatchMetrics(0.36, 0.96)).toBe("high");
    expect(classifyMatchMetrics(0.36, 0.92)).toBeNull(); // L2 passes, cosine fails -> rejected
    expect(classifyMatchMetrics(0.44, 0.945)).toBe("medium");
    expect(classifyMatchMetrics(0.46, 0.938)).toBe("low");
    expect(classifyMatchMetrics(0.50, 0.93)).toBeNull();
  });

  it("fuses agreeing TTA selfie descriptors and rejects disagreeing mirror outliers", () => {
    const orig = Array.from({ length: FACE_EMBEDDING_DIM }, () => 0.1);
    const goodMirror = Array.from({ length: FACE_EMBEDDING_DIM }, (_, i) => (i === 0 ? 0.14 : 0.1));
    const fused = fuseQueryDescriptors([orig, goodMirror]);
    expect(fused[0]).toBeCloseTo(0.12, 5);

    const badMirror = Array.from({ length: FACE_EMBEDDING_DIM }, () => -0.1);
    const safe = fuseQueryDescriptors([orig, badMirror]);
    expect(safe[0]).toBeCloseTo(0.1, 5);
  });

  it("prunes borderline impostors via adaptive identity margin guard", () => {
    const pruned = filterByIdentityMargin([
      { photoId: "yash-1", distance: 0.22, band: "high" as const },
      { photoId: "yash-2", distance: 0.36, band: "high" as const },
      { photoId: "stranger", distance: 0.46, band: "low" as const },
    ]);
    expect(pruned.map((p) => p.photoId)).toEqual(["yash-1", "yash-2"]);
  });

  it("computes cosine similarity accurately", () => {
    const a = [1, 0, 0];
    const b = [1, 0, 0];
    const c = [0, 1, 0];
    expect(cosineSimilarity(a, b)).toBeCloseTo(1, 5);
    expect(cosineSimilarity(a, c)).toBeCloseTo(0, 5);
  });

  it("round-trips pgvector literal strings", () => {
    const vec = Array.from({ length: FACE_EMBEDDING_DIM }, (_, i) => Number((i * 0.001).toFixed(4)));
    const literal = toVectorLiteral(vec);
    const parsed = parseVectorLiteral(literal);
    expect(parsed).not.toBeNull();
    expect(parsed!.length).toBe(FACE_EMBEDDING_DIM);
    expect(parsed![10]).toBeCloseTo(vec[10], 5);
    expect(parseVectorLiteral("not-a-vector")).toBeNull();
  });

  it("summarizes mobile and desktop user agents cleanly", () => {
    expect(summarizeUserAgent("Mozilla/5.0 (Linux; Android 14; Mobile) Chrome/131.0")).toEqual({
      deviceType: "mobile",
      summary: "Android · Chrome",
    });
    expect(summarizeUserAgent("Mozilla/5.0 (Windows NT 10.0) Edg/131.0")).toEqual({
      deviceType: "desktop",
      summary: "Windows · Edge",
    });
  });
});
