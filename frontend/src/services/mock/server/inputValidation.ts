import { MAX_IMAGE_DATA_URL_LENGTH } from '../../../utils/uploadPolicy.ts';
import { invalidInput } from './serverErrors.ts';

/*
 * Input checks of the mock endpoints. The real backend validates request bodies with zod;
 * the mock checks the same constraints by hand to avoid a runtime dependency in the browser.
 */

/** Trims the text and enforces its length; `required` rejects an empty value. */
export function requireText(value: string, maxLength: number, required: boolean): string {
  const trimmed = value.trim();
  if (required && trimmed === '') throw invalidInput('Text is required');
  if (trimmed.length > maxLength) throw invalidInput(`Text is longer than ${String(maxLength)} characters`);
  return trimmed;
}

export function requireImageDataUrl(value: string): string {
  if (!value.startsWith('data:image/')) throw invalidInput('Not an image', 'INVALID_IMAGE');
  if (value.length > MAX_IMAGE_DATA_URL_LENGTH) throw invalidInput('Image is too large', 'IMAGE_TOO_LARGE');
  return value;
}
