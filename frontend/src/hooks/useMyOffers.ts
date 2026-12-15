import { activateOffer, getMyOffers, pauseOffer } from '../services/offerService.ts';
import type { Item } from '../types/item.ts';
import { OFFER_ERROR_OVERRIDES, offerToasts } from '../utils/offerMessages.ts';
import { useActionRunner } from './useActionRunner.ts';
import { useAsyncData } from './useAsyncData.ts';

/** "Moje nabídky" – the owner's offers and switching them between active and paused (UC12). */
export function useMyOffers() {
  const offers = useAsyncData(getMyOffers);
  const { pendingId, run, reportFailure } = useActionRunner(offers.reload, OFFER_ERROR_OVERRIDES);
  const version = (item: Item) => ({ expectedVersion: item.version });

  return {
    offers,
    pendingItemId: pendingId,
    pause: async (item: Item) => {
      reportFailure(await run(item.id, () => pauseOffer(item.id, version(item)), offerToasts.paused));
    },
    activate: async (item: Item) => {
      reportFailure(await run(item.id, () => activateOffer(item.id, version(item)), offerToasts.activated));
    },
  };
}
