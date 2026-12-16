import { NextRequest } from 'next/server';
import { createReadStream } from 'fs';
import { stat } from 'fs/promises';
import { Readable } from 'stream';
import path from 'path';
import { SERVABLE_UPLOAD_MIME_BY_EXT } from '@/lib/media-formats';
import { getUploadDir } from '@/lib/paths';

// Serves uploaded media directly from UPLOAD_DIR (defaults to ./public/uploads).
// Raw SVG and MKV files are intentionally excluded from SERVABLE_UPLOAD_MIME_BY_EXT.

export const dynamic = 'force-dynamic';

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ path: string[] }> }
) {
  const { path: segments } = await params;

  if (!segments || segments.length !== 1) {
    return new Response(null, { status: 404 });
  }

  const filename = segments[0];
  const ext = path.extname(filename).toLowerCase();
  const contentType = SERVABLE_UPLOAD_MIME_BY_EXT[ext];
  if (
    !contentType ||
    filename.includes('..') ||
    filename.includes('/') ||
    filename.includes('\\') ||
    filename.startsWith('.')
  ) {
    return new Response(null, { status: 404 });
  }

  const uploadDir = path.resolve(getUploadDir());
  const filePath = path.resolve(uploadDir, filename);

  // Defense in depth: resolved path must stay inside uploadDir
  if (!filePath.startsWith(uploadDir + path.sep)) {
    return new Response(null, { status: 404 });
  }

  let info;
  try {
    info = await stat(filePath);
    if (!info.isFile()) {
      return new Response(null, { status: 404 });
    }
  } catch {
    return new Response(null, { status: 404 });
  }

  const fileSize = info.size;
  const range = request.headers.get('range');

  if (range) {
    const match = range.match(/bytes=(\d*)-(\d*)/);
    if (match) {
      const start = match[1] ? parseInt(match[1], 10) : 0;
      const end = match[2] ? Math.min(parseInt(match[2], 10), fileSize - 1) : fileSize - 1;

      if (start >= fileSize || start > end) {
        return new Response(null, {
          status: 416,
          headers: { 'Content-Range': `bytes */${fileSize}` },
        });
      }

      const stream = createReadStream(filePath, { start, end });
      return new Response(Readable.toWeb(stream) as ReadableStream, {
        status: 206,
        headers: {
          'Content-Type': contentType,
          'Content-Length': String(end - start + 1),
          'Content-Range': `bytes ${start}-${end}/${fileSize}`,
          'Accept-Ranges': 'bytes',
          'Cache-Control': 'public, max-age=31536000, immutable',
          'X-Content-Type-Options': 'nosniff',
        },
      });
    }
  }

  const stream = createReadStream(filePath);
  return new Response(Readable.toWeb(stream) as ReadableStream, {
    status: 200,
    headers: {
      'Content-Type': contentType,
      'Content-Length': String(fileSize),
      'Accept-Ranges': 'bytes',
      'Cache-Control': 'public, max-age=31536000, immutable',
      'X-Content-Type-Options': 'nosniff',
    },
  });
}
