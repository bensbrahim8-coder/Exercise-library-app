export function formatDuration(totalSeconds: number): string {
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = Math.floor(totalSeconds % 60);
  return `${minutes}:${seconds.toString().padStart(2, "0")}`;
}

export function formatFileSize(bytes: number): string {
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

/** Vercel serverless functions cap request bodies around 4.5MB — flag files that will likely fail. */
export const LARGE_FILE_WARNING_BYTES = 4 * 1024 * 1024;

export function pickRecorderMimeType(): string {
  const candidates = [
    "audio/webm;codecs=opus",
    "audio/webm",
    "audio/mp4",
    "audio/ogg;codecs=opus",
  ];
  for (const candidate of candidates) {
    if (typeof MediaRecorder !== "undefined" && MediaRecorder.isTypeSupported(candidate)) {
      return candidate;
    }
  }
  return "";
}

export function extensionForMimeType(mimeType: string): string {
  if (mimeType.includes("webm")) return "webm";
  if (mimeType.includes("mp4")) return "m4a";
  if (mimeType.includes("ogg")) return "ogg";
  return "audio";
}

/**
 * getUserMedia (and often the Clipboard API) is only available in a secure context —
 * https://, or http://localhost. Over plain http on a LAN IP (e.g. testing from a phone
 * against a dev machine) these APIs are silently missing, which otherwise looks like a
 * dead button with no explanation.
 */
export function isSecureRecordingContext(): boolean {
  if (typeof window === "undefined") return true;
  return window.isSecureContext;
}

export function isRecordingSupported(): boolean {
  return (
    isSecureRecordingContext() &&
    typeof navigator !== "undefined" &&
    !!navigator.mediaDevices &&
    typeof navigator.mediaDevices.getUserMedia === "function" &&
    typeof MediaRecorder !== "undefined"
  );
}
