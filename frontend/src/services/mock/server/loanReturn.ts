import type { IsoDateTime } from '../../../types/common.ts';
import type { Loan } from '../../../types/loan.ts';
import { daysUntil, todayIso } from '../../../utils/date.ts';
import { findUser } from './access.ts';
import { nowIso } from './serverState.ts';

const ON_TIME_SCORE = 100;

/**
 * The item came back to its owner – after a clean return (UC7) or with a reported problem (UC9).
 * Updates the borrower's reliability shown to owners when they decide a request.
 * The caller stores \`returnedAt\` on the loan together with its new state.
 */
export function recordReturn(loan: Loan): { returnedAt: IsoDateTime; daysLate: number } {
  const daysLate = Math.max(0, -daysUntil(loan.to, todayIso()));
  const borrower = findUser(loan.borrowerId);
  const score = daysLate === 0 ? ON_TIME_SCORE : 0;
  const previousRate = borrower.onTimeReturnRate ?? ON_TIME_SCORE;
  borrower.onTimeReturnRate = Math.round(
    (previousRate * borrower.completedLoans + score) / (borrower.completedLoans + 1),
  );
  borrower.completedLoans += 1;
  return { returnedAt: nowIso(), daysLate };
}
