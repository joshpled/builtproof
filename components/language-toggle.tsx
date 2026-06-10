"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { locales, type Locale } from "@/lib/i18n/config";
import { useDict, useLocale } from "@/lib/i18n/client";
import { setLocale } from "@/lib/i18n/actions";
import { cn } from "@/lib/utils";

/**
 * EN | ES pill shown in every header. Switches the whole UI language:
 * sets the cookie (+ profile when signed in) and re-renders the tree.
 */
export function LanguageToggle({ className }: { className?: string }) {
  const locale = useLocale();
  const d = useDict();
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  function choose(next: Locale) {
    if (next === locale) return;
    startTransition(async () => {
      await setLocale(next);
      router.refresh();
    });
  }

  return (
    <div
      role="group"
      aria-label={d.common.language}
      className={cn(
        "inline-flex overflow-hidden rounded-full border border-border/60 text-sm font-semibold",
        pending && "opacity-60",
        className
      )}
    >
      {locales.map((l) => (
        <button
          key={l}
          type="button"
          onClick={() => choose(l)}
          disabled={pending}
          aria-pressed={l === locale}
          className={cn(
            "px-3 py-1.5 uppercase transition-colors",
            l === locale
              ? "bg-accent text-accent-fg"
              : "bg-transparent opacity-70 hover:opacity-100"
          )}
        >
          {l}
        </button>
      ))}
    </div>
  );
}
