import { AccountBlockForm } from '../components/platform/AccountBlockForm.tsx';
import { AccountBlockTable } from '../components/platform/AccountBlockTable.tsx';
import { Alert } from '../components/ui/Alert.tsx';
import { EmptyState } from '../components/ui/EmptyState.tsx';
import { LoadingIndicator } from '../components/ui/LoadingIndicator.tsx';
import { PageHeader } from '../components/ui/PageHeader.tsx';
import { useAccountBlocks } from '../hooks/usePlatform.ts';
import { getErrorMessage } from '../utils/errorMessages.ts';

/** Platform-wide blocks of e-mail addresses and IP ranges that may not register. */
export function AccountBlocksPage() {
  const { blocks, pendingBlockId, create, remove } = useAccountBlocks();

  return (
    <>
      <PageHeader title="Blokace účtů" description="Blokace e-mailu nebo rozsahu IP adres napříč platformou" />
      <div className="flex flex-col gap-4">
        {blocks.error !== undefined && <Alert tone="danger">{getErrorMessage(blocks.error)}</Alert>}
        {!blocks.data && blocks.error === undefined && <LoadingIndicator label="Načítání blokací…" />}
        {blocks.data &&
          (blocks.data.length === 0 ? (
            <EmptyState title="Žádné blokace" description="Registrovat se může kdokoli s ověřeným bydlištěm." />
          ) : (
            <AccountBlockTable blocks={blocks.data} pendingBlockId={pendingBlockId} onUnblock={(block) => void remove(block)} />
          ))}
        <AccountBlockForm isSaving={pendingBlockId !== null} onCreate={create} />
        <p className="text-[13px] text-muted">
          Zablokovaný e-mail ani adresa z blokovaného rozsahu se nemůže znovu zaregistrovat. Existující účty v domě
          řeší jejich lokální správce (deaktivace).
        </p>
      </div>
    </>
  );
}
