/**
 * Project media rules, shared by the project API routes and the admin form.
 *
 * Kept free of database imports on purpose: `lib/project-media.ts` reaches into
 * SQLite, so client components can safely import helpers from here.
 */

import { isDisallowedMediaExtension } from './media-formats';

/**
 * Projects may have 0 or more media items (cover image or gallery screenshots).
 */
export const MIN_PROJECT_MEDIA = 0;

/**
 * Validates the `media` field of a project request body.
 * Returns `null` when valid (0 or more media items are allowed).
 */
export function validateProjectMedia(media: unknown, required = false): string | null {
  if (media === undefined || media === null) return null;
  if (!Array.isArray(media)) return 'media must be an array';

  for (let i = 0; i < media.length; i += 1) {
    const item = media[i];
    if (!item || typeof item !== 'object' || Array.isArray(item)) {
      return `media[${i}] must be an object`;
    }
    const record = item as Record<string, unknown>;
    if (typeof record.url !== 'string' || record.url.trim() === '') {
      return `media[${i}].url must be a non-empty string`;
    }
    const url = record.url.trim();
    if (isDisallowedMediaExtension(url)) {
      return `media[${i}].url uses an unsupported format (.svg and .mkv are not allowed)`;
    }
    if (
      record.media_type !== undefined &&
      record.media_type !== 'image' &&
      record.media_type !== 'video'
    ) {
      return `media[${i}].media_type must be "image" or "video"`;
    }
  }

  if (required && MIN_PROJECT_MEDIA > 0 && countProjectMedia(media) < MIN_PROJECT_MEDIA) {
    return `At least ${MIN_PROJECT_MEDIA} media item(s) required`;
  }
  return null;
}

/** Counts entries that carry a usable URL, ignoring blanks the form may hold. */
export function countProjectMedia(media: unknown): number {
  if (!Array.isArray(media)) return 0;

  return media.filter(
    (item) =>
      typeof item === 'object' &&
      item !== null &&
      'url' in item &&
      typeof item.url === 'string' &&
      item.url.trim() !== ''
  ).length;
}
