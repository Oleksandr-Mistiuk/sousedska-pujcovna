import { useCallback, useState } from 'react';
import { getHouseRules } from '../services/buildingService.ts';
import { getCategories } from '../services/catalogService.ts';
import { createOffer, getMyOffer, updateOffer } from '../services/offerService.ts';
import type { HouseRules } from '../types/houseRules.ts';
import type { BuildingCategory, Item, OfferInput, OwnOffer } from '../types/item.ts';
import { getErrorCode, getErrorMessage } from '../utils/errorMessages.ts';
import { OFFER_ERROR_OVERRIDES, offerToasts } from '../utils/offerMessages.ts';
import { useAsyncData } from './useAsyncData.ts';
import { useToast } from './useToast.ts';

export interface OfferEditorData {
  categories: BuildingCategory[];
  rules: HouseRules;
  /** `null` when a new offer is being added. */
  offer: OwnOffer | null;
}

async function loadEditorData(itemId: string | null): Promise<OfferEditorData> {
  const [categories, rules, offer] = await Promise.all([
    getCategories(),
    getHouseRules(),
    itemId === null ? Promise.resolve(null) : getMyOffer(itemId),
  ]);
  return { categories, rules, offer };
}

function successToast(existing: Item | null, publish: boolean): string {
  if (existing === null || existing.status === 'DRAFT') return publish ? offerToasts.published : offerToasts.draftSaved;
  return offerToasts.saved;
}

/** The offer form (UC11 add, UC12 edit): categories, house limits and the offer being edited. */
export function useOfferEditor(itemId: string | null) {
  const load = useCallback(() => loadEditorData(itemId), [itemId]);
  const data = useAsyncData(load);
  const { showToast } = useToast();
  const [isSaving, setIsSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);

  /** Returns the saved item, or `null` when the server refused it (the reason is in `saveError`). */
  const save = async (input: OfferInput, publish: boolean): Promise<Item | null> => {
    const existing = data.data?.offer?.item ?? null;
    setIsSaving(true);
    setSaveError(null);
    try {
      const item =
        existing === null
          ? await createOffer({ ...input, publish })
          : await updateOffer(existing.id, { ...input, publish, expectedVersion: existing.version });
      showToast(successToast(existing, publish), 'success');
      return item;
    } catch (error: unknown) {
      setSaveError(getErrorMessage(error, OFFER_ERROR_OVERRIDES));
      // The offer, the categories or the limits changed meanwhile – continue from the current state.
      if (getErrorCode(error) !== 'VALIDATION_FAILED') data.reload();
      return null;
    } finally {
      setIsSaving(false);
    }
  };

  return { data: data.data, error: data.error, reload: data.reload, isSaving, saveError, save };
}
