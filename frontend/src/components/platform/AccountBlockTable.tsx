import type { AccountBlock } from '../../types/platform.ts';
import { dateOfTimestamp, formatDate } from '../../utils/date.ts';
import { BLOCK_KIND_LABELS } from '../../utils/platformMessages.ts';
import { Button } from '../ui/Button.tsx';
import { DataTable } from '../ui/DataTable.tsx';

interface AccountBlockTableProps {
  blocks: AccountBlock[];
  pendingBlockId: string | null;
  onUnblock: (block: AccountBlock) => void;
}

export function AccountBlockTable({ blocks, pendingBlockId, onUnblock }: AccountBlockTableProps) {
  return (
    <DataTable
      columns={['Hodnota', 'Typ', 'Důvod', 'Od', 'Akce']}
      rows={blocks.map((block) => ({
        key: block.id,
        cells: [
          <b key="value" className="break-all">
            {block.value}
          </b>,
          BLOCK_KIND_LABELS[block.kind],
          block.reason,
          formatDate(dateOfTimestamp(block.createdAt)),
          <Button
            key="unblock"
            variant="secondary"
            size="sm"
            disabled={pendingBlockId === block.id}
            onClick={() => {
              onUnblock(block);
            }}
          >
            Odblokovat
          </Button>,
        ],
      }))}
    />
  );
}
