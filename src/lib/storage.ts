import { promises as fs } from "node:fs";
import path from "node:path";
import type { TripsDocument } from "./types";

const DATA_DIR = path.join(process.cwd(), "data");
const TRIPS_FILE = path.join(DATA_DIR, "trips.json");
const UPLOADS_DIR = path.join(DATA_DIR, "uploads");

const EMPTY_DOC: TripsDocument = {
  trips: [],
  activeTripId: null,
};

let writeQueue: Promise<void> = Promise.resolve();

async function ensureDirs(): Promise<void> {
  await fs.mkdir(UPLOADS_DIR, { recursive: true });
}

export async function readTripsDocument(): Promise<TripsDocument> {
  await ensureDirs();
  try {
    const raw = await fs.readFile(TRIPS_FILE, "utf8");
    const parsed = JSON.parse(raw) as Partial<TripsDocument>;
    if (!Array.isArray(parsed.trips)) return EMPTY_DOC;
    return {
      trips: parsed.trips,
      activeTripId: typeof parsed.activeTripId === "string" ? parsed.activeTripId : null,
    };
  } catch (error) {
    const code = (error as NodeJS.ErrnoException).code;
    if (code === "ENOENT") return EMPTY_DOC;
    throw error;
  }
}

export async function writeTripsDocument(doc: TripsDocument): Promise<void> {
  await ensureDirs();
  const payload = JSON.stringify(doc, null, 2);
  const task = writeQueue.then(async () => {
    const tempFile = `${TRIPS_FILE}.${Date.now()}.tmp`;
    await fs.writeFile(tempFile, payload, "utf8");
    await fs.rename(tempFile, TRIPS_FILE);
  });
  writeQueue = task.catch(() => undefined);
  await task;
}

const SAFE_FILENAME_RE = /^[a-zA-Z0-9_-]+\.[a-zA-Z0-9]{2,5}$/;

export function isSafeMediaFilename(filename: string): boolean {
  return SAFE_FILENAME_RE.test(filename);
}

export function getUploadPath(filename: string): string {
  if (!isSafeMediaFilename(filename)) {
    throw new Error("Nama file media tidak valid.");
  }
  return path.join(UPLOADS_DIR, filename);
}

export async function saveUploadedFile(filename: string, buffer: Buffer): Promise<void> {
  await ensureDirs();
  const targetPath = getUploadPath(filename);
  await fs.writeFile(targetPath, buffer);
}

export async function deleteUploadedFile(filename: string): Promise<void> {
  if (!isSafeMediaFilename(filename)) return;
  try {
    await fs.unlink(getUploadPath(filename));
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== "ENOENT") {
      throw error;
    }
  }
}

const MIME_BY_EXT: Record<string, string> = {
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".png": "image/png",
  ".webp": "image/webp",
  ".gif": "image/gif",
  ".avif": "image/avif",
  ".mp4": "video/mp4",
  ".webm": "video/webm",
  ".mov": "video/quicktime",
  ".pdf": "application/pdf",
};

export function getMimeFromFilename(filename: string): string {
  const ext = path.extname(filename).toLowerCase();
  return MIME_BY_EXT[ext] || "application/octet-stream";
}
