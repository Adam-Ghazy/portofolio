/**
 * Computes an honest reading time estimate from actual note content word count.
 * Returns an empty string when content is empty rather than fabricating a duration.
 */
export function computeReadTime(content: string | null | undefined, wordsPerMinute = 200): string {
  if (typeof content !== 'string') return '';
  const words = content
    .trim()
    .split(/\s+/)
    .filter(Boolean).length;
  if (words === 0) return '';
  const minutes = Math.max(1, Math.ceil(words / wordsPerMinute));
  return `${minutes} min read`;
}
