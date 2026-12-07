type ClassValue = string | false | null | undefined;

/** Joins truthy class names into a single string. */
export function classNames(...values: ClassValue[]): string {
  return values.filter(Boolean).join(' ');
}
