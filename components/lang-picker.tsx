"use client";

import { locales, type Locale } from "@/lib/i18n/config";
import { cn } from "@/lib/utils";

/**
 * Controlled EN | ES segmented control for per-document language —
 * what a PDF/signing page is generated in, independent of the UI language.
 */
export function LangPicker({
  value,
  onChange,
  label,
  disabled = false,
}: {
  value: Locale;
  onChange: (lang: Locale) => void;
  label: string;
  disabled?: boolean;
}) {
  return (
    <div
      role="group"
      aria-label={label}
      className="inline-flex overflow-hidden rounded-[--radius] border border-border text-sm font-semibold"
    >
      {locales.map((l) => (
        <button
          key={l}
          type="button"
          disabled={disabled}
          onClick={() => onChange(l)}
          aria-pressed={l === value}
          className={cn(
            "px-3 py-1.5 uppercase transition-colors",
            l === value
              ? "bg-charcoal text-charcoal-fg"
              : "bg-surface text-muted hover:text-fg"
          )}
        >
          {l}
        </button>
      ))}
    </div>
  );
}
