/**
 * Unified media format rules shared across upload API, upload serving route,
 * admin CMS forms, and public portfolio renderers.
 *
 * Security & compatibility:
 * - SVG is intentionally excluded from uploads and raw serving (XSS risk).
 * - MKV is intentionally excluded (unsupported in standard browser <video> playback).
 */

export const MAX_IMAGE_SIZE_BYTES = 5 * 1024 * 1024; // 5MB
export const MAX_VIDEO_SIZE_BYTES = 50 * 1024 * 1024; // 50MB

export const ALLOWED_IMAGE_MIME_TYPES = [
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/webp',
  'image/gif',
] as const;

export const ALLOWED_VIDEO_MIME_TYPES = [
  'video/mp4',
  'video/webm',
  'video/quicktime',
] as const;

export const VIDEO_MIME_TO_EXT: Record<string, string> = {
  'video/mp4': '.mp4',
  'video/webm': '.webm',
  'video/quicktime': '.mov',
};

export const SERVABLE_UPLOAD_MIME_BY_EXT: Record<string, string> = {
  '.webp': 'image/webp',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
  '.gif': 'image/gif',
  '.mp4': 'video/mp4',
  '.webm': 'video/webm',
  '.mov': 'video/quicktime',
};

export const IMAGE_ACCEPT_ATTR = '.jpg,.jpeg,.png,.webp,.gif,image/jpeg,image/png,image/webp,image/gif';

export const PROJECT_MEDIA_ACCEPT_ATTR =
  '.jpg,.jpeg,.png,.webp,.gif,.mp4,.webm,.mov,image/jpeg,image/png,image/webp,image/gif,video/mp4,video/webm,video/quicktime';

export const ALLOWED_IMAGE_LABELS = 'JPG, PNG, WEBP, GIF';
export const ALLOWED_MEDIA_LABELS = 'JPG, PNG, WEBP, GIF, MP4, WEBM, MOV';

export function isAllowedImageMime(mime: string): boolean {
  return (ALLOWED_IMAGE_MIME_TYPES as readonly string[]).includes(mime.toLowerCase());
}

export function isAllowedVideoMime(mime: string): boolean {
  return (ALLOWED_VIDEO_MIME_TYPES as readonly string[]).includes(mime.toLowerCase());
}

export function isVideoUrl(url: string): boolean {
  return /\.(mp4|webm|mov)(\?.*)?(#.*)?$/i.test(url.trim());
}

export function isDisallowedMediaExtension(url: string): boolean {
  return /\.(svg|mkv)(\?.*)?(#.*)?$/i.test(url.trim());
}
