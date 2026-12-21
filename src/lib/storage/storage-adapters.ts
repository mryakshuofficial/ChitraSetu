import type {
  LocalFolderSelectionResult,
  StorageConnection,
  StorageProvider,
  SupportedImageCheck,
} from "./storage-types";

/**
 * PHASE 2 STORAGE ADAPTER REGISTRY & BROWSER FILE HELPERS
 * ---------------------------------------------------------------------------
 * IMPORTANT:
 * - No real OAuth secrets or cloud keys belong in frontend code.
 * - Cloud providers remain honestly labelled "Not configured" until Phase 3
 *   adds server-side OAuth callbacks, signed upload URLs, resumable multipart
 *   uploads, and background transfer workers.
 * - Local folder access strictly requires explicit user selection via the
 *   browser File System Access API (`showDirectoryPicker`) or fallback input.
 * - Never claim unrestricted drive scanning or persistent background watching.
 */

export const MAX_LOCAL_FILE_BYTES = 80 * 1024 * 1024; // 80 MB safety check for local preview

const SUPPORTED_EXTENSIONS = new Set(["jpg", "jpeg", "png", "webp", "tif", "tiff"]);
const RAW_EXTENSIONS = new Set([
  "cr2",
  "cr3",
  "nef",
  "nrw",
  "arw",
  "srf",
  "sr2",
  "dng",
  "raf",
  "rw2",
  "orf",
  "pef",
  "rwl",
]);

export function getFileExtension(filename: string): string {
  const parts = filename.toLowerCase().split(".");
  return parts.length > 1 ? parts[parts.length - 1] : "";
}

export function checkSupportedImageFile(file: File): SupportedImageCheck {
  const ext = getFileExtension(file.name);

  if (RAW_EXTENSIONS.has(ext)) {
    return {
      supported: false,
      isRaw: true,
      extension: ext,
      reason: `RAW format (.${ext.toUpperCase()}) cannot be decoded or previewed natively in the browser without a server/desktop RAW decoder.`,
    };
  }

  if (!SUPPORTED_EXTENSIONS.has(ext)) {
    return {
      supported: false,
      isRaw: false,
      extension: ext,
      reason: `Unsupported file type (.${ext || "unknown"}). Choose JPG, PNG, WebP, or TIFF.`,
    };
  }

  if (file.size > MAX_LOCAL_FILE_BYTES) {
    return {
      supported: false,
      isRaw: false,
      extension: ext,
      reason: "File exceeds the 80 MB browser preview safety limit.",
    };
  }

  return { supported: true, isRaw: false, extension: ext };
}

