import type { Item } from '../../types/item.ts';
import { formatDailyFee, formatDayCount, formatDeposit } from '../../utils/format.ts';
import { Card } from '../ui/Card.tsx';
import { SummaryList } from '../ui/SummaryList.tsx';

export function ItemInfoCard({ item }: { item: Item }) {
  return (
    <Card title="Popis">
      <p className="mb-3">{item.description}</p>
      <SummaryList
        rows={[
          { label: 'Denní poplatek', value: formatDailyFee(item.dailyFee) },
          { label: 'Vratná kauce', value: formatDeposit(item.deposit) },
          { label: 'Max. délka výpůjčky', value: formatDayCount(item.maxLoanDays) },
          { label: 'Místo předání', value: item.pickupLocation },
        ]}
      />
    </Card>
  );
}
