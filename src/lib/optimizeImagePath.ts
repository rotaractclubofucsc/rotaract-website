const CONVERTED_PNG_PATTERN =
  /^\/assets\/(leadership\/.+|avenues\/[^/]+|projects\/frameLab|footer\/[^/]+)\.png$/i;

const DELETED_ASSET_FALLBACKS: Record<string, string> = {
  '/10727d3a-30fb-43e1-8b11-25608a02c3e1.jpg': '/assets/heroes/contact_hero.webp',
  '/15c49e70-0bc5-439e-a10f-5b208e5e4a2a.jpg': '/assets/gallery/IMG_8224.webp',
  '/1e74bf3b-bd1e-4979-a2ae-f0d17883d4b4.jpg': '/assets/gallery/1000198113.jpg.webp',
  '/275ad849-1b14-4559-a11c-460d2229c27b.jpg': '/assets/gallery/1000198166.jpg.webp',
  '/3f14fe35-b548-4965-8c3f-3b2cfbb4f675.jpg': '/assets/gallery/NO_FUSION_0723_033_(1).webp',
  '/67a57244-695d-4354-86ae-42f897a404b4.jpg': '/assets/gallery/IMG_8232.webp',
  '/6cd30f0e-0ef7-4660-8a0d-f31ff0b33536.jpg': '/assets/gallery/NO_FUSION_0723_005.webp',
  '/7bd60e2b-0f1c-4507-9b7b-43763cc9d0f6.jpg': '/assets/gallery/1000198160.jpg.webp',
  '/9ea0281f-b406-40be-843a-2f5feee2eadb.jpg': '/assets/gallery/IMG_8444.webp',
  '/a606c5f2-4ff7-416b-b188-84bc639f0afb.jpg': '/assets/gallery/NO_FUSION_0723_033_(1).webp',
  '/d9bd489e-919e-405e-9ba0-68bc147e9344.jpg': '/assets/gallery/IMG_8449.webp'
};

export function normalizeOptimizedAssetPath(url: string): string {
  if (!url) return url;
  const trimmed = url.trim();
  const fallback = DELETED_ASSET_FALLBACKS[trimmed];
  if (fallback) return fallback;
  if (CONVERTED_PNG_PATTERN.test(trimmed)) {
    return trimmed.replace(/\.png$/i, '.webp');
  }
  return trimmed;
}
