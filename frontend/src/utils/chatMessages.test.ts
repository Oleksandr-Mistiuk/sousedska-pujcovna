import { describe, expect, it } from 'vitest';
import { describeSystemEvent, previewMessage } from './chatMessages.ts';
import { formatCzk } from './format.ts';

describe('chat texts', () => {
  it('describes the handover with the deposit and a recorded defect', () => {
    expect(describeSystemEvent({ type: 'HANDOVER_CONFIRMED', deposit: 1500, defectNote: '' })).toBe(
      `Předání proběhlo · kauce převzata (${formatCzk(1500)})`,
    );
    expect(describeSystemEvent({ type: 'HANDOVER_CONFIRMED', deposit: 0, defectNote: 'škrábanec' })).toBe(
      'Předání proběhlo · zaznamenaná vada: škrábanec',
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
