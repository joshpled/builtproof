import { cookies } from "next/headers";
import { resolveTheme, THEME_COOKIE, type Theme } from "./theme";

/** Resolve the UI theme on the server: cookie → profile value → dark. */
export async function getTheme(profileValue?: unknown): Promise<Theme> {
  const cookieValue = (await cookies()).get(THEME_COOKIE)?.value;
  return resolveTheme(cookieValue, profileValue);
}
