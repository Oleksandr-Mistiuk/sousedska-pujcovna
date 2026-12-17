import { CategoryForm } from '../components/building/CategoryForm.tsx';
import { GlobalCategoryTable } from '../components/platform/GlobalCategoryTable.tsx';
import { Alert } from '../components/ui/Alert.tsx';
import { LoadingIndicator } from '../components/ui/LoadingIndicator.tsx';
import { PageHeader } from '../components/ui/PageHeader.tsx';
import { useGlobalCategories } from '../hooks/usePlatform.ts';
import { getErrorMessage } from '../utils/errorMessages.ts';

/** Platform-wide code lists of the global administrator: category templates for all buildings. */
export function CodeListsPage() {
  const { categories, pendingCategoryId, create, remove } = useGlobalCategories();

  return (
    <>
      <PageHeader title="Číselníky" description="Globální kategorie, které správci domů přebírají do svého katalogu" />
      <div className="flex flex-col gap-4">
        <Alert tone="info">
          Kategorie domů jsou kopie. Změna číselníku se projeví u nově přidaných kategorií, stávající nabídky zůstanou
          beze změny.
        </Alert>
        {categories.error !== undefined && <Alert tone="danger">{getErrorMessage(categories.error)}</Alert>}
        {categories.data ? (
          <GlobalCategoryTable
            categories={categories.data}
            pendingCategoryId={pendingCategoryId}
            onDelete={(category) => void remove(category)}
          />
        ) : (
          categories.error === undefined && <LoadingIndicator label="Načítání číselníku…" />
        )}
        <CategoryForm title="Přidat globální kategorii" isSaving={pendingCategoryId !== null} onCreate={create} />
      </div>
    </>
  );
}
