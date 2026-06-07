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
