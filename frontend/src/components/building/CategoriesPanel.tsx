import { useManagedCategories } from '../../hooks/useBuildingCatalog.ts';
import { useGlobalCategoryTemplates } from '../../hooks/usePlatform.ts';
import { getErrorMessage } from '../../utils/errorMessages.ts';
import { Alert } from '../ui/Alert.tsx';
import { LoadingIndicator } from '../ui/LoadingIndicator.tsx';
import { CategoryForm } from './CategoryForm.tsx';
import { CategoryTable } from './CategoryTable.tsx';

/** "Nastavení katalogu a kategorií" tab of UC13. */
export function CategoriesPanel() {
  const { categories, pendingCategoryId, create, remove } = useManagedCategories();
  const templates = useGlobalCategoryTemplates();

  return (
    <div className="flex flex-col gap-4">
      {categories.error !== undefined && <Alert tone="danger">{getErrorMessage(categories.error)}</Alert>}
      {categories.data ? (
        <CategoryTable
          entries={categories.data}
          pendingCategoryId={pendingCategoryId}
          onDelete={(category) => void remove(category)}
        />
      ) : (
        categories.error === undefined && <LoadingIndicator label="Načítání kategorií…" />
      )}
      <CategoryForm
        title="Přidat kategorii"
        isSaving={pendingCategoryId !== null}
        templates={templates.data}
        onCreate={create}
      />
      <p className="-mt-2 text-[13px] text-muted">
        Při psaní názvu nabízíme kategorie z celoplatformního číselníku i s doporučenou kauci.
      </p>
    </div>
  );
}
