import { useNavigate, useParams } from 'react-router';
import { ModerationNotice } from '../components/offers/ModerationNotice.tsx';
import { OfferForm } from '../components/offers/OfferForm.tsx';
import { initialOfferFormValues } from '../components/offers/offerFormValues.ts';
import { OwnerBlocksCard } from '../components/offers/OwnerBlocksCard.tsx';
import { BackLink } from '../components/ui/BackLink.tsx';
import { EmptyState } from '../components/ui/EmptyState.tsx';
import { LoadingIndicator } from '../components/ui/LoadingIndicator.tsx';
import { PageHeader } from '../components/ui/PageHeader.tsx';
import { useOfferEditor } from '../hooks/useOfferEditor.ts';
import type { Item } from '../types/item.ts';
import { getErrorMessage } from '../utils/errorMessages.ts';

function headerOf(item: Item | null): { title: string; description: string } {
  if (item === null) {
    return {
      title: 'Přidat předmět',
      description: 'Nabídněte věc, kterou mohou sousedé potřebovat. Pole s hvězdičkou jsou povinná.',
    };
  }
  if (item.status === 'DRAFT') {
    return { title: 'Dokončit koncept', description: 'Doplňte povinné údaje a nabídku publikujte do katalogu domu.' };
  }
  return { title: 'Upravit předmět', description: 'Změny se okamžitě projeví v detailu předmětu v katalogu.' };
}

/** UC11 – adding an offer (`/offers/new`), UC12 – editing it and blocking days (`/offers/:itemId/edit`). */
export function OfferFormPage() {
  const { itemId = null } = useParams();
  const editor = useOfferEditor(itemId);
  const navigate = useNavigate();
  const item = editor.data?.offer?.item ?? null;
  const header = headerOf(item);

  return (
    <>
      <BackLink to="/offers" label="Moje nabídky" />
      <PageHeader title={header.title} description={header.description} />

      {editor.error !== undefined && !editor.data ? (
        <EmptyState title="Nabídku nelze zobrazit" description={getErrorMessage(editor.error)} />
      ) : editor.data ? (
        <div className="flex flex-col gap-7">
          {item?.moderation && <ModerationNotice moderation={item.moderation} className="max-w-190" />}
          <OfferForm
            // A newer version of the offer (changed elsewhere) starts the form over from the current data.
            key={item ? `${item.id}-${String(item.version)}` : 'new'}
            initialValues={initialOfferFormValues(item, editor.data.rules)}
            categories={editor.data.categories}
            rules={editor.data.rules}
            canStayDraft={item === null || item.status === 'DRAFT'}
            isSaving={editor.isSaving}
            saveError={editor.saveError}
            onSave={(input, publish) => {
              void editor.save(input, publish).then((saved) => {
                if (!saved) return;
                // A newly published offer is shown as neighbours will see it.
                void navigate(item === null && saved.status === 'ACTIVE' ? `/items/${saved.id}` : '/offers');
              });
            }}
          />
          {item && <OwnerBlocksCard item={item} onItemChanged={editor.reload} />}
        </div>
      ) : (
        <LoadingIndicator label="Načítání formuláře…" />
      )}
    </>
  );
}
