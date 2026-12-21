import rawManifest from "../../public/data/image-manifest.json";

export interface ManifestImage {
  id: string;
  category: string;
  alt: string;
  url: string;
  sourcePage: string;
  source: string;
  use: string[];
}

export const IMAGE_MANIFEST_NOTICE: string = rawManifest.notice;
export const IMAGE_MANIFEST_FALLBACK_STRATEGY: string = rawManifest.fallback.strategy;
export const MANIFEST_IMAGES: ManifestImage[] = rawManifest.images;

export function getManifestImageById(id: string): ManifestImage {
  const found = MANIFEST_IMAGES.find((img) => img.id === id);
  return found ?? MANIFEST_IMAGES[0];
}
