import { Link } from 'react-router';
import { Icon } from './Icon.tsx';

export function BackLink({ to, label }: { to: string; label: string }) {
  return (
    <Link to={to} className="mb-1.5 inline-flex min-h-10 items-center gap-1.5 font-semibold text-muted hover:text-ink">
      <Icon name="arrowLeft" size={18} />
      {label}
    </Link>
  );
}
