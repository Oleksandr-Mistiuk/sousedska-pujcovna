import type { DisputeDetail } from '../../types/dispute.ts';
import { formatDateRange } from '../../utils/date.ts';
import { formatCzk } from '../../utils/format.ts';
import { Card } from '../ui/Card.tsx';
import { SummaryList } from '../ui/SummaryList.tsx';

/** Who claims what – the damage protocol of the case file. */
export function DisputeProtocol({ detail }: { detail: DisputeDetail }) {
  const { dispute, loan, owner, borrower } = detail;
  return (
    <Card title="Protokol o škodě" className="mb-3.5">
      <SummaryList
        rows={[
          { label: 'Vlastník (iniciátor)', value: `${owner.fullName} · byt ${owner.flatNumber}` },
          { label: 'Vypůjčitel', value: `${borrower.fullName} · byt ${borrower.flatNumber}` },
          { label: 'Termín výpůjčky', value: formatDateRange(loan) },
          { label: 'Zadržená kauce', value: formatCzk(dispute.deposit) },
          { label: 'Požadovaná srážka', value: formatCzk(dispute.claimAmount) },
        ]}
      />
      <p className="mt-3">{dispute.description}</p>
    </Card>
  );
}
