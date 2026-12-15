import type { HouseRules } from '../../types/houseRules.ts';
import { dateOfTimestamp, formatDate } from '../../utils/date.ts';
import { formatCzk, formatDayCount } from '../../utils/format.ts';
import { Card } from '../ui/Card.tsx';
import { SummaryList } from '../ui/SummaryList.tsx';

/** Read-only house rules of the building with the limits every offer must respect (UC13). */
export function HouseRulesCard({ rules }: { rules: HouseRules }) {
  return (
    <Card title="Pravidla domu">
      <p className="mb-3 text-[15px] whitespace-pre-line">{rules.text}</p>
      <SummaryList
        className="border-t border-line pt-3 text-[15px]"
        rows={[
          { label: 'Max. délka výpůjčky', value: formatDayCount(rules.maxLoanDays) },
          { label: 'Max. výše kauce', value: formatCzk(rules.maxDeposit) },
        ]}
      />
      <p className="mt-2 text-[13px] text-muted">Aktualizováno {formatDate(dateOfTimestamp(rules.publishedAt))}</p>
    </Card>
  );
}
