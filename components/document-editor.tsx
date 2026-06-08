"use client";

import { useState } from "react";
import Link from "next/link";
import { Plus, Trash2, Download, Save, ListChecks } from "lucide-react";
import { useAutosave } from "@/lib/use-autosave";
import { SaveStatusBadge } from "@/components/save-status";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select } from "@/components/ui/select";
import { formatCurrency } from "@/lib/utils";
import { DOC_STATUSES, titleCase, type DocStatus } from "@/lib/constants";
import { saveDocument } from "@/app/(app)/documents/actions";
import { DocumentPDF, type PdfData } from "@/components/document-pdf";

type Row = { description: string; qty: number; unitPrice: number }; // unitPrice in dollars

type Party = { name: string; address: string | null; phone: string | null; email: string | null };

export function DocumentEditor({
  docId,
  type,
  number,
  issuedDate,
  org,
  customer,
  initial,
  locked = false,
  signature = null,
  materialsLine = null,
}: {
  docId: string;
  type: string;
  number: number | null;
  issuedDate: string | null;
  org: Party;
  customer: Party;
  initial: {
    items: { description: string; qty: number; unit_price: number }[];
    tax: number; // cents
    notes: string | null;
    due_date: string | null;
    status: DocStatus;
  };
  locked?: boolean;
  signature?: { name: string; signed_at: string | null; image: string } | null;
  // Read-only "Materials" line rolled up from a materials list (amount in cents).
  materialsLine?: { description: string; amount: number; listId: string } | null;
}) {
  const [rows, setRows] = useState<Row[]>(
    initial.items.length
      ? initial.items.map((i) => ({ description: i.description, qty: i.qty, unitPrice: i.unit_price / 100 }))
      : [{ description: "", qty: 1, unitPrice: 0 }]
  );
  const [tax, setTax] = useState(initial.tax / 100);
  const [notes, setNotes] = useState(initial.notes ?? "");
  const [dueDate, setDueDate] = useState(initial.due_date ?? "");
  const [status, setStatus] = useState<DocStatus>(initial.status);

  const { status: saveState, schedule, saveNow } = useAutosave(
    () => ({
      items: rows.map((r) => ({
        description: r.description,
        qty: r.qty,
        unit_price: Math.round(r.unitPrice * 100),
      })),
      tax: Math.round(tax * 100),
      notes: notes.trim() || null,
      due_date: dueDate || null,
      status,
    }),
    (payload) => saveDocument(docId, payload),
    { enabled: !locked }
  );
  // Change handlers call setSaved(false); reuse that to trigger debounced autosave.
  const setSaved = (dirty: boolean) => {
    if (!dirty) schedule();
  };

  const rowsSubtotal = rows.reduce((sum, r) => sum + Math.round(r.qty * r.unitPrice * 100), 0);
  const materialsAmount = materialsLine?.amount ?? 0;
  const subtotal = rowsSubtotal + materialsAmount;
  const taxCents = Math.round(tax * 100);
  const total = subtotal + taxCents;

  function setRow(idx: number, patch: Partial<Row>) {
    setRows((rs) => rs.map((r, i) => (i === idx ? { ...r, ...patch } : r)));
    setSaved(false);
  }
  function addRow() {
    setRows((rs) => [...rs, { description: "", qty: 1, unitPrice: 0 }]);
  }
  function removeRow(idx: number) {
    setRows((rs) => (rs.length > 1 ? rs.filter((_, i) => i !== idx) : rs));
    setSaved(false);
  }

  async function download() {
    const { pdf } = await import("@react-pdf/renderer");
    const data: PdfData = {
      type,
      number,
      issued_date: issuedDate,
      due_date: dueDate || null,
      notes: notes.trim() || null,
      subtotal,
      tax: taxCents,
      total,
      org,
      customer,
      items: [
        ...rows
          .filter((r) => r.description.trim() || r.unitPrice > 0)
          .map((r) => ({
            description: r.description,
            qty: r.qty,
            unit_price: Math.round(r.unitPrice * 100),
            amount: Math.round(r.qty * r.unitPrice * 100),
          })),
        ...(materialsLine
          ? [
              {
                description: materialsLine.description,
                qty: 1,
                unit_price: materialsAmount,
                amount: materialsAmount,
              },
            ]
          : []),
      ],
      signature,
    };
    const blob = await pdf(<DocumentPDF data={data} />).toBlob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${type}-${number ?? "draft"}.pdf`;
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="space-y-6">
      <fieldset disabled={locked} className="m-0 space-y-6 border-0 p-0 disabled:opacity-60">
      {/* Line items */}
      <div className="rounded-[--radius] border border-border bg-surface p-5">
        <p className="label-industrial mb-3">Line items</p>
        <div className="space-y-2">
          <div className="hidden grid-cols-12 gap-2 text-xs font-semibold uppercase tracking-wide text-muted sm:grid">
            <span className="col-span-6">Description</span>
            <span className="col-span-2 text-right">Qty</span>
            <span className="col-span-2 text-right">Price</span>
            <span className="col-span-2 text-right">Amount</span>
          </div>
          {rows.map((r, idx) => (
            <div key={idx} className="grid grid-cols-12 items-center gap-2">
              <Input
                className="col-span-12 sm:col-span-6"
                placeholder="Labor, materials…"
                value={r.description}
                onChange={(e) => setRow(idx, { description: e.target.value })}
              />
              <Input
                type="number"
                min={0}
                step="any"
                className="col-span-4 text-right sm:col-span-2"
                value={r.qty}
                onChange={(e) => setRow(idx, { qty: Number(e.target.value) })}
              />
              <Input
                type="number"
                min={0}
                step="0.01"
                className="col-span-4 text-right sm:col-span-2"
                value={r.unitPrice}
                onChange={(e) => setRow(idx, { unitPrice: Number(e.target.value) })}
              />
              <div className="col-span-3 text-right text-sm font-medium sm:col-span-2">
                {formatCurrency(Math.round(r.qty * r.unitPrice * 100))}
              </div>
              <button
                type="button"
                onClick={() => removeRow(idx)}
                className="col-span-1 text-muted hover:text-danger"
                aria-label="Remove row"
              >
                <Trash2 size={16} />
              </button>
            </div>
          ))}
          {materialsLine && (
            <div className="grid grid-cols-12 items-center gap-2 rounded-[--radius] border border-accent/30 bg-accent/10 px-2 py-1.5">
              <div className="col-span-12 sm:col-span-6">
                <span className="text-sm font-medium">{materialsLine.description}</span>
                <Link
                  href={`/materials/${materialsLine.listId}`}
                  className="ml-2 inline-flex items-center gap-0.5 text-xs text-accent hover:underline"
                >
                  <ListChecks size={12} /> from list
                </Link>
              </div>
              <div className="col-span-4 text-right text-sm sm:col-span-2">1</div>
              <div className="col-span-4 text-right text-sm sm:col-span-2">
                {formatCurrency(materialsAmount)}
              </div>
              <div className="col-span-3 text-right text-sm font-medium sm:col-span-2">
                {formatCurrency(materialsAmount)}
              </div>
              <div className="col-span-1" />
            </div>
          )}
        </div>
        <Button type="button" variant="ghost" size="sm" className="mt-3" onClick={addRow}>
          <Plus size={16} /> Add line
        </Button>

        {/* Totals */}
        <div className="mt-4 ml-auto w-full max-w-xs space-y-2 border-t border-border pt-4">
          <div className="flex justify-between text-sm">
            <span className="text-muted">Subtotal</span>
            <span>{formatCurrency(subtotal)}</span>
          </div>
          <div className="flex items-center justify-between text-sm">
            <span className="text-muted">Tax ($)</span>
            <Input
              type="number"
              min={0}
              step="0.01"
              className="h-8 w-24 text-right"
              value={tax}
              onChange={(e) => { setTax(Number(e.target.value)); setSaved(false); }}
            />
          </div>
          <div className="flex justify-between border-t border-border pt-2 text-base font-bold">
            <span>Total</span>
            <span>{formatCurrency(total)}</span>
          </div>
        </div>
      </div>

      {/* Meta */}
      <div className="grid gap-4 rounded-[--radius] border border-border bg-surface p-5 sm:grid-cols-2">
        <div>
          <Label htmlFor="status">Status</Label>
          <Select id="status" value={status} onChange={(e) => { setStatus(e.target.value as DocStatus); setSaved(false); }}>
            {DOC_STATUSES.map((s) => (
              <option key={s} value={s}>{titleCase(s)}</option>
            ))}
          </Select>
        </div>
        <div>
          <Label htmlFor="due">Due date</Label>
          <Input id="due" type="date" value={dueDate} onChange={(e) => { setDueDate(e.target.value); setSaved(false); }} />
        </div>
        <div className="sm:col-span-2">
          <Label htmlFor="notes">Notes</Label>
          <Textarea id="notes" rows={3} value={notes} onChange={(e) => { setNotes(e.target.value); setSaved(false); }} />
        </div>
      </div>
      </fieldset>

      {/* Actions */}
      <div className="flex flex-wrap items-center gap-3">
        {!locked && (
          <>
            <Button type="button" onClick={saveNow} disabled={saveState === "saving"}>
              <Save size={16} /> Save
            </Button>
            <SaveStatusBadge status={saveState} onRetry={saveNow} />
          </>
        )}
        <Button type="button" variant="dark" onClick={download}>
          <Download size={16} /> Download {locked ? "signed PDF" : "PDF"}
        </Button>
      </div>
    </div>
  );
}
