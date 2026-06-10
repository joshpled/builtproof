/** Replace {placeholders} in a translated template: t("Hi {name}", { name }) */
export function t(template: string, vars: Record<string, string | number>): string {
  return template.replace(/\{(\w+)\}/g, (match, key) =>
    key in vars ? String(vars[key]) : match
  );
}

/** Minimal plural helper — EN and ES share the one/other rule. */
export function plural(n: number, forms: { one: string; other: string }): string {
  return t(n === 1 ? forms.one : forms.other, { count: n });
}

/**
 * Map a server-action error CODE to a localized message. Unknown/absent codes fall
 * back to the generic string, so a stale code can never leak raw text to the user.
 */
export function errMsg(
  errors: Record<string, string>,
  code: string | undefined
): string {
  if (code && code in errors) return errors[code];
  return errors.generic;
}
