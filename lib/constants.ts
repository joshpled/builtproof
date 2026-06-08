export const JOB_STATUSES = [
  "lead",
  "quoted",
  "scheduled",
  "in_progress",
  "completed",
  "paid",
  "closed",
] as const;
export type JobStatus = (typeof JOB_STATUSES)[number];

export const DOC_TYPES = ["proposal", "invoice", "receipt"] as const;
export type DocType = (typeof DOC_TYPES)[number];

export const DOC_STATUSES = [
  "draft",
  "sent",
  "accepted",
  "paid",
  "void",
] as const;
export type DocStatus = (typeof DOC_STATUSES)[number];

export function titleCase(s: string) {
  return s.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
}

export const MATERIAL_STORES = ["unset", "home_depot", "lowes", "other"] as const;
export type MaterialStore = (typeof MATERIAL_STORES)[number];

export const MATERIAL_STORE_LABELS: Record<MaterialStore, string> = {
  unset: "—",
  home_depot: "Home Depot",
  lowes: "Lowe's",
  other: "Other",
};

// Stores the user can buy from (excludes the "unset" placeholder).
export const PICKUP_STORES = ["home_depot", "lowes", "other"] as const;

export const MATERIAL_LIST_STATUSES = ["open", "ordered", "archived"] as const;
export type MaterialListStatus = (typeof MATERIAL_LIST_STATUSES)[number];
