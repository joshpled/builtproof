import type { MaterialStore } from "@/lib/constants";

// Shared money math for materials lists (cents in, cents out) so the editor,
// the PDFs, and the server action all agree.

export type CalcItem = {
  qty: number;
  store: MaterialStore;
  hd_price: number | null;
  lowes_price: number | null;
  unit_cost: number;
  markup_pct?: number | null;
};

export function lineCost(i: CalcItem) {
  return Math.round((i.qty || 0) * (i.unit_cost || 0));
}

// Money saved by buying at the cheaper big-box store, when both prices are known.
export function itemSavings(i: CalcItem) {
  const hd = i.hd_price ?? 0;
  const lo = i.lowes_price ?? 0;
  if (hd > 0 && lo > 0) return Math.round((i.qty || 0) * Math.abs(hd - lo));
  return 0;
}

export function listCost(items: CalcItem[]) {
  return items.reduce((s, i) => s + lineCost(i), 0);
}

export function listSavings(items: CalcItem[]) {
  return items.reduce((s, i) => s + itemSavings(i), 0);
}

export function storeTotal(items: CalcItem[], store: MaterialStore) {
  return items.filter((i) => i.store === store).reduce((s, i) => s + lineCost(i), 0);
}

// Internal marked-up total used for the single "Materials" line on a document.
export function markedUpTotal(items: CalcItem[], listMarkup: number) {
  return items.reduce((s, i) => {
    const mk = i.markup_pct ?? listMarkup ?? 0;
    return s + Math.round((i.qty || 0) * (i.unit_cost || 0) * (1 + mk / 100));
  }, 0);
}
