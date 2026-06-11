"use client";

import { useEffect, useRef, useState } from "react";
import { Input } from "@/components/ui/input";
import { cn, formatCurrency } from "@/lib/utils";
import { searchMaterials } from "@/app/(app)/materials/actions";
import type { MaterialStore } from "@/lib/constants";
import { useDict } from "@/lib/i18n/client";

export type CatalogHit = {
  name: string;
  model: string | null;
  unit: string | null;
  last_store: MaterialStore;
  last_hd_price: number | null;
  last_lowes_price: number | null;
  last_unit_cost: number | null;
};

// Autocomplete over the org's saved-materials history. No external calls.
export function MaterialCombobox({
  value,
  onChange,
  onSelect,
  placeholder,
  className,
  disabled,
}: {
  value: string;
  onChange: (name: string) => void;
  onSelect: (hit: CatalogHit) => void;
  placeholder?: string;
  className?: string;
  disabled?: boolean;
}) {
  const d = useDict();
  const [open, setOpen] = useState(false);
  const [hits, setHits] = useState<CatalogHit[]>([]);
  const [active, setActive] = useState(-1);
  const boxRef = useRef<HTMLDivElement>(null);
  const skip = useRef(false); // skip the fetch fired by the value change after a pick

  useEffect(() => {
    if (skip.current) {
      skip.current = false;
      return;
    }
    const q = value.trim();
    // Keep all state updates inside the async timeout (never synchronously in
    // the effect body) so short queries clear results without cascading renders.
    const t = setTimeout(async () => {
      if (q.length < 2) {
        setHits([]);
        setOpen(false);
        return;
      }
      const res = (await searchMaterials(q)) as CatalogHit[];
      setHits(res);
      setActive(-1);
      setOpen(res.length > 0);
    }, 200);
    return () => clearTimeout(t);
  }, [value]);

  useEffect(() => {
    function onDoc(e: MouseEvent) {
      if (boxRef.current && !boxRef.current.contains(e.target as Node)) setOpen(false);
    }
    document.addEventListener("mousedown", onDoc);
    return () => document.removeEventListener("mousedown", onDoc);
  }, []);

  function pick(hit: CatalogHit) {
    skip.current = true;
    onSelect(hit);
    setOpen(false);
    setActive(-1);
  }

  function onKeyDown(e: React.KeyboardEvent) {
    if (!open || hits.length === 0) return;
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActive((a) => Math.min(a + 1, hits.length - 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActive((a) => Math.max(a - 1, 0));
    } else if (e.key === "Enter" && active >= 0) {
      e.preventDefault();
      pick(hits[active]);
    } else if (e.key === "Escape") {
      setOpen(false);
    }
  }

  return (
    <div ref={boxRef} className={cn("relative", className)}>
      <Input
        role="combobox"
        aria-expanded={open}
        aria-controls="material-suggestions"
        aria-autocomplete="list"
        autoComplete="off"
        placeholder={placeholder ?? d.priceCompare.materialNamePlaceholder}
        value={value}
        disabled={disabled}
        onChange={(e) => onChange(e.target.value)}
        onFocus={() => hits.length > 0 && setOpen(true)}
        onKeyDown={onKeyDown}
      />
      {open && (
        <ul
          id="material-suggestions"
          role="listbox"
          className="absolute z-20 mt-1 max-h-64 w-full overflow-auto rounded-(--radius) border border-border bg-surface shadow-lg"
        >
          {hits.map((h, i) => {
            const price = h.last_unit_cost || h.last_hd_price || h.last_lowes_price;
            return (
              <li
                key={`${h.name}-${i}`}
                role="option"
                aria-selected={i === active}
                onMouseDown={(e) => {
                  e.preventDefault();
                  pick(h);
                }}
                onMouseEnter={() => setActive(i)}
                className={cn(
                  "flex cursor-pointer items-center justify-between gap-2 px-3 py-2 text-sm",
                  i === active ? "bg-bg" : "hover:bg-bg"
                )}
              >
                <span className="min-w-0">
                  <span className="block truncate font-medium text-ink">{h.name}</span>
                  {h.model && (
                    <span className="block truncate text-xs text-muted">{h.model}</span>
                  )}
                </span>
                <span className="shrink-0 text-right text-xs text-muted">
                  {price ? (
                    <span className="font-medium text-ink">{formatCurrency(price)}</span>
                  ) : null}
                  {h.last_store !== "unset" && (
                    <span className="ml-1">{d.stores[h.last_store]}</span>
                  )}
                </span>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
