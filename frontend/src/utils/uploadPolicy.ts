/**
 * Limits of uploaded photos, shared by the client (downscaling) and the (mock) server (validation).
 * Until a file storage exists, photos travel and are stored as data URLs, so they must stay small.
 */

/** Longest side of a photo after downscaling, in pixels. */
export const MAX_IMAGE_DIMENSION_PX = 1024;

/** Upper bound of a stored photo (data URL length ≈ 300 kB of JPEG). */
export const MAX_IMAGE_DATA_URL_LENGTH = 400_000;

export const MAX_PHOTO_CAPTION_LENGTH = 160;

export function isAcceptableImageDataUrl(value: string): boolean {
  return value.startsWith('data:image/') && value.length <= MAX_IMAGE_DATA_URL_LENGTH;
}
