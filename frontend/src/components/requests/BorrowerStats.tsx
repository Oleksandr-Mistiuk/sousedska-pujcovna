import type { UserSummary } from '../../types/user.ts';

/** Trust indicators of a neighbour asking for a loan. */
export function BorrowerStats({ borrower }: { borrower: UserSummary }) {
  return (
    <p className="my-1.5 flex flex-wrap gap-x-4 gap-y-1 text-sm text-muted">
      <span>
        ★ <b className="font-semibold text-ink">{borrower.rating ?? '–'}</b>
      </span>
      <span>
        Včas vráceno <b className="font-semibold text-ink">{borrower.onTimeReturnRate ?? '–'} %</b>
      </span>
      <span>
        <b className="font-semibold text-ink">{borrower.completedLoans}</b> výpůjček
      </span>
    </p>
  );
}
