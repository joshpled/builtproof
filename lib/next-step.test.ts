import { describe, it, expect } from "vitest";
import { deriveFlow, type FlowDoc } from "./next-step";

const doc = (over: Partial<FlowDoc> = {}): FlowDoc => ({
  id: "d1",
  type: "proposal",
  status: "draft",
  total: 100_00,
  signed_at: null,
  sign_token: null,
  ...over,
});

describe("deriveFlow", () => {
  it("no documents → build a proposal", () => {
    expect(deriveFlow([], "lead")).toEqual({
      milestone: 0,
      action: "buildProposal",
      docId: null,
    });
  });

  it("voided docs don't drive the flow", () => {
    expect(deriveFlow([doc({ status: "void" })], "lead").action).toBe("buildProposal");
    expect(deriveFlow([doc({ type: "receipt", status: "void" })], "lead").action).toBe(
      "buildProposal"
    );
  });

  it("empty draft → add line items", () => {
    expect(deriveFlow([doc({ total: 0 })], "lead")).toMatchObject({
      milestone: 1,
      action: "addLineItems",
      docId: "d1",
    });
  });

  it("draft with items → send for signature", () => {
    expect(deriveFlow([doc()], "quoted")).toMatchObject({
      milestone: 1,
      action: "sendForSignature",
    });
  });

  it("sent (via token or status) → get it signed", () => {
    expect(deriveFlow([doc({ sign_token: "tok" })], "quoted").action).toBe("getItSigned");
    expect(deriveFlow([doc({ status: "sent" })], "quoted")).toMatchObject({
      milestone: 2,
      action: "getItSigned",
    });
  });

  it("signed (signature or accepted status) → record payment", () => {
    expect(deriveFlow([doc({ signed_at: "2026-06-11" })], "quoted")).toMatchObject({
      milestone: 3,
      action: "recordPayment",
    });
    expect(deriveFlow([doc({ status: "accepted" })], "quoted").milestone).toBe(3);
  });

  it("paid doc but unsettled job → mark the job paid", () => {
    expect(deriveFlow([doc({ status: "paid" })], "in_progress")).toMatchObject({
      milestone: 4,
      action: "markJobPaid",
    });
  });

  it("settled job → all done, regardless of documents", () => {
    expect(deriveFlow([doc({ status: "paid" })], "paid").action).toBe("allDone");
    expect(deriveFlow([doc({ status: "sent" })], "closed").action).toBe("allDone");
    expect(deriveFlow([], "closed")).toMatchObject({ milestone: 4, action: "allDone" });
  });

  it("receipt-only job → mark it paid (cash jobs skip the proposal)", () => {
    expect(deriveFlow([doc({ type: "receipt" })], "in_progress")).toMatchObject({
      milestone: 4,
      action: "markJobPaid",
    });
  });

  it("sent invoice → record payment, not chase a signature", () => {
    expect(deriveFlow([doc({ type: "invoice", status: "sent" })], "in_progress")).toMatchObject({
      milestone: 2,
      action: "recordPayment",
    });
  });

  it("most recent money doc wins (newest-first input)", () => {
    const newerDraftInvoice = doc({ id: "d2", type: "invoice" });
    const olderPaidProposal = doc({ id: "d1", status: "paid" });
    expect(deriveFlow([newerDraftInvoice, olderPaidProposal], "in_progress")).toMatchObject({
      milestone: 1,
      action: "sendForSignature",
      docId: "d2",
    });
  });
});
