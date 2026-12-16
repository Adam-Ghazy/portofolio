import { NextRequest, NextResponse } from 'next/server';
import { writeFile, mkdir } from 'fs/promises';
import path from 'path';
import type sharp from 'sharp';
import { requireAuth } from '@/lib/auth';
import { PRIVATE_NO_STORE_HEADERS } from '@/lib/http-cache';
import {
  ALLOWED_MEDIA_LABELS,
  isAllowedImageMime,
  isAllowedVideoMime,
  MAX_IMAGE_SIZE_BYTES,
  MAX_VIDEO_SIZE_BYTES,
  VIDEO_MIME_TO_EXT,
} from '@/lib/media-formats';
import { getUploadDir } from '@/lib/paths';

function loadSharp(): typeof sharp {
  const dynamicRequire = eval('require') as NodeRequire;
  const pkgName = ['sha', 'rp'].join('');
  return dynamicRequire(pkgName) as typeof sharp;
}

function looksLikeSvgOrHtml(buffer: Buffer): boolean {
  const head = buffer.subarray(0, 512).toString('utf8').trimStart().toLowerCase();
  return (
    head.startsWith('<svg') ||
    head.startsWith('<?xml') ||
    head.startsWith('<!doctype html') ||
    head.startsWith('<html') ||
    head.includes('<svg') ||
    head.includes('<script')
  );
}

function isValidGifHeader(buffer: Buffer): boolean {
  if (buffer.length < 6) return false;
  const sig = buffer.subarray(0, 6).toString('ascii');
  return sig === 'GIF87a' || sig === 'GIF89a';
}

function isValidVideoBuffer(mime: string, buffer: Buffer): boolean {
  if (buffer.length < 12) return false;
  if (mime === 'video/mp4' || mime === 'video/quicktime') {
    // ISO Base Media File Format: 'ftyp' box at offset 4 (or 'moov'/'mdat'/'wide' for MOV)
    const boxType = buffer.subarray(4, 8).toString('ascii');
    return boxType === 'ftyp' || boxType === 'moov' || boxType === 'mdat' || boxType === 'wide';
  }
  if (mime === 'video/webm') {
    // EBML magic header: 0x1A 0x45 0xDF 0xA3 and DocType containing 'webm' (not 'matroska')
    const hasEbml =
      buffer[0] === 0x1a && buffer[1] === 0x45 && buffer[2] === 0xdf && buffer[3] === 0xa3;
    if (!hasEbml) return false;
    const headerText = buffer.subarray(0, 128).toString('latin1').toLowerCase();
    return headerText.includes('webm') && !headerText.includes('matroska');
  }
  return false;
}

export async function POST(request: NextRequest) {
  const auth = requireAuth(request);
  if (!auth) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401, headers: PRIVATE_NO_STORE_HEADERS });
  }

  try {
    const formData = await request.formData();
    const file = formData.get('file') as File | null;
    if (!file) {
      return NextResponse.json({ error: 'No file provided' }, { status: 400, headers: PRIVATE_NO_STORE_HEADERS });
    }

    const mime = (file.type || '').toLowerCase().trim();
    const originalExt = path.extname(file.name || '').toLowerCase();

    if (mime === 'image/svg+xml' || originalExt === '.svg') {
      return NextResponse.json(
        { error: 'SVG uploads are disabled for security. Please upload PNG, JPG, WEBP, or GIF.' },
        { status: 400, headers: PRIVATE_NO_STORE_HEADERS }
      );
    }

    if (mime === 'video/x-matroska' || originalExt === '.mkv') {
      return NextResponse.json(
        { error: 'MKV videos are not supported in browser playback. Please upload MP4, WEBM, or MOV.' },
        { status: 400, headers: PRIVATE_NO_STORE_HEADERS }
      );
    }

    const isVideo = isAllowedVideoMime(mime);
    const isImage = isAllowedImageMime(mime);

    if (!isImage && !isVideo) {
      return NextResponse.json(
        { error: `Invalid file type. Only ${ALLOWED_MEDIA_LABELS} allowed.` },
        { status: 400, headers: PRIVATE_NO_STORE_HEADERS }
      );
    }

    const maxSize = isVideo ? MAX_VIDEO_SIZE_BYTES : MAX_IMAGE_SIZE_BYTES;
    if (file.size > maxSize) {
      return NextResponse.json(
        { error: `File too large. Maximum ${isVideo ? '50MB for video' : '5MB for image'}.` },
        { status: 400, headers: PRIVATE_NO_STORE_HEADERS }
      );
    }

    const bytes = await file.arrayBuffer();
    const buffer = Buffer.from(new Uint8Array(bytes));

    if (looksLikeSvgOrHtml(buffer)) {
      return NextResponse.json(
        { error: 'SVG and HTML payloads are not allowed.' },
        { status: 400, headers: PRIVATE_NO_STORE_HEADERS }
      );
    }

    let finalBuffer: Buffer = buffer;
    let finalExt = '.webp';

    if (isVideo) {
      if (!isValidVideoBuffer(mime, buffer)) {
        return NextResponse.json(
          { error: 'File content does not match the declared video format.' },
          { status: 400, headers: PRIVATE_NO_STORE_HEADERS }
        );
      }
      finalExt = VIDEO_MIME_TO_EXT[mime];
    } else if (mime === 'image/gif') {
      if (!isValidGifHeader(buffer)) {
        return NextResponse.json(
          { error: 'Invalid GIF file.' },
          { status: 400, headers: PRIVATE_NO_STORE_HEADERS }
        );
      }
      finalExt = '.gif';
    } else {
      try {
        const sharpFn = loadSharp();
        const metadata = await sharpFn(buffer).metadata();
        if (!metadata.format || metadata.format === 'svg') {
          return NextResponse.json(
            { error: 'Unsupported or invalid raster image.' },
            { status: 400, headers: PRIVATE_NO_STORE_HEADERS }
          );
        }
        finalBuffer = await sharpFn(buffer).webp({ quality: 80, effort: 4 }).toBuffer();
        finalExt = '.webp';
      } catch {
        return NextResponse.json(
          { error: 'Invalid or corrupted image file.' },
          { status: 400, headers: PRIVATE_NO_STORE_HEADERS }
        );
      }
    }

    const filename = `${Date.now()}-${Math.random().toString(36).slice(2, 10)}${finalExt}`;
    const uploadDir = getUploadDir();

    await mkdir(uploadDir, { recursive: true });
    await writeFile(path.join(uploadDir, filename), finalBuffer);

    return NextResponse.json(
      { url: `/uploads/${filename}`, media_type: isVideo ? 'video' : 'image' },
      { headers: PRIVATE_NO_STORE_HEADERS }
    );
  } catch (e) {
    console.error('Upload error:', e);
    return NextResponse.json(
      { error: 'Upload failed' },
      { status: 500, headers: PRIVATE_NO_STORE_HEADERS }
    );
  }
}
