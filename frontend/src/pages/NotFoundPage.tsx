import { Link } from 'react-router';
import { buttonClassNames } from '../components/ui/buttonStyles.ts';
import { EmptyState } from '../components/ui/EmptyState.tsx';

export function NotFoundPage() {
  return (
    <EmptyState
      title="Stránka nenalezena"
      description="Odkaz je neplatný nebo stránka již neexistuje."
      action={
        <Link to="/catalog" className={buttonClassNames('secondary')}>
          Přejít do katalogu
        </Link>
      }
    />
  );
}
