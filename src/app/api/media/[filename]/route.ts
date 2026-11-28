import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { createReadStream, promises as fs } from "node:fs";
import { Readable } from "node:stream";
import {
  deleteUploadedFile,
  getMimeFromFilename,
  getUploadPath,
  isSafeMediaFilename,
} from "@/lib/storage";

export async function GET(
  request: NextRequest,
  context: RouteContext<"/api/media/[filename]">
) {
  const { filename } = await context.params;
  if (!isSafeMediaFilename(filename)) {
    return NextResponse.json({ error: "File tidak ditemukan." }, { status: 404 });
  }

  try {
    const filePath = getUploadPath(filename);
    const stat = await fs.stat(filePath);
    const totalSize = stat.size;
    const contentType = getMimeFromFilename(filename);
    const rangeHeader = request.headers.get("range");

    if (rangeHeader) {
      const match = /^bytes=(\d*)-(\d*)$/.exec(rangeHeader);
      if (!match) {
        return new NextResponse(null, { status: 416 });
      }
      const start = match[1] ? Number(match[1]) : 0;
      const end = match[2] ? Math.min(Number(match[2]), totalSize - 1) : totalSize - 1;
      if (start > end || start >= totalSize) {
        return new NextResponse(null, {
          status: 416,
          headers: { "Content-Range": `bytes */${totalSize}` },
        });
      }

      const stream = createReadStream(filePath, { start, end });
      const webStream = Readable.toWeb(stream) as ReadableStream;
      return new NextResponse(webStream, {
        status: 206,
        headers: {
          "Content-Type": contentType,
          "Content-Length": String(end - start + 1),
          "Content-Range": `bytes ${start}-${end}/${totalSize}`,
          "Accept-Ranges": "bytes",
          "Cache-Control": "private, max-age=3600",
        },
      });
    }

    const stream = createReadStream(filePath);
    const webStream = Readable.toWeb(stream) as ReadableStream;
    return new NextResponse(webStream, {
      status: 200,
      headers: {
        "Content-Type": contentType,
        "Content-Length": String(totalSize),
        "Accept-Ranges": "bytes",
        "Cache-Control": "private, max-age=3600",
      },
    });
  } catch {
    return NextResponse.json({ error: "File media tidak ditemukan." }, { status: 404 });
  }
}

export async function DELETE(
  _request: NextRequest,
  context: RouteContext<"/api/media/[filename]">
) {
  const { filename } = await context.params;
  if (!isSafeMediaFilename(filename)) {
    return NextResponse.json({ error: "Nama file tidak valid." }, { status: 400 });
  }

  try {
    await deleteUploadedFile(filename);
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: "Gagal menghapus file." }, { status: 500 });
  }
}
