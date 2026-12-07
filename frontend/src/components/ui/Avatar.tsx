import { classNames } from '../../utils/classNames.ts';
import { initials } from '../../utils/format.ts';

const TONES = [
  'bg-accent-soft text-accent-ink',
  'bg-primary-soft text-primary-ink',
  'bg-success-soft text-success-ink',
  'bg-warning-soft text-warning-ink',
] as const;

function toneFor(userId: string): string {
  let hash = 0;
  for (let index = 0; index < userId.length; index += 1) hash += userId.charCodeAt(index);
  return TONES[hash % TONES.length] ?? TONES[0];
}

export function Avatar({ userId, fullName }: { userId: string; fullName: string }) {
  return (
    <span
      aria-hidden="true"
      className={classNames(
        'grid size-10.5 flex-none place-items-center rounded-full text-[15px] font-bold',
        toneFor(userId),
      )}
    >
      {initials(fullName)}
    </span>
  );
}
