import { useState } from 'react';
import { addOwnerBlock, removeOwnerBlock } from '../services/offerService.ts';
import type { IsoDate } from '../types/common.ts';
import type { Feedback } from '../types/feedback.ts';
import type { Item, OwnerBlock } from '../types/item.ts';
import { countDays } from '../utils/date.ts';
import { OFFER_ERROR_OVERRIDES, offerToasts, ownerBlockMessages } from '../utils/offerMessages.ts';
import { OWNER_BLOCK_MAX_DAYS } from '../utils/offerPolicy.ts';
import { pickRangeDay, type DateSelection } from '../utils/rangeSelection.ts';
import { useActionRunner } from './useActionRunner.ts';
import { useItemAvailability } from './useItemDetail.ts';

/**
 * The owner's calendar for blocking days of personal use (UC12). The range is picked like a
 * reservation; the server re-checks every day in one transaction, including neighbours' TTL locks.
 */
export function useOwnerBlocks(item: Item, onItemChanged: () => void) {
  const availability = useItemAvailability(item.id);
  const [selection, setSelection] = useState<DateSelection | null>(null);
  const [feedback, setFeedback] = useState<Feedback | null>(null);
  const { pendingId, run, reportFailure } = useActionRunner(() => {
    availability.reload();
    onItemChanged();
  }, OFFER_ERROR_OVERRIDES);
  const isBusy = pendingId !== null;

  const selectDay = (date: IsoDate) => {
    const step = availability.data && !isBusy ? pickRangeDay(selection, date, availability.data.days) : null;
    if (!step) return;
    setFeedback(null);
    switch (step.kind) {
      case 'unavailable':
        setFeedback(ownerBlockMessages.dayUnavailable(step.state));
        return;
      case 'started':
        setSelection(step.selection);
        return;
      case 'interrupted':
        setFeedback(ownerBlockMessages.rangeInterrupted(step.blockedDay));
        setSelection(step.selection);
        return;
      case 'completed':
        if (countDays(step.range) > OWNER_BLOCK_MAX_DAYS) setFeedback(ownerBlockMessages.rangeTooLong);
        else setSelection(step.range);
    }
  };

  const confirmSelection = async () => {
    if (!selection?.to) return;
    const range = { from: selection.from, to: selection.to };
    const result = await run(item.id, () => addOwnerBlock(item.id, range), offerToasts.blockAdded(range));
    setSelection(null);
    if (!result.ok) setFeedback({ tone: 'danger', message: result.message });
  };

  return {
    days: availability.data?.days,
    loadError: availability.error,
    selection,
    feedback,
    isBusy,
    selectDay,
    confirmSelection,
    clearSelection: () => {
      setSelection(null);
      setFeedback(null);
    },
    removeBlock: async (block: OwnerBlock) => {
      reportFailure(await run(block.id, () => removeOwnerBlock(item.id, block.id), offerToasts.blockRemoved));
    },
  };
}

export type OwnerBlocksController = ReturnType<typeof useOwnerBlocks>;
