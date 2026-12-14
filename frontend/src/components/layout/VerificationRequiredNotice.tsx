import type { UserStatus } from '../../types/user.ts';
import { Card } from '../ui/Card.tsx';

const NOTICES: Record<Exclude<UserStatus, 'VERIFIED_RESIDENT'>, { title: string; description: string }> = {
  NEW: {
    title: 'Katalog vidí jen ověření sousedé',
    description: 'Nejprve se zaregistrujte a ověřte příslušnost k domu.',
  },
  PENDING_APPROVAL: {
    title: 'Čeká na schválení správcem',
    description:
      'Vaše žádost o vstup do komunity domu byla odeslána lokálnímu správci. Katalog se vám zpřístupní hned po schválení.',
  },
  REJECTED: {
    title: 'Přístup zamítnut',
    description: 'Správce domu vaši žádost zamítl. Pokud jde o omyl, kontaktujte správce domu.',
  },
};

/** Shown instead of resident screens to accounts that are not (yet) verified members of a building. */
export function VerificationRequiredNotice({ status }: { status: UserStatus }) {
  if (status === 'VERIFIED_RESIDENT') return null;
  const notice = NOTICES[status];
  return (
    <Card className="mx-auto max-w-160 py-10 text-center">
      <h1 className="mb-2 text-[clamp(24px,3vw,30px)] font-extrabold tracking-tight">{notice.title}</h1>
      <p className="text-muted">{notice.description}</p>
    </Card>
  );
}
