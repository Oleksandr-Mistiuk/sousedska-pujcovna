import type { ItemModeration } from '../../types/item.ts';
import { dateOfTimestamp, formatDate } from '../../utils/date.ts';
import { Alert } from '../ui/Alert.tsx';

interface ModerationNoticeProps {
  moderation: ItemModeration;
  className?: string | undefined;
}

/** Tells the owner why an administrator hid the offer (UC13). */
export function ModerationNotice({ moderation, className }: ModerationNoticeProps) {
  const hiddenOn = formatDate(dateOfTimestamp(moderation.hiddenAt));
  return (
    <Alert tone="danger" className={className}>
      Správce domu nabídku {hiddenOn} skryl z katalogu. Důvod: {`„${moderation.reason}“`} Upravte ji podle pravidel
      domu a domluvte se se správcem na jejím obnovení.
    </Alert>
  );
}
