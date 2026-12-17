import type { CandidacyCriterion } from '../../types/community.ts';
import { classNames } from '../../utils/classNames.ts';
import { describeCriterion } from '../../utils/communityMessages.ts';
import { Icon } from '../ui/Icon.tsx';

/** Conditions of an application for the administrator role with the resident's own values (UC15). */
export function CandidacyCriteriaList({ criteria }: { criteria: CandidacyCriterion[] }) {
  return (
    <ul className="mb-3.5 flex flex-col gap-2">
      {criteria.map((criterion) => (
        <li key={criterion.kind} className="flex items-start gap-2.5">
          <span
            className={classNames(
              'mt-0.5 grid size-6 flex-none place-items-center rounded-full',
              criterion.isMet ? 'bg-success-soft text-success-ink' : 'bg-danger-soft text-danger-ink',
            )}
          >
            <Icon name={criterion.isMet ? 'check' : 'close'} size={16} />
          </span>
          <span>
            {describeCriterion(criterion)}
            <span className="sr-only">{criterion.isMet ? ' – splněno' : ' – nesplněno'}</span>
          </span>
        </li>
      ))}
    </ul>
  );
}
