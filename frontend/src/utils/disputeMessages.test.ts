import { describe, expect, it } from 'vitest';
import type { Dispute } from '../types/dispute.ts';
import type { Loan } from '../types/loan.ts';
import { buildDisputeTimeline, evidenceCaption } from './disputeMessages.ts';
import { formatCzk } from './format.ts';

const LOAN: Loan = {
  id: 'loan-1', itemId: 'item', borrowerId: 'ondrej', status: 'DISPUTE', from: '2026-11-20', to: '2026-11-23',
  totalFee: 480, deposit: 2000, depositStatus: 'DISPUTED', note: '', createdAt: '2026-11-18T10:00:00.000Z',
  decidedAt: null, handedOverAt: '2026-11-20T17:00:00.000Z', returnedAt: '2026-11-23T19:10:00.000Z',
  extension: null, version: 3,
};

const DISPUTE: Dispute = {
  id: 'dispute-1', loanId: 'loan-1', buildingId: 'b', ownerId: 'jan', borrowerId: 'ondrej', kind: 'DAMAGE',
  description: '', claimAmount: 800, deposit: 2000, evidence: [], borrowerStatement: '', status: 'ESCALATED_GLOBAL',
  arbiterId: 'martin', assignedAt: '2026-11-24T09:00:00.000Z',
  escalation: { reason: 'APPEAL', note: 'Nesouhlasím', at: '2026-11-26T08:00:00.000Z' },
  resolution: null,
  appealedResolution: {
    ownerAmount: 500, borrowerAmount: 1500, justification: '', level: 'LOCAL', decidedById: 'martin',
    decidedAt: '2026-11-25T12:00:00.000Z',
  },
  createdAt: '2026-11-23T19:40:00.000Z', version: 4,
};

describe('dispute case file texts', () => {
  it('orders the chronology of the loan and the dispute by date', () => {
    const timeline = buildDisputeTimeline(LOAN, DISPUTE, 'Martin Král');
    expect(timeline.map((entry) => entry.date)).toEqual([
      '2026-11-20', '2026-11-23', '2026-11-23', '2026-11-23', '2026-11-24', '2026-11-25', '2026-11-26',
    ]);
    expect(timeline[3]?.text).toBe(`Nahlášen problém: Poškození předmětu · nárok ${formatCzk(800)}`);
    expect(timeline[5]?.text).toBe(`Rozhodnutí správce: vlastníkovi ${formatCzk(500)}, vypůjčiteli ${formatCzk(1500)}`);
  });

  it('leaves out the agreed deadline when the item came back earlier', () => {
    const early = { ...LOAN, returnedAt: '2026-11-21T18:00:00.000Z' };
    const texts = buildDisputeTimeline(early, DISPUTE, 'Martin Král').map((entry) => entry.text);
    expect(texts).not.toContain('Sjednaný termín vrácení');
    expect(texts).toContain('Spor přiřazen správci domu (Martin Král)');
  });

  it('labels photos without a caption by their origin', () => {
    const photo = { imageUrl: null, caption: '', addedById: 'jan', addedAt: '' };
    expect(evidenceCaption({ ...photo, stage: 'REPORT' }, 1)).toBe('Fotografie 2');
    expect(evidenceCaption({ ...photo, stage: 'APPEAL' }, 0)).toBe('Doplněno v odvolání');
    expect(evidenceCaption({ ...photo, caption: 'Prasklý kryt', stage: 'REPORT' }, 0)).toBe('Prasklý kryt');
  });
});
