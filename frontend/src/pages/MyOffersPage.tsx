import { Link } from 'react-router';
import { HouseRulesCard } from '../components/offers/HouseRulesCard.tsx';
import { OfferCard } from '../components/offers/OfferCard.tsx';
import { Alert } from '../components/ui/Alert.tsx';
import { buttonClassNames } from '../components/ui/buttonStyles.ts';
import { EmptyState } from '../components/ui/EmptyState.tsx';
import { Icon } from '../components/ui/Icon.tsx';
import { LoadingIndicator } from '../components/ui/LoadingIndicator.tsx';
import { PageHeader } from '../components/ui/PageHeader.tsx';
import { useHouseRules } from '../hooks/useHouseRules.ts';
import { useMyOffers } from '../hooks/useMyOffers.ts';
import { getErrorMessage } from '../utils/errorMessages.ts';

/** UC12 – the owner's offers: state, loans, days of personal use; the house rules alongside. */
export function MyOffersPage() {
  const { offers, pendingItemId, pause, activate } = useMyOffers();
  const rules = useHouseRules();

  return (
    <>
      <PageHeader
        title="Moje nabídky"
        description="Předměty, které nabízíte sousedům v domě"
        actions={
          <Link to="/offers/new" className={buttonClassNames('primary')}>
            <Icon name="plus" />
            Přidat předmět
          </Link>
        }
      />

      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
        <div>
          {offers.error !== undefined && <Alert tone="danger">{getErrorMessage(offers.error)}</Alert>}
          {!offers.data && offers.error === undefined && <LoadingIndicator label="Načítání nabídek…" />}
          {offers.data &&
            (offers.data.length === 0 ? (
              <EmptyState
                title="Zatím nic nenabízíte"
                description="Vrtačka ve sklepě by mohla pomoct sousedům."
                action={
                  <Link to="/offers/new" className={buttonClassNames('primary')}>
                    Přidat první předmět
                  </Link>
                }
              />
            ) : (
              offers.data.map((offer) => (
                <OfferCard
                  key={offer.item.id}
                  offer={offer}
                  isProcessing={pendingItemId === offer.item.id}
                  onPause={() => void pause(offer.item)}
                  onActivate={() => void activate(offer.item)}
                />
              ))
            ))}
        </div>

        {rules.data && <HouseRulesCard rules={rules.data} />}
      </div>
    </>
  );
}
