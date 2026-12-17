import { HouseRulesCard } from '../components/offers/HouseRulesCard.tsx';
import { CommunityRoleCard } from '../components/profile/CommunityRoleCard.tsx';
import { ProfileSummary } from '../components/profile/ProfileSummary.tsx';
import { ReceivedReviewsCard } from '../components/profile/ReceivedReviewsCard.tsx';
import { Alert } from '../components/ui/Alert.tsx';
import { LoadingIndicator } from '../components/ui/LoadingIndicator.tsx';
import { PageHeader } from '../components/ui/PageHeader.tsx';
import { useProfile } from '../hooks/useProfile.ts';
import { getErrorMessage } from '../utils/errorMessages.ts';

/** "Můj profil" – the public part of the account and the way to the role of a local administrator (UC15). */
export function ProfilePage() {
  const { profile, isProcessing, apply, respond } = useProfile();
  const data = profile.data;

  return (
    <>
      <PageHeader title="Můj profil" description="Veřejná část účtu, kterou vidí sousedé" />
      {profile.error !== undefined && <Alert tone="danger">{getErrorMessage(profile.error)}</Alert>}
      {!data && profile.error === undefined && <LoadingIndicator label="Načítání profilu…" />}
      {data && (
        <div className="grid items-start gap-3.5 lg:grid-cols-2">
          <div className="min-w-0">
            <ProfileSummary user={data.user} buildingName={data.buildingName} />
            <ReceivedReviewsCard reviews={data.reviews} />
          </div>
          <div className="min-w-0">
            <CommunityRoleCard
              profile={data}
              isProcessing={isProcessing}
              onApply={() => void apply()}
              onRespond={(accept) => {
                if (data.candidacy) void respond(data.candidacy, accept);
              }}
            />
            <HouseRulesCard rules={data.rules} />
          </div>
        </div>
      )}
    </>
  );
}
