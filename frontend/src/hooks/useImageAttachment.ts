import { useState } from 'react';
import { preparePhoto } from '../services/imageService.ts';
import { getErrorMessage } from '../utils/errorMessages.ts';

/** One photo picked by the user, downscaled for upload; keeps the result for a preview. */
export function useImageAttachment() {
  const [imageUrl, setImageUrl] = useState<string | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  /** Returns the prepared data URL, or `null` when the file cannot be used. */
  const select = async (file: File): Promise<string | null> => {
    setIsProcessing(true);
    setError(null);
    try {
      const prepared = await preparePhoto(file);
      setImageUrl(prepared);
      return prepared;
    } catch (caught: unknown) {
      setError(getErrorMessage(caught));
      return null;
    } finally {
      setIsProcessing(false);
    }
  };

  const clear = () => {
    setImageUrl(null);
    setError(null);
  };

  return { imageUrl, isProcessing, error, select, clear };
}
