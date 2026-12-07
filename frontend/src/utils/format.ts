const NBSP = ' ';

/** Czech plural form: 1 den, 2–4 dny, 5+ dní. */
export function pluralize(count: number, one: string, few: string, many: string): string {
  if (count === 1) return one;
  if (count >= 2 && count <= 4) return few;
  return many;
}

export function formatCzk(amount: number): string {
  return `${amount.toLocaleString('cs-CZ')}${NBSP}Kč`;
}

export function formatDailyFee(amount: number): string {
  return amount > 0 ? `${formatCzk(amount)} / den` : 'Zdarma';
}

export function formatDeposit(amount: number, emptyLabel = 'Bez kauce'): string {
  return amount > 0 ? formatCzk(amount) : emptyLabel;
}

export function formatDayCount(days: number): string {
  return `${String(days)}${NBSP}${pluralize(days, 'den', 'dny', 'dní')}`;
}

export function formatItemCount(count: number): string {
  return `${String(count)} ${pluralize(count, 'předmět', 'předměty', 'předmětů')}`;
}

export function initials(fullName: string): string {
  return fullName
    .split(' ')
    .map((word) => word.charAt(0))
    .slice(0, 2)
    .join('');
}

export function capitalize(text: string): string {
  return `${text.charAt(0).toUpperCase()}${text.slice(1)}`;
}
