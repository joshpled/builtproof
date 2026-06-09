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