export function formatBytes(bytes?: number): string {
  if (bytes === undefined || !Number.isFinite(bytes)) return "Unknown";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  if (bytes < 1024 * 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  return `${(bytes / (1024 * 1024 * 1024)).toFixed(2)} GB`;
}

/**
 * Checks whether Google Drive client OAuth metadata is present in env.
 * Note: Client secrets MUST NEVER be exposed in frontend env vars.
 */
export function isGoogleDriveConfigured(): boolean {
  return Boolean(process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID);
}

export const STORAGE_PROVIDERS: StorageProvider[] = [
  {
    id: "google-drive",
    name: "Google Drive",
    tagline: "DEFAULT / Recommended cloud source",
    description:
      "Connect your studio Google Drive account so event galleries can sync originals directly without manual re-uploads.",
    recommended: true,
    category: "cloud",
    supportsBrowserPicker: false,
    configuredInEnv: isGoogleDriveConfigured(),
    requirements: [
      "Google Cloud project with Drive API v3 enabled",
      "OAuth 2.0 Web Client ID & server-side Client Secret",
      "Authorized redirect URI handled by a secure backend route",
    ],
    setupNote:
      "OAuth credentials are not configured in this frontend environment. No fake OAuth sign-in is performed.",
    phase3Todo:
      "TODO Phase 3: Implement server-side Google OAuth exchange, encrypted token vault, resumable Drive ingestion, and webhook sync.",
  },
  {
    id: "local-folder",
    name: "This PC / Local Folder",
    tagline: "Direct browser-permitted folder selection",
    description:
      "Select a specific event folder from your computer using the File System Access API (with webkitdirectory fallback). ChitraSetu only reads files you explicitly grant.",
    category: "local",
    supportsBrowserPicker: true,
    configuredInEnv: true,
    requirements: [
      "Explicit user folder selection and browser permission grant",
      "Supported browsers: Chrome / Edge (showDirectoryPicker); Safari / Firefox use fallback picker",
    ],
    setupNote:
      "Browser permissions do not grant unrestricted C:/D:/E: drive access or persistent background folder watching. A future signed desktop companion will support continuous monitoring and large transfers.",
    phase3Todo:
      "TODO Phase 3: Connect selected files to backend signed multipart upload URLs and resumable upload worker.",
  },
  {
    id: "external-drive",
    name: "External HDD / SSD",
    tagline: "USB drives & SD cards via folder selection",
    description:
      "Plug in an external SSD, HDD, or camera card reader and pick the target event folder through the same explicit browser permission flow.",
    category: "local",
    supportsBrowserPicker: true,
    configuredInEnv: true,
    requirements: [
      "Drive mounted and accessible in your OS file dialog",
      "User explicitly picks the folder containing JPG, PNG, WebP, or TIFF files",
    ],
    setupNote:
      "RAW files (CR3, NEF, ARW, DNG, etc.) are detected and flagged honestly because browsers lack native RAW decoders.",
    phase3Todo:
      "TODO Phase 3: Pair with optional signed desktop companion for verified checksum transfers and RAW proxy generation.",
  },
  {
    id: "nas",
    name: "NAS / Network Storage",
    tagline: "Synology, QNAP, SMB & WebDAV servers",
    description:
      "Studio network storage arrays cannot be automatically scanned from a web browser due to sandbox security restrictions.",
    category: "network",
    supportsBrowserPicker: false,
    configuredInEnv: false,
    requirements: [
      "Network mount mapped locally (SMB/NFS) OR authenticated WebDAV / S3 gateway",
      "Studio bridge agent or signed desktop companion for automated sync",
      "TLS certificate and scoped read-only credentials",
    ],
    setupNote:
      "To preview files today, mount your NAS share in your OS and choose the specific folder via 'This PC / Local Folder'. Automatic NAS polling is not implemented in Phase 2.",
    phase3Todo:
      "TODO Phase 3: Build WebDAV/S3 gateway adapter and desktop sync agent with encrypted credentials.",
  },
  {
    id: "s3",
    name: "S3-Compatible Storage",
    tagline: "AWS S3, Cloudflare R2, Backblaze B2, MinIO",
    description:
      "Bring your own object-storage bucket with presigned multipart uploads and private CDN delivery.",
    category: "cloud",
    supportsBrowserPicker: false,
    configuredInEnv: false,
    requirements: [
      "Bucket endpoint URL, region, and bucket name",
      "Server-side IAM access key / secret (never in browser code)",
      "CORS policy allowing PUT requests from studio origin",
    ],
    setupNote:
      "Not configured in this environment. Server-side presigned URL generation is required before connecting.",
    phase3Todo:
      "TODO Phase 3: Implement backend presign endpoint, multipart ETag verification, and CDN signed URLs.",
  },
  {
    id: "custom-server",
    name: "Server / Custom Endpoint",
    tagline: "Self-hosted studio ingestion API",
    description:
      "Route photo uploads directly to your own HTTPS storage endpoint or on-premise studio media server.",
    category: "network",
    supportsBrowserPicker: false,
    configuredInEnv: false,
    requirements: [
      "HTTPS upload endpoint supporting chunked/tus or multipart uploads",
      "Short-lived signed upload tokens issued by backend auth",
      "Health-check and webhook callback configuration",
    ],
    setupNote:
      "Custom upload API is not configured. Phase 2 keeps all local queues in browser demo mode.",
    phase3Todo:
      "TODO Phase 3: Add pluggable HTTP/tus adapter with retry backoff and signed webhook completion events.",
  },
  {
    id: "future-cloud",
    name: "Other Cloud Providers",
    tagline: "Future adapter slots (Dropbox, OneDrive, Box)",
    description:
      "Typed StorageProvider adapter slots are ready for additional cloud storage services in future releases.",
    category: "future",
    supportsBrowserPicker: false,
    configuredInEnv: false,
    requirements: [
      "Provider-specific OAuth app registration",
      "Normalized StorageProvider adapter implementation",
    ],
    setupNote: "Planned architecture slot — no active provider integration yet.",
    phase3Todo: "TODO Future: Implement Dropbox and Microsoft OneDrive adapters sharing the same queue interface.",
  },
];

export const INITIAL_STORAGE_CONNECTIONS: Record<StorageProvider["id"], StorageConnection> = {
  "google-drive": {
    providerId: "google-drive",
    status: isGoogleDriveConfigured() ? "disconnected" : "not-configured",
    storageLabel: "Studio Google Drive",
    notes: isGoogleDriveConfigured()
      ? "Client ID detected — server OAuth callback required in Phase 3."
      : "Not configured — add backend OAuth credentials in Phase 3.",
  },
  "local-folder": {
    providerId: "local-folder",
    status: "permission-required",
    storageLabel: "This PC / Local Folder",
    notes: "Select a folder to grant temporary browser read permission.",
  },
  "external-drive": {
    providerId: "external-drive",
    status: "permission-required",
    storageLabel: "External HDD / SSD",
    notes: "Mount drive, then select a specific event folder.",
  },
  nas: {
    providerId: "nas",
    status: "manual-setup",
    storageLabel: "NAS / Network Share",
    notes: "Requires OS mount or future desktop companion / WebDAV gateway.",
  },
  s3: {
    providerId: "s3",
    status: "not-configured",
    storageLabel: "S3-Compatible Bucket",
    notes: "Requires server-side IAM credentials and presigned URL API.",
  },
  "custom-server": {
    providerId: "custom-server",
    status: "not-configured",
    storageLabel: "Custom Upload Endpoint",
    notes: "Requires HTTPS ingestion endpoint and signed token auth.",
  },
  "future-cloud": {
    providerId: "future-cloud",
    status: "not-configured",
    storageLabel: "Future Cloud Adapters",
    notes: "Reserved slots for Dropbox, OneDrive, and Backblaze B2.",
  },
};

export function supportsFileSystemAccessApi(): boolean {
  return (
    typeof window !== "undefined" &&
    "showDirectoryPicker" in window &&
    typeof (window as unknown as { showDirectoryPicker?: unknown }).showDirectoryPicker === "function"
  );
}

interface DirHandleEntry {
  kind: "file" | "directory";
  name: string;
  getFile?: () => Promise<File>;
}

interface DirPickerHandle {
  name: string;
  values: () => AsyncIterable<DirHandleEntry>;
}

/**
 * Opens the browser File System Access API folder picker (non-recursive 1-level scan
 * for safety & fast preview) after explicit user click.
 */
export async function pickLocalDirectoryWithFsApi(): Promise<LocalFolderSelectionResult> {
  const picker = (
    window as unknown as { showDirectoryPicker: (opts?: { mode?: string }) => Promise<DirPickerHandle> }
  ).showDirectoryPicker;
  const dirHandle = await picker({ mode: "read" });

  const files: File[] = [];
  let unsupportedCount = 0;
  let rawCount = 0;

  for await (const entry of dirHandle.values()) {
    if (entry.kind === "file" && entry.getFile) {
      const file = await entry.getFile();
      const check = checkSupportedImageFile(file);
      if (!check.supported) {
        unsupportedCount += 1;
        if (check.isRaw) rawCount += 1;
      }
      files.push(file);
    }
  }

  return {
    supportedApi: "fs-access",
    folderName: dirHandle.name,
    files,
    unsupportedCount,
    rawCount,
  };
}

/** Computes a short SHA-256 hex fingerprint locally for exact duplicate detection */
export async function computeShortSha256(file: File): Promise<string | undefined> {
  if (typeof window === "undefined" || !window.crypto?.subtle) return undefined;
  // Cap hashing to 25 MB files in browser so UI remains snappy
  if (file.size > 25 * 1024 * 1024) return undefined;
  try {
    const buffer = await file.arrayBuffer();
    const digest = await window.crypto.subtle.digest("SHA-256", buffer);
    const bytes = new Uint8Array(digest);
    return Array.from(bytes.slice(0, 6))
      .map((b) => b.toString(16).padStart(2, "0"))
      .join("");
  } catch {
    return undefined;
  }
}

/** Reads natural image dimensions client-side without modifying original file */
export async function readImageDimensions(
  url: string
): Promise<{ width: number; height: number } | undefined> {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => {
      resolve({ width: img.naturalWidth, height: img.naturalHeight });
    };
    img.onerror = () => resolve(undefined);
    img.src = url;
  });
}
