import { NextResponse } from "next/server";
import crypto from "node:crypto";
import { saveUploadedFile } from "@/lib/storage";
import type { MediaItem } from "@/lib/types";

const ALLOWED_TYPES: Record<string, { ext: string; kind: "image" | "video" | "document"; maxBytes: number }> = {
  "image/jpeg": { ext: ".jpg", kind: "image", maxBytes: 15 * 1024 * 1024 },
  "image/png": { ext: ".png", kind: "image", maxBytes: 15 * 1024 * 1024 },
  "image/webp": { ext: ".webp", kind: "image", maxBytes: 15 * 1024 * 1024 },
  "image/gif": { ext: ".gif", kind: "image", maxBytes: 15 * 1024 * 1024 },
  "image/avif": { ext: ".avif", kind: "image", maxBytes: 15 * 1024 * 1024 },
  "video/mp4": { ext: ".mp4", kind: "video", maxBytes: 100 * 1024 * 1024 },
  "video/webm": { ext: ".webm", kind: "video", maxBytes: 100 * 1024 * 1024 },
  "video/quicktime": { ext: ".mov", kind: "video", maxBytes: 100 * 1024 * 1024 },
  "application/pdf": { ext: ".pdf", kind: "document", maxBytes: 15 * 1024 * 1024 },
};

export async function POST(request: Request) {
  try {
    const formData = await request.formData();
    const file = formData.get("file");

    if (!(file instanceof File)) {
      return NextResponse.json(
        { error: "Pilih file gambar, video, atau PDF terlebih dahulu." },
        { status: 400 }
      );
    }

    const rule = ALLOWED_TYPES[file.type];
    if (!rule) {
      return NextResponse.json(
        { error: "Format file belum didukung. Gunakan JPG, PNG, WebP, GIF, MP4, WebM, MOV, atau PDF." },
        { status: 400 }
      );
    }

    if (file.size > rule.maxBytes) {
      const limitMb = Math.round(rule.maxBytes / (1024 * 1024));
      return NextResponse.json(
        { error: `Ukuran file melebihi batas ${limitMb} MB.` },
        { status: 413 }
      );
    }

    const id = crypto.randomUUID();
    const storedName = `${id}${rule.ext}`;
    const bytes = Buffer.from(await file.arrayBuffer());
    await saveUploadedFile(storedName, bytes);

    const url = `/api/media/${storedName}`;
    const caption = formData.get("caption");
    const destinationId = formData.get("destinationId");
    const locationName = formData.get("locationName");
    const takenDate = formData.get("takenDate");

    if (rule.kind === "document") {
      return NextResponse.json({
        id,
        url,
        storedName,
        originalName: file.name,
        mimeType: file.type,
        size: file.size,
      });
    }

    const mediaItem: MediaItem = {
      id,
      kind: rule.kind,
      url,
      storedName,
      originalName: file.name,
      mimeType: file.type,
      size: file.size,
      caption: typeof caption === "string" && caption.trim() ? caption.trim() : undefined,
      destinationId:
        typeof destinationId === "string" && destinationId.trim()
          ? destinationId.trim()
          : undefined,
      locationName:
        typeof locationName === "string" && locationName.trim()
          ? locationName.trim()
          : undefined,
      takenDate:
        typeof takenDate === "string" && takenDate.trim() ? takenDate.trim() : undefined,
      createdAt: new Date().toISOString(),
    };

    return NextResponse.json(mediaItem, { status: 201 });
  } catch {
    return NextResponse.json(
      { error: "Gagal mengunggah file ke server." },
      { status: 500 }
    );
  }
}
