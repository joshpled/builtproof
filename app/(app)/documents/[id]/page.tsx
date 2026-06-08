import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Trash2, ListChecks } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { getProfile } from "@/lib/data";
import { recordPayment, deleteDocument } from "../actions";
import { DocumentEditor } from "@/components/document-editor";
import { SignControls } from "@/components/sign-controls";
import { PageHeader } from "@/components/page-header";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { formatCurrency, formatDate } from "@/lib/utils";
import { titleCase, type DocStatus } from "@/lib/constants";

export default async function DocumentDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const profile = await getProfile();
  if (!profile) notFound();
  const supabase = await createClient();

  const { data: doc } = await supabase
    .from("documents")
    .select("*, jobs(id, title, customers(name, address, phone, email)), line_items(*)")
    .eq("id", id)
    .single();
  if (!doc) notFound();

  const { data: payments } = await supabase
    .from("payments")
    .select("*")
    .eq("document_id", id)
    .order("created_at", { ascending: false });

  const { data: signature } = await supabase
    .from("signatures")
    .select("signer_name, signed_at, method, signature_image")
    .eq("document_id", id)
    .order("signed_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  // A materials list folded into this document shows as one "Materials" line.
  const { data: materialList } = await supabase
    .from("material_lists")
    .select("id, name")
    .eq("document_id", id)
    .maybeSingle();

  const job = doc.jobs as unknown as {
    id: string;
    title: string;
    customers: { name: string; address: string | null; phone: string | null; email: string | null };
  };
  const allItems = (doc.line_items as unknown as {
    description: string;
    qty: number;
    unit_price: number;
    amount: number;
    position: number;
    material_list_id: string | null;
  }[]).sort((a, b) => a.position - b.position);
  // Manual lines are editable; the materials roll-up renders as a locked row.
  const items = allItems.filter((i) => !i.material_list_id);
  const materialsRow = allItems.find((i) => i.material_list_id) ?? null;

  const paid = (payments ?? []).reduce((s, p) => s + p.amount, 0);
  const balance = doc.total - paid;
  const removeDoc = deleteDocument.bind(null, id, job.id);

  return (
    <div className="mx-auto max-w-4xl">
      <Link href={`/jobs/${job.id}`} className="mb-4 inline-flex items-center gap-1 text-sm text-muted hover:text-ink">
        <ArrowLeft size={16} /> {job.title}
      </Link>
      <PageHeader
        title={`${titleCase(doc.type)} #${doc.number}`}
        subtitle={`For ${job.customers.name} · ${formatDate(doc.issued_date)}`}
        action={<Badge tone={doc.status as DocStatus}>{doc.status}</Badge>}
      />

      <div className="mb-6">
        <SignControls
          docId={id}
          signedAt={doc.signed_at}
          signerName={signature?.signer_name ?? null}
          signerMethod={signature?.method ?? null}
        />
      </div>

      <DocumentEditor
        docId={id}
        type={doc.type}
        number={doc.number}
        issuedDate={doc.issued_date}
        locked={!!doc.signed_at}
        signature={
          signature
            ? {
                name: signature.signer_name,
                signed_at: signature.signed_at,
                image: signature.signature_image,
              }
            : null
        }
        org={{
          name: profile.orgs.name,
          address: profile.orgs.address,
          phone: profile.orgs.phone,
          email: profile.orgs.email,
        }}
        customer={job.customers}
        initial={{
          items,
          tax: doc.tax,
          notes: doc.notes,
          due_date: doc.due_date,
          status: doc.status as DocStatus,
        }}
        materialsLine={
          materialsRow
            ? {
                description: materialsRow.description,
                amount: materialsRow.amount,
                listId: materialsRow.material_list_id!,
              }
            : null
        }
      />

      {materialList && (
        <div className="mt-6 rounded-[--radius] border border-border bg-surface p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="label-industrial">Materials list</p>
              <p className="mt-1 text-sm text-muted">
                Billed as one &ldquo;{materialList.name}&rdquo; line — the itemized list and
                per-store costs stay internal.
              </p>
            </div>
            <Link href={`/materials/${materialList.id}`}>
              <Button variant="outline" size="sm">
                <ListChecks size={16} /> Open list
              </Button>
            </Link>
          </div>
        </div>
      )}

      {/* Payments — only meaningful for invoices/receipts, but allowed for all */}
      <div className="mt-6 rounded-[--radius] border border-border bg-surface p-5">
        <div className="flex items-center justify-between">
          <p className="label-industrial">Payments</p>
          <div className="text-right text-sm">
            <span className="text-muted">Balance: </span>
            <span className={balance <= 0 ? "font-bold text-success" : "font-bold"}>
              {formatCurrency(Math.max(balance, 0))}
            </span>
          </div>
        </div>

        {payments?.length ? (
          <div className="mt-3 divide-y divide-border">
            {payments.map((p) => (
              <div key={p.id} className="flex items-center justify-between py-2 text-sm">
                <span className="flex items-center gap-2">
                  <Badge tone={p.method === "cash" ? "completed" : "sent"}>{p.method}</Badge>
                  {formatDate(p.paid_at)}
                </span>
                <span className="font-medium">{formatCurrency(p.amount)}</span>
              </div>
            ))}
          </div>
        ) : (
          <p className="mt-2 text-sm text-muted">No payments recorded.</p>
        )}

        {balance > 0 && (
          <form action={recordPayment} className="mt-4 flex flex-wrap items-end gap-3 border-t border-border pt-4">
            <input type="hidden" name="document_id" value={id} />
            <div>
              <Label htmlFor="amount">Amount ($)</Label>
              <Input id="amount" name="amount" type="number" step="0.01" min="0" defaultValue={(balance / 100).toFixed(2)} className="w-32" required />
            </div>
            <div>
              <Label htmlFor="method">Method</Label>
              <Select id="method" name="method" className="w-32" defaultValue="cash">
                <option value="cash">Cash</option>
                <option value="card">Card</option>
              </Select>
            </div>
            <Button type="submit">Record payment</Button>
          </form>
        )}
        <p className="mt-3 text-xs text-muted">
          Online card payments (Stripe) arrive in a later release. For now, log cash or card paid directly to you.
        </p>
      </div>

      {/* Danger — signed documents are permanent legal records */}
      {!doc.signed_at && (
        <form action={removeDoc} className="mt-6">
          <Button type="submit" variant="ghost" size="sm" className="text-danger">
            <Trash2 size={16} /> Delete document
          </Button>
        </form>
      )}
    </div>
  );
}
