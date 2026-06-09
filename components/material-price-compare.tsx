"use client";

import { ExternalLink } from "lucide-react";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import { homeDepotUrl, lowesUrl, STORE_BRAND } from "@/lib/materials/links";
import { type MaterialStore } from "@/lib/constants";
import { useDict } from "@/lib/i18n/client";
import { t } from "@/lib/i18n/t";

type Props = {
  name: string;
  model: string | null;
  store: MaterialStore;
  hdPrice: number | null; // cents
  lowesPrice: number | null; // cents
  otherPrice: number | null; // cents (used when store === "other")
  hdStoreId: string | null;
  lowesStoreId: string | null;
  zip: string | null;
  disabled?: boolean;
  onStore: (s: MaterialStore) => void;
  onHd: (cents: number | null) => void;
  onLowes: (cents: number | null) => void;
  onOther: (cents: number | null) => void;
};

const dollars = (c: number | null) => (c == null ? "" : (c / 100).toFixed(2));
const parse = (s: string) =>
  s.trim() === "" ? null : Math.max(0, Math.round(Number(s) * 100));

// Manual price entry + one-click deep links to each store. The app highlights
// the cheaper store and lets the user pick which one to buy from.
export function MaterialPriceCompare(p: Props) {
  const d = useDict();
  const links = {
    home_depot: homeDepotUrl(p.name, p.model, p.hdStoreId),
    lowes: lowesUrl(p.name, p.model, p.lowesStoreId),
  };
  const prices: Record<"home_depot" | "lowes", number | null> = {
    home_depot: p.hdPrice,
    lowes: p.lowesPrice,
  };
  const valid = (["home_depot", "lowes"] as const).filter(
    (k) => (prices[k] ?? 0) > 0
  );
  const cheaper =
    valid.length === 2
      ? prices.home_depot! <= prices.lowes!
        ? "home_depot"
        : "lowes"
      : null;

  function openBoth() {
    if (!p.name.trim()) return;
    window.open(links.home_depot, "_blank", "noopener");
    window.open(links.lowes, "_blank", "noopener");
  }

  return (
    <div className="space-y-2">
      <div className="grid grid-cols-2 gap-2">
        {(["home_depot", "lowes"] as const).map((k) => {
          const brand = STORE_BRAND[k];
          const chosen = p.store === k;
          const isCheaper = cheaper === k;
          const set = k === "home_depot" ? p.onHd : p.onLowes;
          return (
            <div
              key={k}
              className={cn(
                "rounded-[--radius] border p-2",
                chosen ? "border-accent ring-1 ring-accent" : "border-border"
              )}
            >
              <div className="mb-1 flex items-center justify-between">
                <span className="text-xs font-bold" style={{ color: brand.bg }}>
                  {brand.label}
                </span>
                <a
                  href={links[k]}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-muted hover:text-ink"
                  aria-label={t(d.priceCompare.viewOn, { store: brand.label })}
                  title={t(d.priceCompare.viewOn, { store: brand.label })}
                >
                  <ExternalLink size={14} />
                </a>
              </div>
              <div className="flex items-center gap-1">
                <span className="text-xs text-muted">$</span>
                <Input
                  type="number"
                  min={0}
                  step="0.01"
                  inputMode="decimal"
                  disabled={p.disabled}
                  className={cn(
                    "h-8 text-right text-sm",
                    isCheaper && "font-bold text-success"
                  )}
                  placeholder="0.00"
                  value={dollars(prices[k])}
                  onChange={(e) => set(parse(e.target.value))}
                />
              </div>
              <button
                type="button"
                disabled={p.disabled}
                onClick={() => p.onStore(chosen ? "unset" : k)}
                className={cn(
                  "mt-1 w-full rounded-[--radius] px-2 py-1 text-[11px] font-semibold uppercase tracking-wide transition-colors",
                  chosen
                    ? "bg-accent text-accent-fg"
                    : "bg-bg text-muted hover:text-ink"
                )}
              >
                {chosen
                  ? d.priceCompare.picked
                  : isCheaper
                    ? d.priceCompare.pickCheaper
                    : d.priceCompare.pick}
              </button>
            </div>
          );
        })}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2">
        <button
          type="button"
          onClick={openBoth}
          disabled={p.disabled || !p.name.trim()}
          className="inline-flex items-center gap-1 text-xs font-medium text-accent hover:underline disabled:opacity-40"
        >
          <ExternalLink size={12} /> {d.priceCompare.openBoth}
        </button>
        <label className="flex items-center gap-1.5 text-xs text-muted">
          <input
            type="checkbox"
            checked={p.store === "other"}
            disabled={p.disabled}
            onChange={(e) => p.onStore(e.target.checked ? "other" : "unset")}
          />
          {d.priceCompare.otherSource}
        </label>
        {p.store === "other" && (
          <div className="flex items-center gap-1">
            <span className="text-xs text-muted">$</span>
            <Input
              type="number"
              min={0}
              step="0.01"
              inputMode="decimal"
              disabled={p.disabled}
              className="h-8 w-24 text-right text-sm"
              placeholder="0.00"
              value={dollars(p.otherPrice)}
              onChange={(e) => p.onOther(parse(e.target.value))}
            />
          </div>
        )}
      </div>

      {p.zip ? (
        <p className="text-[10px] text-muted">
          {t(d.priceCompare.pricesForZip, { zip: p.zip })}
        </p>
      ) : (
        <p className="text-[10px] text-muted">{d.priceCompare.zipTip}</p>
      )}
    </div>
  );
}
