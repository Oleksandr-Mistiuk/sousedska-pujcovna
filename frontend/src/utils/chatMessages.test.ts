import { describe, expect, it } from 'vitest';
import { describeSystemEvent, previewMessage } from './chatMessages.ts';
import { formatCzk, formatDayCount } from './format.ts';

describe('chat texts', () => {
  it('describes the handover with the deposit and a recorded defect', () => {
    expect(describeSystemEvent({ type: 'HANDOVER_CONFIRMED', deposit: 1500, defectNote: '' })).toBe(
      `Předání proběhlo · kauce převzata (${formatCzk(1500)})`,
    );
    expect(describeSystemEvent({ type: 'HANDOVER_CONFIRMED', deposit: 0, defectNote: 'škrábanec' })).toBe(
      'Předání proběhlo · zaznamenaná vada: škrábanec',
    );
  });

  it('describes the return, a late one included', () => {
    expect(describeSystemEvent({ type: 'ITEM_RETURNED', deposit: 300, daysLate: 0 })).toBe(
      'Předmět vrácen · kauce vrácena v plné výši',
    );
    expect(describeSystemEvent({ type: 'ITEM_RETURNED', deposit: 0, daysLate: 2 })).toBe(`Předmět vrácen se zpožděním ${formatDayCount(2)}`);
  });

  it('describes the split of the deposit in a dispute', () => {
    expect(describeSystemEvent({ type: 'DISPUTE_DECIDED', ownerAmount: 500, borrowerAmount: 1500, level: 'LOCAL' })).toBe(
      `Rozhodnutí (správce domu): vlastníkovi ${formatCzk(500)}, vypůjčiteli ${formatCzk(1500)} · vyrovnání provedou sousedé`,
    );
  });

  it('previews the last message of a thread', () => {
    expect(previewMessage(null)).toBe('Zatím bez zpráv');
    expect(
      previewMessage({
        kind: 'HANDOVER_PROPOSAL',
        id: 'm',
        loanId: 'l',
        createdAt: '2026-12-14T10:00:00',
        authorId: 'petr',
        date: '2026-12-15',
        time: '18:30',
        place: 'Byt 2.04',
        status: 'PROPOSED',
      }),
    ).toBe('Návrh předání');
  });
});
