import type { InviteCode } from '../../types/community.ts';
import { Button } from '../ui/Button.tsx';
import { Card } from '../ui/Card.tsx';

interface InviteCodeCardProps {
  code: InviteCode | undefined;
  isRegenerating: boolean;
  onRegenerate: (code: InviteCode) => void;
}

/** UC14/UC16 – the invite code from the notice board verifies neighbours without the queue. */
export function InviteCodeCard({ code, isRegenerating, onRegenerate }: InviteCodeCardProps) {
  return (
    <Card title="Domovní kód" className="mb-3.5">
      <p className="mb-3 text-muted">
        Sousedé, kteří při registraci zadají platný kód z domovní nástěnky, jsou ověřeni automaticky bez fronty.
      </p>
      <p className="mb-3 rounded-[10px] border border-dashed border-line bg-surface px-3.5 py-2.5 font-mono text-xl font-bold tracking-wider">
        {code?.code ?? '…'}
      </p>
      <Button
        variant="secondary"
        size="sm"
        disabled={!code || isRegenerating}
        onClick={() => {
          if (code) onRegenerate(code);
        }}
      >
        Vygenerovat nový kód
      </Button>
      <p className="mt-2 text-[13px] text-muted">Starý kód přestane platit okamžitě, i pro rozepsané registrace.</p>
    </Card>
  );
}
