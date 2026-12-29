const CONVERTED_PNG_PATTERN =
  /^\/assets\/(leadership\/.+|avenues\/[^/]+|projects\/frameLab|footer\/[^/]+)\.png$/i;

export function normalizeOptimizedAssetPath(url: string): string {
  if (!url) return url;
  const trimmed = url.trim();
  if (CONVERTED_PNG_PATTERN.test(trimmed)) {
    return trimmed.replace(/\.png$/i, '.webp');
  }
  return trimmed;
}
