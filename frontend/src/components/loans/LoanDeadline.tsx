import type { Loan } from '../../types/loan.ts';
import { daysUntil, todayIso } from '../../utils/date.ts';
import { classNames } from '../../utils/classNames.ts';
import { describeOverdue, describeReturnDeadline } from '../../utils/loanMessages.ts';
import { Icon } from '../ui/Icon.tsx';

/** Return deadline of a running loan; an overdue one is highlighted. */
export function LoanDeadline({ loan }: { loan: Loan }) {
  if (loan.status !== 'ACTIVE' && loan.status !== 'OVERDUE') return null;
  const daysLeft = daysUntil(loan.to, todayIso());
  const isOverdue = loan.status === 'OVERDUE';
  return (
    <p
      className={classNames(
        'mt-2 flex items-center gap-1.5 text-sm font-semibold',
        isOverdue ? 'text-danger-ink' : daysLeft <= 1 ? 'text-warning-ink' : 'text-ink',
      )}
    >
      <Icon name={isOverdue ? 'alert' : 'clock'} size={16} />
      {isOverdue ? describeOverdue(loan.to, -daysLeft) : describeReturnDeadline(loan.to, daysLeft)}
    </p>
  );
}
