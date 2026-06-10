import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";
import type { Locale } from "@/lib/i18n/config";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

// es-US keeps USD formatting ($1,234.56) while localizing month names etc.
const intlLocale: Record<Locale, string> = { en: "en-US", es: "es-US" };

export function formatCurrency(cents: number, locale: Locale = "en") {
  return new Intl.NumberFormat(intlLocale[locale], {
    style: "currency",
    currency: "USD",
  }).format(cents / 100);
}

export function formatDate(
  value: string | Date | null | undefined,
  locale: Locale = "en"
) {
  if (!value) return "—";
  return new Date(value).toLocaleDateString(intlLocale[locale], {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}
