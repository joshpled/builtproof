import { cookies } from "next/headers";
import { defaultLocale, isLocale, LOCALE_COOKIE, type Locale } from "./config";
import { dictionaries, type Messages } from "./dictionaries";

/** Locale for the current request, from the NEXT_LOCALE cookie. */
export async function getLocale(): Promise<Locale> {
  const store = await cookies();
  const value = store.get(LOCALE_COOKIE)?.value;
  return isLocale(value) ? value : defaultLocale;
}

/** Dictionary for the current request's locale. Server components only. */
export async function getDict(): Promise<Messages> {
  return dictionaries[await getLocale()];
}

/** Dictionary for an explicit locale — e.g. a document's own language. */
export function getDictFor(locale: Locale): Messages {
  return dictionaries[locale];
}
