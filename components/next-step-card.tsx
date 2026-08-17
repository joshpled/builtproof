import Link from "next/link";
import { ArrowRight, Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import { updateJobStatus } from "@/app/(app)/jobs/actions";
import { createDocument } from "@/app/(app)/documents/actions";
import { deriveFlow, type FlowActionKey, type FlowDoc } from "@/lib/next-step";
import { getDict } from "@/lib/i18n/server";
import { cn } from "@/lib/utils";

/* The guided-flow card from the landing demos, on the real job page: a
   4-milestone pipeline (proposal → sent → signed → paid) and the one obvious
   next action as a big accent button. Flow state comes from the documents —
   see lib/next-step.ts. */
export async function NextStepCard({
  jobId,
  jobStatus,
  docs,
}: {
  jobId: string;
  jobStatus: string;
  docs: FlowDoc[];
}) {
  const d = await getDict();
  const flow = deriveFlow(docs, jobStatus);

  const steps = [
    d.pdf.proposal,
    d.statuses.doc.sent,
    d.signControls.signed,
    d.statuses.doc.paid,
  ];

  // Exhaustive over the link-style actions: adding a FlowActionKey without a
  // CTA (or a form/terminal branch below) fails tsc instead of rendering a
  // pipeline with no next step. buildProposal/markJobPaid post forms instead —
  // creation is a mutation and must never hang off a prefetchable link.
  const cta: Record<
    Exclude<FlowActionKey, "buildProposal" | "markJobPaid" | "allDone">,
    { label: string; href: string }
  > = {
    addLineItems: { label: d.nextStep.addLineItems, href: `/documents/${flow.docId}` },
    sendForSignature: {
      label: d.signControls.sendForSignature,
      href: `/documents/${flow.docId}`,
    },
    getItSigned: { label: d.nextStep.getItSigned, href: `/documents/${flow.docId}` },
    recordPayment: {
      label: d.documents.recordPayment,
      href: `/documents/${flow.docId}#payments`,
    },
  };

  return (
    <div className="animate-fade-in-up mb-6 rounded-(--radius) border border-border bg-surface p-5">
      <p className="label-industrial mb-4">{d.nextStep.title}</p>

      <ol className="mb-5 flex">
        {steps.map((label, i) => {
          const done = flow.milestone > i;
          const current = flow.milestone === i;
          return (
            <li key={label} className="relative flex flex-1 flex-col items-center gap-1.5">
              {i > 0 && (
                <span
                  aria-hidden
                  className={cn(
                    "absolute right-1/2 top-3.5 h-0.5 w-full",
                    done ? "bg-success" : "bg-border"
                  )}
                />
              )}
              <span
                className={cn(
                  "relative z-10 flex h-7 w-7 items-center justify-center rounded-full text-sm font-bold",
                  done && "bg-success text-white",
                  current &&
                    "border-2 border-accent bg-surface text-accent shadow-[0_0_14px_var(--color-accent-glow)]",
                  !done && !current && "border border-border bg-surface text-muted"
                )}
                aria-current={current ? "step" : undefined}
              >
                {done ? <Check size={14} strokeWidth={3} /> : i + 1}
              </span>
              <span className={cn("text-xs", current ? "font-semibold" : "text-muted")}>
                {label}
              </span>
            </li>
          );
        })}
      </ol>

      {flow.action === "allDone" ? (
        <p className="flex items-center justify-center gap-2 py-1 font-semibold text-success">
          <Check size={18} strokeWidth={3} /> {d.nextStep.allDone}
        </p>
      ) : flow.action === "markJobPaid" ? (
        <form action={updateJobStatus.bind(null, jobId, "paid")}>
          <Button size="lg" className="w-full">
            {d.nextStep.markJobPaid} <Check size={18} />
          </Button>
        </form>
      ) : flow.action === "buildProposal" ? (
        <form action={createDocument.bind(null, jobId, "proposal")}>
          <Button size="lg" className="w-full">
            {d.nextStep.buildProposal} <ArrowRight size={18} />
          </Button>
        </form>
      ) : (
        <Link href={cta[flow.action].href} className="block">
          <Button size="lg" className="w-full">
            {cta[flow.action].label} <ArrowRight size={18} />
          </Button>
        </Link>
      )}
    </div>
  );
}
