import { useState } from 'react';
import { bookingWindow, useItemAvailability } from '../../hooks/useItemDetail.ts';
import { useReservationLock } from '../../hooks/useReservationLock.ts';
import type { CatalogItem } from '../../types/item.ts';
import { compareMonths, shiftMonth } from '../../utils/date.ts';
import { getErrorMessage } from '../../utils/errorMessages.ts';
import { AvailabilityBadge } from '../catalog/AvailabilityBadge.tsx';
import { Alert } from '../ui/Alert.tsx';
import { Card } from '../ui/Card.tsx';
import { ItemPicture } from '../ui/ItemPicture.tsx';
import { LoadingIndicator } from '../ui/LoadingIndicator.tsx';
import { AvailabilityCalendar } from './AvailabilityCalendar.tsx';
import { ItemInfoCard } from './ItemInfoCard.tsx';
import { OwnerCard } from './OwnerCard.tsx';
import { ReservationPanel } from './ReservationPanel.tsx';

/** Item detail with availability calendar and the reservation flow (UC2). */
export function ItemDetailContent({ entry }: { entry: CatalogItem }) {
  const { item } = entry;
  const availability = useItemAvailability(item.id);
  const reservation = useReservationLock({
    item,
    days: availability.data?.days,
    onAvailabilityChange: availability.reload,
  });
  const [{ firstMonth, lastMonth }] = useState(bookingWindow);
  const [month, setMonth] = useState(firstMonth);

  const canReserve = !entry.isOwnedByCurrentUser && item.status === 'ACTIVE';

  return (
    <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)]">
      <div className="flex flex-col gap-4">
        <ItemPicture
          illustration={item.illustration}
          imageUrl={item.imageUrl}
          tone={item.category.tone}
          className="aspect-4/3 rounded-2xl"
        />
        <ItemInfoCard item={item} />
        <OwnerCard owner={entry.owner} />
      </div>

      <div className="flex flex-col gap-4 max-lg:-order-1">
        <div>
          <span className="text-[13px] font-semibold text-muted">{item.category.name}</span>
          <h1 className="mb-2 text-[clamp(26px,3vw,34px)] leading-[1.08] font-extrabold tracking-tight text-balance">
            {item.title}
          </h1>
          <AvailabilityBadge borrowedUntil={entry.borrowedUntil} />
        </div>

        <Card title="Kalendář dostupnosti">
          {availability.data ? (
            <AvailabilityCalendar
              month={month}
              days={availability.data.days}
              selection={reservation.selection}
              canGoToPreviousMonth={compareMonths(month, firstMonth) > 0}
              canGoToNextMonth={compareMonths(month, lastMonth) < 0}
              isDisabled={!canReserve || reservation.isPending}
              onMonthChange={(delta) => {
                setMonth((current) => shiftMonth(current, delta));
              }}
              onSelectDay={reservation.selectDay}
            />
          ) : availability.error ? (
            <Alert tone="danger">{getErrorMessage(availability.error)}</Alert>
          ) : (
            <LoadingIndicator label="Načítání kalendáře…" />
          )}
          {reservation.feedback && (
            <Alert tone={reservation.feedback.tone} className="mt-2.5">
              {reservation.feedback.message}
            </Alert>
          )}
        </Card>

        <ReservationPanel entry={entry} reservation={reservation} />
      </div>
    </div>
  );
}
