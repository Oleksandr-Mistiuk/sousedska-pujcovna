import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { RATING_WINDOW_DAYS } from '../../../utils/ratingPolicy.ts';
import { advanceDays, asUser, errorCodeOf, startServer, stopServer } from './serverTestHarness.ts';

/* Jana returned Eva's ladder 7 days ago (loan-103); Eva already rated her. */
const LADDER_LOAN = 'loan-103';
const FIVE_STARS = { stars: 5, comment: 'Ochotná sousedka, žebřík byl v pořádku.' };

function reviewOf(userId: string) {
  const overviews = asUser(userId, (server) => server.getMyLoans());
  return [...overviews.borrowed, ...overviews.lent].find((overview) => overview.loan.id === LADDER_LOAN);
}

describe('UC8 – blind rating', () => {
  beforeEach(startServer);
  afterEach(stopServer);

  it('hides the counterpart review until the user rated too', () => {
    const overview = reviewOf('jana');
    expect(overview?.review).toMatchObject({ isOpen: true, myReview: null, counterpartReview: null, hasCounterpartRated: true });
    expect(overview?.actions).toContain('RATE');
  });

  it('publishes both reviews at once and recalculates both ratings', () => {
    const result = asUser('jana', (server) => server.submitReview(LADDER_LOAN, FIVE_STARS));
    expect(result.isPublished).toBe(true);

    const overview = reviewOf('jana');
    expect(overview?.review?.counterpartReview).toMatchObject({ authorId: 'eva', stars: 5 });
    expect(overview?.actions).not.toContain('RATE');
    expect(overview?.counterpart).toMatchObject({ rating: 4.7, reviewCount: 5 });
    expect(reviewOf('eva')?.counterpart).toMatchObject({ rating: 4.9, reviewCount: 3 });
  });

  it('keeps a lone review hidden from its subject', () => {
    const result = asUser('petr', (server) => server.submitReview('loan-104', { stars: 4, comment: '' }));
    expect(result.isPublished).toBe(false);
    const ondrejView = asUser('ondrej', (server) => server.getMyLoans()).borrowed.find((o) => o.loan.id === 'loan-104');
    expect(ondrejView?.review).toMatchObject({ counterpartReview: null, hasCounterpartRated: true });
    expect(reviewOf('petr')).toBeUndefined();
  });

  it('accepts one review per party – a double submit from two tabs fails', () => {
    asUser('jana', (server) => server.submitReview(LADDER_LOAN, FIVE_STARS));
    expect(errorCodeOf(() => asUser('jana', (server) => server.submitReview(LADDER_LOAN, FIVE_STARS)))).toBe('ALREADY_RATED');
  });

  it('validates the stars and refuses loans that have not ended or are not the user’s', () => {
    for (const stars of [0, 6, 2.5]) {
      expect(errorCodeOf(() => asUser('jana', (server) => server.submitReview(LADDER_LOAN, { stars, comment: '' })))).toBe(
        'VALIDATION_FAILED',
      );
    }
    expect(errorCodeOf(() => asUser('jana', (server) => server.submitReview('loan-102', FIVE_STARS)))).toBe('INVALID_STATE');
    expect(errorCodeOf(() => asUser('hana', (server) => server.submitReview(LADDER_LOAN, FIVE_STARS)))).toBe('NOT_FOUND');
  });

  it(`closes the window ${String(RATING_WINDOW_DAYS)} days after the return and publishes a lone review`, () => {
    advanceDays(RATING_WINDOW_DAYS - 7 + 1);
    expect(errorCodeOf(() => asUser('jana', (server) => server.submitReview(LADDER_LOAN, FIVE_STARS)))).toBe(
      'RATING_WINDOW_CLOSED',
    );
    const overview = reviewOf('jana');
    expect(overview?.review).toMatchObject({ isOpen: false, counterpartReview: { stars: 5 } });
    expect(asUser('jana', (server) => server.getCurrentUser())).toMatchObject({ rating: 4.9, reviewCount: 3 });
  });
});
