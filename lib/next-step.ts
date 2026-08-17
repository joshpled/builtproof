/* Derives "where is this job in the money flow and what's the one next step"
   from its documents — the ground truth — for the guided-flow card on the job
   page. Mirrors the story the landing demos tell: proposal → sent → signed →
   paid. Receipts and voided docs never drive the flow. */

export type FlowDoc = {
  id: string;
  type: string; // proposal | invoice | receipt
  status: string; // draft | sent | accepted | paid | void
  total: number; // cents
  signed_at: string | null;
  sign_token: string | null;
};

export type FlowActionKey =
  | "buildProposal"
  | "addLineItems"
  | "sendForSignature"
  | "getItSigned"
  | "recordPayment"
  | "markJobPaid"
  | "allDone";

/** 0 = nothing yet; 1 = proposal exists; 2 = sent; 3 = signed; 4 = paid. */
export type Milestone = 0 | 1 | 2 | 3 | 4;

export type Flow = {
  milestone: Milestone;
  action: FlowActionKey;
  /** The doc the action points at (null for buildProposal/markJobPaid/allDone). */
  docId: string | null;
};

const JOB_SETTLED = ["paid", "closed"];

export function deriveFlow(docs: FlowDoc[], jobStatus: string): Flow {
  // The user marked the job settled — the money story is over, whatever the
  // documents say. Never tell them to start quoting finished work.
  if (JOB_SETTLED.includes(jobStatus)) {
    return { milestone: 4, action: "allDone", docId: null };
  }

  // Most recent money doc drives the flow (callers pass docs newest-first).
  const doc = docs.find(
    (m) => (m.type === "proposal" || m.type === "invoice") && m.status !== "void"
  );

  if (!doc) {
    // Receipt on file = money already collected (quick cash jobs skip the
    // proposal entirely) — the remaining step is settling the job itself.
    const receipt = docs.find((m) => m.type === "receipt" && m.status !== "void");
    if (receipt) return { milestone: 4, action: "markJobPaid", docId: receipt.id };
    return { milestone: 0, action: "buildProposal", docId: null };
  }

  const paid = doc.status === "paid";
  const signed = paid || doc.signed_at !== null || doc.status === "accepted";
  const sent = signed || doc.sign_token !== null || doc.status === "sent";

  if (paid) return { milestone: 4, action: "markJobPaid", docId: doc.id };
  if (signed) return { milestone: 3, action: "recordPayment", docId: doc.id };
  if (sent) {
    // Invoices are for collecting, not signing — once out the door, the next
    // step is money (also covers partial payments, which keep status "sent").
    return doc.type === "invoice"
      ? { milestone: 2, action: "recordPayment", docId: doc.id }
      : { milestone: 2, action: "getItSigned", docId: doc.id };
  }
  if (doc.total === 0) return { milestone: 1, action: "addLineItems", docId: doc.id };
  return { milestone: 1, action: "sendForSignature", docId: doc.id };
}
