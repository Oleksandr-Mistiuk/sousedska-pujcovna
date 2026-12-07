import type { LoanConflict } from '../types/loan.ts';
import { formatShortDate } from './date.ts';

/** Czech description of a conflict between a loan request and another reservation. */
export function describeConflict(conflict: LoanConflict): string {
  const borrower = conflict.borrowerName ?? 'jiný soused';
  switch (conflict.kind) {
    case 'OWNER_BLOCK':
      return `Termín se překrývá s vaším vlastním použitím (${formatShortDate(conflict.from)} – ${formatShortDate(conflict.to)}).`;
    case 'APPROVED_LOAN':
      return `Termín koliduje se schválenou výpůjčkou (${borrower}).`;
    case 'PENDING_LOAN':
      return `Na stejný termín čeká i žádost od ${borrower}. Schválením jedné z nich se druhá stane kolizní.`;
  }
}
