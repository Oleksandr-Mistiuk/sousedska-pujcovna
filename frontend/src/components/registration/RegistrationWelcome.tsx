import { Button } from '../ui/Button.tsx';
import { Card } from '../ui/Card.tsx';

/** First screen of a newcomer (UC14). */
export function RegistrationWelcome({ onStart }: { onStart: () => void }) {
  return (
    <Card className="max-w-180 py-8">
      <h1 className="mb-2 text-[clamp(26px,3.4vw,36px)] leading-tight font-extrabold tracking-tight text-balance">
        Půjčujte si věci od sousedů z domu
      </h1>
      <p className="mb-5 max-w-150 text-muted">
        Vrtačka, žebřík nebo stan – bez nákupu a bez cesty do půjčovny. Vratná kauce a domovní pravidla chrání
        vlastníky, zaslepené hodnocení buduje férovou důvěru.
      </p>
      <Button onClick={onStart}>Zaregistrovat se</Button>
      <p className="mt-3 text-[13px] text-muted">Přístup mají jen ověření obyvatelé domu.</p>
    </Card>
  );
}
