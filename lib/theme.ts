export const themes = ["dark", "light"] as const;
export type Theme = (typeof themes)[number];
/** Dark is the default — the app should look like the marketing site promises. */
const defaultTheme: Theme = "dark";
export const THEME_COOKIE = "NEXT_THEME";

export function isTheme(value: unknown): value is Theme {
  return typeof value === "string" && (themes as readonly string[]).includes(value);
}

/** Cookie wins (set on toggle + synced at login), then profile, then dark. */
export function resolveTheme(cookieValue: unknown, profileValue?: unknown): Theme {
  if (isTheme(cookieValue)) return cookieValue;
  if (isTheme(profileValue)) return profileValue;
  return defaultTheme;
}
