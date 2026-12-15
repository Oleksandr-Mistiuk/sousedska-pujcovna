import { useBookingMonth } from '../../hooks/useItemDetail.ts';
import { useOwnerBlocks } from '../../hooks/useOwnerBlocks.ts';
import type { Item } from '../../types/item.ts';
import { formatDate, formatDateRange, todayIso } from '../../utils/date.ts';
import { getErrorMessage } from '../../utils/errorMessages.ts';
import { OWNER_BLOCK_MAX_DAYS } from '../../utils/offerPolicy.ts';
import { formatDayCount } from '../../utils/format.ts';
import { AvailabilityCalendar } from '../reservation/AvailabilityCalendar.tsx';
import { Alert } from '../ui/Alert.tsx';
import { Badge } from '../ui/Badge.tsx';
import { Button } from '../ui/Button.tsx';
import { Card } from '../ui/Card.tsx';
import { LoadingIndicator } from '../ui/LoadingIndicator.tsx';

interface OwnerBlocksCardProps {
  item: Item;
  /** The item's blocks changed – the page reloads the offer. */
  onItemChanged: () => void;
}

/** UC12 – the owner marks days of personal use; neighbours then cannot reserve them. */
export function OwnerBlocksCard({ item, onItemChanged }: OwnerBlocksCardProps) {
  const blocks = useOwnerBlocks(item, onItemChanged);
  const calendarMonth = useBookingMonth();
  const { selection } = blocks;
  const today = todayIso();
  const upcomingBlocks = item.ownerBlocks.filter((block) => block.to >= today);

  return (
    <Card title="Blokace pro vlastní potřebu" className="max-w-190">
      <p className="mb-3 text-muted">
        Označte v kalendáři první a poslední den, kdy předmět potřebujete sami (nejvýše{' '}
        {formatDayCount(OWNER_BLOCK_MAX_DAYS)} najednou). Sousedé si ho v tu dobu nebudou moci rezervovat.
      </p>

      <div className="max-w-110">
        {blocks.days ? (
          <AvailabilityCalendar
            month={calendarMonth.month}
            days={blocks.days}
            selection={selection}
            canGoToPreviousMonth={calendarMonth.canGoToPreviousMonth}
            canGoToNextMonth={calendarMonth.canGoToNextMonth}
            isDisabled={blocks.isBusy}
            onMonthChange={calendarMonth.shiftMonth}
            onSelectDay={blocks.selectDay}
          />
        ) : blocks.loadError ? (
          <Alert tone="danger">{getErrorMessage(blocks.loadError)}</Alert>
        ) : (
          <LoadingIndicator label="Načítání kalendáře…" />
        )}
      </div>

      {blocks.feedback && (
        <Alert tone={blocks.feedback.tone} className="mt-3">
          {blocks.feedback.message}
        </Alert>
      )}

      {selection && (
        <div className="mt-3 flex flex-wrap items-center gap-2">
          {selection.to === null ? (
            <p>
              Začátek: <b>{formatDate(selection.from)}</b>. Vyberte poslední den – pro jeden den klikněte na stejný den znovu.
            </p>
          ) : (
            <Button disabled={blocks.isBusy} onClick={() => void blocks.confirmSelection()}>
              Zablokovat {formatDateRange({ from: selection.from, to: selection.to })}
            </Button>
          )}
          <Button variant="secondary" disabled={blocks.isBusy} onClick={blocks.clearSelection}>
            Zrušit výběr
          </Button>
        </div>
      )}

      <h3 className="mt-5 mb-2 font-bold">Zablokované termíny</h3>
      {upcomingBlocks.length === 0 ? (
        <p className="text-muted">Zatím nemáte žádný termín pro vlastní potřebu.</p>
      ) : (
        <ul className="divide-y divide-line rounded-[10px] border border-line">
          {upcomingBlocks.map((block) => (
            <li key={block.id} className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2.5">
              <span className="flex flex-wrap items-center gap-2">
                <b className="font-semibold">{formatDateRange(block)}</b>
                <Badge>Vlastní použití</Badge>
              </span>
              <Button variant="secondary" size="sm" disabled={blocks.isBusy} onClick={() => void blocks.removeBlock(block)}>
                Odebrat
              </Button>
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}
