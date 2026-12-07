/** Joins class names, skipping falsy ones: `cx(s.card, active && s.active)`. */
export function cx(...classes: (string | false | null | undefined)[]): string {
  return classes.filter(Boolean).join(' ')
}
