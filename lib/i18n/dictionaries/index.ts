import type { Locale } from "../config";
import { en, type Messages } from "./en";
import { es } from "./es";

export type { Messages };
export const dictionaries: Record<Locale, Messages> = { en, es };
