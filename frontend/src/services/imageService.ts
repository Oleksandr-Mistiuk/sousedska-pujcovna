import { MAX_IMAGE_DATA_URL_LENGTH, MAX_IMAGE_DIMENSION_PX } from '../utils/uploadPolicy.ts';
import { ApiError } from './apiError.ts';

/** JPEG qualities tried one after another until the photo fits the size limit. */
const JPEG_QUALITIES = [0.82, 0.7, 0.55, 0.4] as const;

/**
 * Prepares a photo for upload: downscales it in the browser and encodes it as a JPEG data URL.
 * With the real API the result will be uploaded as a file; the size limit stays the same.
 * Throws ApiError INVALID_IMAGE or IMAGE_TOO_LARGE, so callers handle it like any API error.
 */
export async function preparePhoto(file: File): Promise<string> {
  if (!file.type.startsWith('image/')) throw new ApiError(422, 'INVALID_IMAGE', 'Not an image');

  let bitmap: ImageBitmap;
  try {
    bitmap = await createImageBitmap(file);
  } catch {
    throw new ApiError(422, 'INVALID_IMAGE', 'Image cannot be decoded');
  }

  const scale = Math.min(1, MAX_IMAGE_DIMENSION_PX / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  const context = canvas.getContext('2d');
  if (!context) throw new ApiError(422, 'INVALID_IMAGE', 'Canvas is not available');
  context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();

  for (const quality of JPEG_QUALITIES) {
    const dataUrl = canvas.toDataURL('image/jpeg', quality);
    if (dataUrl.length <= MAX_IMAGE_DATA_URL_LENGTH) return dataUrl;
  }
  throw new ApiError(413, 'IMAGE_TOO_LARGE', 'Image is too large even after compression');
}
