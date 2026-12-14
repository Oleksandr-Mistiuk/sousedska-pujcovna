import { useState } from 'react';
import { preparePhoto } from '../services/imageService.ts';
import { getErrorMessage } from '../utils/errorMessages.ts';

/** Several photos picked one by one and downscaled for upload, up to `maxCount`. */
export function usePhotoList(maxCount: number) {
  const [imageUrls, setImageUrls] = useState<string[]>([]);
  const [isProcessing, setIsProcessing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const add = async (file: File) => {
    setIsProcessing(true);
    setError(null);
    try {
      const prepared = await preparePhoto(file);
      setImageUrls((current) => (current.length < maxCount ? [...current, prepared] : current));
    } catch (caught: unknown) {
      setError(getErrorMessage(caught));
    } finally {
      setIsProcessing(false);
    }
  };

  const remove = (index: number) => {
    setImageUrls((current) => current.filter((_, position) => position !== index));
  };

  return { imageUrls, isProcessing, error, canAdd: imageUrls.length < maxCount, add, remove };
}
