import { Wrench, FileWarning, ShieldCheck } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { formatCurrency, formatDate } from "@/lib/utils";
import { titleCase } from "@/lib/constants";
import { SignForm } from "./sign-form";
import type { PdfData } from "@/components/document-pdf";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function Shell({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen bg-bg">
      <header className="border-b border-border bg-surface">
        <div className="mx-auto flex h-14 max-w-2xl items-center gap-2 px-4">
          <span className="flex h-8 w-8 items-center justify-center rounded-[--radius] bg-charcoal text-accent">
            <Wrench size={18} />
          </span>
          <span className="font-extrabold tracking-tight">Builtproof</span>
        </div>
      </header>
      <main className="mx-auto max-w-2xl px-4 py-8">{children}</main>
    </div>
  );
}

function Notice({ icon, title, body }: { icon: React.ReactNode; title: string; body: string }) {
  return (
    <div className="rounded-[--radius] border border-border bg-surface p-8 text-center">
      <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-bg text-muted">
        {icon}
      </div>
      <h1 className="text-lg font-bold">{title}</h1>
      <p className="mt-1 text-sm text-muted">{body}</p>
    </div>
  );
}

type DocJson = PdfData & { id: string; status: string; already_signed: boolean };

export default async function SignPage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = await params;

  if (!UUID.test(token)) {
    return (
      <Shell>
        <Notice icon={<FileWarning size={22} />} title="Invalid signing link" body="This link doesn't look right. Ask the sender for a new one." />
      </Shell>
    );
  }

  const supabase = await createClient();
  const { data } = await supabase.rpc("get_document_for_signing", { p_token: token });

  if (!data) {
    return (
      <Shell>
        <Notice icon={<FileWarning size={22} />} title="Document not found" body="This signing link is invalid or has expired." />
      </Shell>
    );
  }

  const doc = data as DocJson;

  if (doc.already_signed) {
    return (
      <Shell>
        <Notice icon={<ShieldCheck size={22} className="text-success" />} title="Already signed" body="This document has already been signed. Thank you!" />
      </Shell>
    );
  }

  const pdf: PdfData = {
    type: doc.type,
    number: doc.number,
    issued_date: doc.issued_date,
    due_date: doc.due_date,
    notes: doc.notes,
    subtotal: doc.subtotal,
    tax: doc.tax,
    total: doc.total,
    org: doc.org,
    customer: doc.customer,
    items: doc.items,
  };

  return (
    <Shell>
      <p className="label-industrial">{doc.org.name}</p>
      <h1 className="text-2xl font-bold tracking-tight">
        {titleCase(doc.type)} #{doc.number}
      </h1>
      <p className="mt-1 text-sm text-muted">
        For {doc.customer.name} · {formatDate(doc.issued_date)}
      </p>

      {/* Read-only summary */}
      <div className="mt-6 overflow-hidden rounded-[--radius] border border-border bg-surface">
        <div className="border-b border-border px-4 py-2 text-xs font-semibold uppercase tracking-wide text-muted">
          <div className="flex justify-between">
            <span>Description</span>
            <span>Amount</span>
          </div>
        </div>
        {doc.items.map((i, idx) => (
          <div key={idx} className="flex justify-between border-b border-border px-4 py-3 text-sm">
            <span>{i.description} <span className="text-muted">× {i.qty}</span></span>
            <span className="font-medium">{formatCurrency(i.amount)}</span>
          </div>
        ))}
        <div className="space-y-1 px-4 py-3 text-sm">
          <div className="flex justify-between text-muted"><span>Subtotal</span><span>{formatCurrency(doc.subtotal)}</span></div>
          <div className="flex justify-between text-muted"><span>Tax</span><span>{formatCurrency(doc.tax)}</span></div>
          <div className="flex justify-between border-t border-border pt-2 text-base font-bold"><span>Total</span><span>{formatCurrency(doc.total)}</span></div>
        </div>
      </div>

      {doc.notes && (
        <div className="mt-4 rounded-[--radius] border border-border bg-surface p-4 text-sm">
          <p className="label-industrial mb-1">Notes</p>
          {doc.notes}
        </div>
      )}

      <SignForm token={token} pdf={pdf} />
    </Shell>
  );
}
