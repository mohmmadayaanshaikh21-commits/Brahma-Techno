import type { Product } from '../types';

export const ALLOWED_IMAGE_MIME_TYPES = [
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/webp',
  'image/gif',
] as const;

export const MAX_IMAGE_FILE_SIZE_BYTES = 1.2 * 1024 * 1024; // 1.2 MB per image for localStorage safety

export function isValidImageSource(src: string): boolean {
  const trimmed = src.trim();
  if (!trimmed) return false;
  if (trimmed.startsWith('/')) return true;
  if (/^data:image\/(jpeg|jpg|png|webp|gif);base64,/i.test(trimmed)) return true;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export function validateImageFile(file: { type: string; size: number; name?: string }): {
  valid: boolean;
  error?: string;
} {
  const normalizedType = file.type.toLowerCase();
  const isAllowedMime =
    normalizedType.startsWith('image/') &&
    (ALLOWED_IMAGE_MIME_TYPES as readonly string[]).includes(normalizedType);

  if (!isAllowedMime) {
    return {
      valid: false,
      error: `"${file.name || 'File'}" is not a supported image format. Please use JPG, PNG, WebP, or GIF.`,
    };
  }

  if (file.size <= 0) {
    return {
      valid: false,
      error: `"${file.name || 'File'}" appears to be empty.`,
    };
  }

  if (file.size > MAX_IMAGE_FILE_SIZE_BYTES) {
    return {
      valid: false,
      error: `"${file.name || 'File'}" exceeds the 1.2 MB browser storage limit. Please compress or resize it first.`,
    };
  }

  return { valid: true };
}

/**
 * Deduplicates and normalizes an ordered list of image sources.
 */
export function normalizeImageList(rawImages: readonly string[]): string[] {
  const seen = new Set<string>();
  const result: string[] = [];
  for (const item of rawImages) {
    if (typeof item !== 'string') continue;
    const trimmed = item.trim();
    if (!trimmed) continue;
    if (!seen.has(trimmed)) {
      seen.add(trimmed);
      result.push(trimmed);
    }
  }
  return result;
}

/**
 * Backward-compatible accessor returning all ordered images for a product.
 * Prefers `product.images` if populated, otherwise falls back to `[product.image, ...product.additionalImages]`.
 */
export function getProductImages(
  product: Pick<Product, 'image' | 'additionalImages' | 'images'>
): string[] {
  if (Array.isArray(product.images) && product.images.length > 0) {
    const normalized = normalizeImageList(product.images);
    if (normalized.length > 0) return normalized;
  }

  const combined: string[] = [];
  if (product.image) combined.push(product.image);
  if (Array.isArray(product.additionalImages)) {
    combined.push(...product.additionalImages);
  }
  return normalizeImageList(combined);
}

/**
 * Keeps `images`, `image` (thumbnail/primary), and `additionalImages` synchronized
 * for full compatibility with existing stored records and components.
 */
export function syncProductImageFields(rawImages: readonly string[]): {
  images: string[];
  image: string;
  additionalImages?: string[];
} {
  const cleaned = normalizeImageList(rawImages);
  return {
    images: cleaned,
    image: cleaned[0] ?? '',
    additionalImages: cleaned.length > 1 ? cleaned.slice(1) : undefined,
  };
}

/**
 * Returns a new array with the item at `fromIndex` moved to `toIndex`.
 */
export function moveItemInArray<T>(list: readonly T[], fromIndex: number, toIndex: number): T[] {
  if (
    fromIndex < 0 ||
    fromIndex >= list.length ||
    toIndex < 0 ||
    toIndex >= list.length ||
    fromIndex === toIndex
  ) {
    return [...list];
  }
  const copy = [...list];
  const [moved] = copy.splice(fromIndex, 1);
  copy.splice(toIndex, 0, moved);
  return copy;
}
