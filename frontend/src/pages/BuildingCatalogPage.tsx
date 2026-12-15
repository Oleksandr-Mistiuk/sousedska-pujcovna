import { useSearchParams } from 'react-router';
import { CategoriesPanel } from '../components/building/CategoriesPanel.tsx';
import { HouseRulesPanel } from '../components/building/HouseRulesPanel.tsx';
import { ModerationPanel } from '../components/building/ModerationPanel.tsx';
import { PageHeader } from '../components/ui/PageHeader.tsx';
import { Tabs } from '../components/ui/Tabs.tsx';
import { useResidentBuilding } from '../hooks/useSession.ts';

type BuildingCatalogTab = 'categories' | 'rules' | 'moderation';

const TAB_OPTIONS: readonly { value: BuildingCatalogTab; label: string }[] = [
  { value: 'categories', label: 'Nastavení katalogu a kategorií' },
  { value: 'rules', label: 'Pravidla komunity' },
  { value: 'moderation', label: 'Moderace nabídek' },
];

function tabOf(value: string | null): BuildingCatalogTab {
  return TAB_OPTIONS.find((option) => option.value === value)?.value ?? 'categories';
}

/** UC13 – categories, house rules and moderation of offers for the local administrator. */
export function BuildingCatalogPage() {
  const building = useResidentBuilding();
  const [searchParams, setSearchParams] = useSearchParams();
  const tab = tabOf(searchParams.get('tab'));

  return (
    <>
      <PageHeader title="Kategorie a pravidla domu" description={building.name} />
      <Tabs
        label="Nastavení domu"
        value={tab}
        options={TAB_OPTIONS}
        onChange={(next) => {
          setSearchParams(next === 'categories' ? {} : { tab: next }, { replace: true });
        }}
      />
      {tab === 'categories' && <CategoriesPanel />}
      {tab === 'rules' && <HouseRulesPanel />}
      {tab === 'moderation' && <ModerationPanel />}
    </>
  );
}
