// Deep links + branding for the Home Depot / Lowe's price-compare feature.
// We never scrape these sites — we link straight to the item's search page on
// each store so the user can read the real (local) price and type it in.

export const STORE_BRAND: Record<
  "home_depot" | "lowes",
  { label: string; bg: string; fg: string }
> = {
  home_depot: { label: "Home Depot", bg: "#f96302", fg: "#ffffff" },
  lowes: { label: "Lowe's", bg: "#004990", fg: "#ffffff" },
};

function query(name: string, model?: string | null) {
  return encodeURIComponent([name, model].filter(Boolean).join(" ").trim());
}

// Home Depot search results for an item. `storeId` is best-effort: the retailer
// pins local price to the store selected on its site (via cookie), so we also
// surface the configured store/ZIP in the UI so the user can set it once.
export function homeDepotUrl(
  name: string,
  model?: string | null,
  storeId?: string | null
) {
  const base = `https://www.homedepot.com/s/${query(name, model)}`;
  return storeId ? `${base}?storeSelection=${encodeURIComponent(storeId)}` : base;
}

// Lowe's search results for an item.
export function lowesUrl(
  name: string,
  model?: string | null,
  storeId?: string | null
) {
  const base = `https://www.lowes.com/search?searchTerm=${query(name, model)}`;
  return storeId ? `${base}&store=${encodeURIComponent(storeId)}` : base;
}
