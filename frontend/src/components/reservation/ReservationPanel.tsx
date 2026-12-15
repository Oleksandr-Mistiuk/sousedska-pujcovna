import { Link } from 'react-router';
import type { ReservationController } from '../../hooks/useReservationLock.ts';
import type { CatalogItem } from '../../types/item.ts';
import { formatDate, formatDateRange } from '../../utils/date.ts';
import { formatDayCount } from '../../utils/format.ts';
import { LOCK_TTL_MINUTES } from '../../utils/reservationPolicy.ts';
import { Alert } from '../ui/Alert.tsx';
import { Button } from '../ui/Button.tsx';
import { buttonClassNames } from '../ui/buttonStyles.ts';
import { Card } from '../ui/Card.tsx';
import { ReservationRequestForm } from './ReservationRequestForm.tsx';

interface ReservationPanelProps {
  entry: CatalogItem;
  reservation: ReservationController;
}

/** Right-hand panel of the item detail; reflects the current step of the reservation flow. */
export function ReservationPanel({ entry, reservation }: ReservationPanelProps) {
  const { item } = entry;
  const { selection, lock, remainingMs, submittedLoan } = reservation;

  if (entry.isOwnedByCurrentUser) {
    return (
      <Card title="Toto je vaše nabídka">
        <p className="mb-3 text-muted">
          Sousedé si ji rezervují v kalendáři. Žádosti o výpůjčku najdete v sekci Žádosti ke schválení, termíny pro
          vlastní potřebu blokujete v úpravě předmětu.
        </p>
        <Link to={`/offers/${item.id}/edit`} className={buttonClassNames('secondary')}>
          Upravit předmět
        </Link>
      </Card>
    );
  }

  if (item.status !== 'ACTIVE') {
    return <Alert tone="warning">Předmět je dočasně pozastaven vlastníkem a nelze si jej rezervovat.</Alert>;
  }

  if (submittedLoan) {
    return (
      <Card title="Žádost odeslána">
        <Alert tone="success" className="mb-3">
          Termín {formatDateRange(submittedLoan)} čeká na schválení vlastníkem. O rozhodnutí vás budeme informovat.
        </Alert>
        <div className="flex flex-wrap gap-2">
          <Link to={`/messages/${submittedLoan.id}`} className={buttonClassNames('primary')}>
            Otevřít konverzaci
          </Link>
          <Link to="/catalog" className={buttonClassNames('secondary')}>
            Zpět do katalogu
          </Link>
          <Button variant="secondary" onClick={reservation.startNewReservation}>
            Vybrat další termín
          </Button>
        </div>
      </Card>
    );
  }

  if (lock && remainingMs !== null) {
    return (
      <Card title="Shrnutí žádosti">
        <ReservationRequestForm
          item={item}
          lock={lock}
          remainingMs={remainingMs}
          isPending={reservation.isPending}
          onSubmit={reservation.submit}
          onCancel={reservation.cancel}
          onSimulateExpiry={() => void reservation.simulateExpiry()}
        />
      </Card>
    );
  }

  return (
    <Card title="Rezervace">
      {selection ? (
        <p>
          Začátek: <b>{formatDate(selection.from)}</b>. Nyní vyberte poslední den výpůjčky – pro jednodenní výpůjčku
          klikněte na stejný den znovu.
        </p>
      ) : (
        <p className="text-muted">
          Vyberte v kalendáři první a poslední den výpůjčky. Maximální délka je {formatDayCount(item.maxLoanDays)}. Po
          výběru vám termín na {LOCK_TTL_MINUTES} minut podržíme, než žádost odešlete.
        </p>
      )}
      {reservation.isPending && <p className="mt-2 text-sm text-muted">Ověřujeme dostupnost termínu…</p>}
    </Card>
  );
}
