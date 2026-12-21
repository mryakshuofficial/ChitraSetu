import type { EventFunctionName, PhotoSourceKind } from "@/lib/events/event-types";

export type StorageProviderId =
  | "google-drive"
  | "local-folder"
  | "external-drive"
  | "nas"
  | "s3"
  | "custom-server"
  | "future-cloud";

export type StorageConnectionStatus =
  | "not-configured"
  | "disconnected"
  | "connected"
  | "permission-required"
  | "manual-setup";

export interface StorageProvider {
  id: StorageProviderId;
  name: string;
  tagline: string;
  description: string;
  recommended?: boolean;
  category: "cloud" | "local" | "network" | "future";
  supportsBrowserPicker: boolean;
  configuredInEnv: boolean;
  requirements: string[];
  setupNote: string;
  phase3Todo: string;
}

export interface StorageConnection {
  providerId: StorageProviderId;
  status: StorageConnectionStatus;
  storageLabel: string;
  folderName?: string;
  selectedFileCount?: number;
  /** Strictly undefined unless real live capacity is reported by a backend API */
  usedBytes?: number;
  totalBytes?: number;
  lastSyncAt?: string;
  notes?: string;
}

export type UploadItemStatus =
  | "queued"
  | "uploading"
  | "paused"
  | "completed"
  | "failed"
  | "cancelled"
  | "unsupported";

export interface UploadItem {
  id: string;
  eventId: string;
  functionName?: EventFunctionName;
  sourceKind: PhotoSourceKind;
  fileName: string;
  fileSizeBytes: number;
  mimeType: string;
  extension: string;
  progress: number;
  status: UploadItemStatus;
  errorMessage?: string;
  previewUrl?: string;
  width?: number;
  height?: number;
  sha256Short?: string;
  isDuplicate: boolean;
  duplicateReason?: string;
  supported: boolean;
  addedAt: string;
  /** Holds reference only in browser memory; never persisted or uploaded automatically */
  fileRef?: File;
}

export interface UploadQueueState {
  items: UploadItem[];
  isRunning: boolean;
  isPaused: boolean;
  demoOnly: true;
}

export interface SupportedImageCheck {
  supported: boolean;
  isRaw: boolean;
  extension: string;
  reason?: string;
}

export interface LocalFolderSelectionResult {
  supportedApi: "fs-access" | "webkitdirectory" | "file-input";
  folderName: string;
  files: File[];
  unsupportedCount: number;
  rawCount: number;
}
