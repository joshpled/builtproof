import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Trash2, ListChecks, Plus } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { getProfile } from "@/lib/data";
import { recordPayment, deleteDocument } from "../actions";
import { createMaterialListForDocument } from "@/app/(app)/materials/actions";
import { DocumentEditor } from "@/components/document-editor";
import { SignControls } from "@/components/sign-controls";
import { Stamp } from "@/components/stamp";
import { PageHeader } from "@/components/page-header";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { formatCurrency, formatDate, staggerDelay } from "@/lib/utils";
import type { DocStatus, DocType } from "@/lib/constants";
import { isLocale } from "@/lib/i18n/config";
import { getDict, getLocale } from "@/lib/i18n/server";
import { plural, t } from "@/lib/i18n/t";

export default async function DocumentDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const profile = await getProfile();
  if (!profile) notFound();
  const d = await getDict();
  const locale = await getLocale();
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
    .select("id, name, material_items(qty, unit_cost)")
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
  const materialCount =
    (materialList?.material_items as { qty: number; unit_cost: number }[] | undefined)
      ?.length ?? 0;
  const materialTotal = materialsRow?.amount ?? 0;

  const paid = (payments ?? []).reduce((s, p) => s + p.amount, 0);
  const balance = doc.total - paid;
  const removeDoc = deleteDocument.bind(null, id, job.id);

  return (
    <div className="mx-auto max-w-4xl">
      <Link href={`/jobs/${job.id}`} className="mb-4 inline-flex items-center gap-1 text-sm text-muted hover:text-ink">
        <ArrowLeft size={16} /> {job.title}
      </Link>
      <PageHeader
        title={`${d.pdf[doc.type as DocType] ?? doc.type} #${doc.number}`}
        subtitle={t(d.documents.forSubtitle, {
          name: job.customers.name,
          date: formatDate(doc.issued_date, locale),
        })}
        action={
          // key={status} remounts the pill so it pops when the status flips
          // (send → Sent, sign → Accepted, payment → Paid) — the demo moment.
          <Badge key={doc.status} tone={doc.status as DocStatus} className="animate-scale-in">
            {d.statuses.doc[doc.status as DocStatus] ?? doc.status}
          </Badge>
        }
      />

      <div className="mb-6">
        <SignControls
          docId={id}
          signedAt={doc.signed_at}
          signerName={signature?.signer_name ?? null}
          signerMethod={signature?.method ?? null}
          docLang={isLocale(doc.lang) ? doc.lang : "en"}
          isEmpty={allItems.length === 0}
          balanceCents={balance}
        />
      </div>

      <DocumentEditor
        docId={id}
        type={doc.type}
        number={doc.number}
        issuedDate={doc.issued_date}
        initialLang={isLocale(doc.lang) ? doc.lang : "en"}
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

      {/* Materials list — collect many items here; bills as one line. No pre-step. */}
      {!doc.signed_at ? (
        materialList ? (
          <div className="mt-6 flex flex-wrap items-center justify-between gap-3 rounded-(--radius) border border-accent/40 bg-accent/10 p-5">
            <div className="flex items-center gap-3">
              <span className="flex h-9 w-9 items-center justify-center rounded-full bg-accent/20 text-accent">
                <ListChecks size={18} />
              </span>
              <div>
                <p className="font-semibold">{d.documents.materialsList}</p>
                <p className="text-sm text-muted">
                  {plural(materialCount, {
                    one: d.documents.itemCountOne,
                    other: d.documents.itemCountOther,
                  })}{" "}
                  · {formatCurrency(materialTotal)} · {d.documents.billsAsOneLineShort}
                </p>
              </div>
            </div>
            <Link href={`/materials/${materialList.id}`}>
              <Button size="sm">
                <ListChecks size={16} /> {d.documents.openList}
              </Button>
            </Link>
          </div>
        ) : (
          <form
            action={createMaterialListForDocument.bind(null, id)}
            className="mt-6 flex flex-wrap items-center justify-between gap-3 rounded-(--radius) border border-dashed border-accent/50 bg-accent/5 p-5"
          >
            <div className="flex items-center gap-3">
              <span className="flex h-9 w-9 items-center justify-center rounded-full bg-accent/15 text-accent">
                <ListChecks size={18} />
              </span>
              <div>
                <p className="font-semibold">{d.documents.buildListTitle}</p>
                <p className="text-sm text-muted">{d.documents.buildListBody}</p>
              </div>
            </div>
            <Button type="submit" size="sm">
              <Plus size={16} /> {d.documents.addMaterialsList}
            </Button>
          </form>
        )
      ) : (
        materialList && (
          <div className="mt-6 flex flex-wrap items-center justify-between gap-3 rounded-(--radius) border border-border bg-surface p-5">
            <p className="text-sm text-muted">
              {d.documents.materialsList} ·{" "}
              {plural(materialCount, {
                one: d.documents.itemCountOne,
                other: d.documents.itemCountOther,
              })}{" "}
              · {formatCurrency(materialTotal)}
            </p>
            <Link href={`/materials/${materialList.id}`}>
              <Button variant="outline" size="sm">
                <ListChecks size={16} /> {d.documents.viewList}
              </Button>
            </Link>
          </div>
        )
      )}

      {/* Payments — only meaningful for invoices/receipts, but allowed for all.
          scroll-mt keeps the #payments anchor target clear of the viewport edge. */}
      <div id="payments" className="mt-6 scroll-mt-6 rounded-(--radius) border border-border bg-surface p-5">
        <div className="flex items-center justify-between gap-3">
          <p className="label-industrial">{d.documents.payments}</p>
          <div className="flex items-center gap-3">
            {/* Status gate keeps the stamp off voided docs that still have payment rows. */}
            {doc.status === "paid" && balance <= 0 && Boolean(payments?.length) && (
              <Stamp tilt="right">{d.statuses.doc.paid}</Stamp>
            )}
            <div className="text-right text-sm">
              <span className="text-muted">{d.documents.balance} </span>
              <span className={balance <= 0 ? "font-bold text-success" : "font-bold"}>
                {formatCurrency(Math.max(balance, 0))}
              </span>
            </div>
          </div>
        </div>

        {payments?.length ? (
          <div className="mt-3 divide-y divide-border">
            {payments.map((p, i) => (
              <div
                key={p.id}
                className="animate-fade-in-up flex items-center justify-between py-2 text-sm"
                style={staggerDelay(i)}
              >
                <span className="flex items-center gap-2">
                  <Badge tone={p.method === "cash" ? "completed" : "sent"}>
                    {p.method === "cash" ? d.documents.cash : d.documents.card}
                  </Badge>
                  {formatDate(p.paid_at, locale)}
                </span>
                <span className="font-medium">{formatCurrency(p.amount)}</span>
              </div>
            ))}
          </div>
        ) : (
          <p className="mt-2 text-sm text-muted">{d.documents.noPayments}</p>
        )}

        {balance > 0 && (
          <form action={recordPayment} className="mt-4 flex flex-wrap items-end gap-3 border-t border-border pt-4">
            <input type="hidden" name="document_id" value={id} />
            <div>
              <Label htmlFor="amount">{d.documents.amountDollars}</Label>
              <Input id="amount" name="amount" type="number" step="0.01" min="0" defaultValue={(balance / 100).toFixed(2)} className="w-32" required />
            </div>
            <div>
              <Label htmlFor="method">{d.documents.method}</Label>
              <Select id="method" name="method" className="w-32" defaultValue="cash">
                <option value="cash">{d.documents.cash}</option>
                <option value="card">{d.documents.card}</option>
              </Select>
            </div>
            <Button type="submit">{d.documents.recordPayment}</Button>
          </form>
        )}
        <p className="mt-3 text-xs text-muted">{d.documents.stripeNote}</p>
      </div>

      {/* Danger — signed documents are permanent legal records */}
      {!doc.signed_at && (
        <form action={removeDoc} className="mt-6">
          <Button type="submit" variant="ghost" size="sm" className="text-danger">
            <Trash2 size={16} /> {d.documents.deleteDocument}
          </Button>
        </form>
      )}
    </div>
  );
}
