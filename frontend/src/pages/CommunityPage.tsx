import { useSearchParams } from 'react-router';
import { MembershipPanel } from '../components/community/MembershipPanel.tsx';
import { ResidentsPanel } from '../components/community/ResidentsPanel.tsx';
import { PageHeader } from '../components/ui/PageHeader.tsx';
import { Tabs } from '../components/ui/Tabs.tsx';
import { useResidentBuilding } from '../hooks/useSession.ts';

type CommunityTab = 'members' | 'residents';

const TAB_OPTIONS: readonly { value: CommunityTab; label: string }[] = [
  { value: 'members', label: 'Čekající sousedé' },
  { value: 'residents', label: 'Obyvatelé a správci' },
];

function tabOf(value: string | null): CommunityTab {
  return TAB_OPTIONS.find((option) => option.value === value)?.value ?? 'members';
}

/** UC15–UC16 – new neighbours, the invite code, residents and administrators of the building. */
export function CommunityPage() {
  const building = useResidentBuilding();
  const [searchParams, setSearchParams] = useSearchParams();
  const tab = tabOf(searchParams.get('tab'));

  return (
    <>
      <PageHeader title="Sousedé a správci" description={building.name} />
      <Tabs
        label="Komunita domu"
        value={tab}
        options={TAB_OPTIONS}
        onChange={(next) => {
          setSearchParams(next === 'members' ? {} : { tab: next }, { replace: true });
        }}
      />
      {tab === 'members' ? <MembershipPanel /> : <ResidentsPanel />}
    </>
  );
}
