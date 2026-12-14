import { formatCzk } from '../../utils/format.ts';

/** Two amounts side by side: what the owner keeps and what the borrower gets back. */
export function DepositSplit({ ownerAmount, deposit }: { ownerAmount: number; deposit: number }) {
  return (
    <div className="mt-2 grid grid-cols-2 gap-3 rounded-[10px] bg-surface px-3.5 py-2.5">
      <span className="text-sm text-muted">
        Vlastníkovi
        <b className="block text-xl text-ink">{formatCzk(ownerAmount)}</b>
      </span>
      <span className="text-right text-sm text-muted">
        Vypůjčiteli
        <b className="block text-xl text-ink">{formatCzk(deposit - ownerAmount)}</b>
      </span>
    </div>
  );
}
