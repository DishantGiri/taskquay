/**
 * Large chat files are temporary: anything over 10 MB is deleted from the
 * server 15 days after upload. The message stays and says the file expired.
 * Files in pinned messages are kept, and task files are never touched.
 *
 * Off until UPLOAD_EXPIRY_START (a date, e.g. 2026-12-21) is set. Files older
 * than that date get their 15 days counted from it, so nothing already on the
 * server disappears on the first run.
 *
 * An expired attachment is one with an empty storagePath.
 */
export const EXPIRY_MIN_BYTES = 10 * 1024 * 1024;
export const EXPIRY_DAYS = 15;
const DAY_MS = 24 * 60 * 60_000;

export function expiryStart(): Date | null {
  const raw = (process.env.UPLOAD_EXPIRY_START || "").trim();
  if (!raw) return null;
  const date = new Date(raw);
  return Number.isNaN(date.getTime()) ? null : date;
}

/** When this file will be deleted, or null if it is kept. */
export function fileExpiresAt(
  file: { fileSize: number; createdAt: Date },
  pinned: boolean
): Date | null {
  const start = expiryStart();
  if (!start || pinned || file.fileSize <= EXPIRY_MIN_BYTES) return null;
  return new Date(Math.max(file.createdAt.getTime(), start.getTime()) + EXPIRY_DAYS * DAY_MS);
}

export const isExpired = (file: { storagePath: string }) => file.storagePath === "";
