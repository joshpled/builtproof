"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import {
  Plus,
  Trash2,
  Save,
  Printer,
  ListChecks,
  FileOutput,
  Link2,
  Unlink,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { MaterialCombobox } from "@/components/material-combobox";
import { MaterialPriceCompare } from "@/components/material-price-compare";
import { MaterialsPDF, type MaterialsPdfData } from "@/components/materials-pdf";
import { PickupListPDF } from "@/components/pickup-list-pdf";
import { formatCurrency } from "@/lib/utils";
import {
  MATERIAL_LIST_STATUSES,
  MATERIAL_STORE_LABELS,
  titleCase,
  type MaterialListStatus,
  type MaterialStore,
} from "@/lib/constants";
import {
  listCost,
  listSavings,
  storeTotal,
  markedUpTotal,
  type CalcItem,
} from "@/lib/materials/calc";
import {
  saveMaterialList,
  attachMaterialsToDocument,
  detachMaterialsFromDocument,
} from "@/app/(app)/materials/actions";

type DbItem = {
  name: string;
  model: string | null;
  qty: number;
  unit: string | null;
  store: MaterialStore;
  hd_price: number | null;
  lowes_price: number | null;
  unit_cost: number;
  markup_pct: number | null;
  notes: string | null;
};

type Row = {
  name: string;
  model: string | null;
  qty: number;
  unit: string | null;
  store: MaterialStore;
  hdPrice: number | null; // cents
  lowesPrice: number | null; // cents
  otherPrice: number | null; // cents (persisted via unit_cost when store === "other")
  markupPct: number | null; // per-item override
  notes: string | null;
};

type DocRef = {
  id: string;
  type: string;
  number: number | null;
  signed_at: string | null;
};

function unitCost(r: Row): number {
  if (r.store === "home_depot") return r.hdPrice ?? 0;
  if (r.store === "lowes") return r.lowesPrice ?? 0;
  if (r.store === "other") return r.otherPrice ?? 0;
  return 0;
}

function toRow(i: DbItem): Row {
  return {
    name: i.name,
    model: i.model,
    qty: Number(i.qty) || 1,
    unit: i.unit,
    store: i.store,
    hdPrice: i.hd_price,
    lowesPrice: i.lowes_price,
    otherPrice: i.store === "other" ? i.unit_cost : null,
    markupPct: i.markup_pct,
    notes: i.notes,
  };
}

const emptyRow = (): Row => ({
  name: "",
  model: null,
  qty: 1,
  unit: null,
  store: "unset",
  hdPrice: null,
  lowesPrice: null,
  otherPrice: null,
  markupPct: null,
  notes: null,
});

function slug(s: string) {
  return s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "list";
}

function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export function MaterialListEditor({
  listId,
  initial,
  org,
  job,
  documents,
  attachedDocumentId,
}: {
  listId: string;
  initial: {
    name: string;
    markup_pct: number;
    status: MaterialListStatus;
    notes: string | null;
    items: DbItem[];
  };
  org: {
    name: string;
    zip: string | null;
    hd_store_id: string | null;
    lowes_store_id: string | null;
  };
  job: { id: string; title: string } | null;
  documents: DocRef[];
  attachedDocumentId: string | null;
}) {
  const [name, setName] = useState(initial.name);
  const [markup, setMarkup] = useState(initial.markup_pct);
  const [status, setStatus] = useState<MaterialListStatus>(initial.status);
  const [notes, setNotes] = useState(initial.notes ?? "");
  const [rows, setRows] = useState<Row[]>(
    initial.items.length ? initial.items.map(toRow) : [emptyRow()]
  );
  const [pending, startTransition] = useTransition();
  const [saved, setSaved] = useState(false);

  const unsignedDocs = documents.filter((d) => !d.signed_at);
  const [targetDoc, setTargetDoc] = useState(unsignedDocs[0]?.id ?? "");
  const attachedDoc = documents.find((d) => d.id === attachedDocumentId) ?? null;

  const calcItems: CalcItem[] = rows.map((r) => ({
    qty: r.qty,
    store: r.store,
    hd_price: r.hdPrice,
    lowes_price: r.lowesPrice,
    unit_cost: unitCost(r),
    markup_pct: r.markupPct,
  }));
  const cost = listCost(calcItems);
  const savings = listSavings(calcItems);
  const marked = markedUpTotal(calcItems, markup);

  function setRow(idx: number, patch: Partial<Row>) {
    setRows((rs) => rs.map((r, i) => (i === idx ? { ...r, ...patch } : r)));
    setSaved(false);
  }
  function addRow() {
    setRows((rs) => [...rs, emptyRow()]);
  }
  function removeRow(idx: number) {
    setRows((rs) => (rs.length > 1 ? rs.filter((_, i) => i !== idx) : rs));
    setSaved(false);
  }

  function save() {
    startTransition(async () => {
      await saveMaterialList(listId, {
        name,
        markup_pct: markup,
        status,
        notes: notes.trim() || null,
        items: rows.map((r) => ({
          name: r.name,
          model: r.model,
          qty: r.qty,
          unit: r.unit,
          store: r.store,
          hd_price: r.hdPrice,
          lowes_price: r.lowesPrice,
          unit_cost: unitCost(r),
          markup_pct: r.markupPct,
          notes: r.notes,
        })),
      });
      setSaved(true);
    });
  }

  function pdfData(): MaterialsPdfData {
    return {
      listName: name || "Materials",
      orgName: org.name,
      zip: org.zip,
      items: rows
        .filter((r) => r.name.trim() || unitCost(r) > 0)
        .map((r) => ({
          name: r.name,
          model: r.model,
          qty: r.qty,
          unit: r.unit,
          store: r.store,
          hd_price: r.hdPrice,
          lowes_price: r.lowesPrice,
          unit_cost: unitCost(r),
        })),
    };
  }

  async function printList() {
    const { pdf } = await import("@react-pdf/renderer");
    const blob = await pdf(<MaterialsPDF data={pdfData()} />).toBlob();
    downloadBlob(blob, `materials-${slug(name)}.pdf`);
  }
  async function printPickup() {
    const { pdf } = await import("@react-pdf/renderer");
    const blob = await pdf(<PickupListPDF data={pdfData()} />).toBlob();
    downloadBlob(blob, `pickup-${slug(name)}.pdf`);
  }

  function attach() {
    if (!targetDoc) return;
    startTransition(async () => {
      await saveMaterialList(listId, {
        name,
        markup_pct: markup,
        status,
        notes: notes.trim() || null,
        items: rows.map((r) => ({
          name: r.name,
          model: r.model,
          qty: r.qty,
          unit: r.unit,
          store: r.store,
          hd_price: r.hdPrice,
          lowes_price: r.lowesPrice,
          unit_cost: unitCost(r),
          markup_pct: r.markupPct,
          notes: r.notes,
        })),
      });
      await attachMaterialsToDocument(listId, targetDoc);
      setSaved(true);
    });
  }
  function detach() {
    if (!attachedDoc) return;
    startTransition(async () => {
      await detachMaterialsFromDocument(listId, attachedDoc.id);
    });
  }

  return (
    <div className="space-y-6">
      {/* List meta */}
      <div className="grid gap-4 rounded-[--radius] border border-border bg-surface p-5 sm:grid-cols-3">
        <div className="sm:col-span-1">
          <Label htmlFor="ml-name">List name</Label>
          <Input
            id="ml-name"
            value={name}
            onChange={(e) => {
              setName(e.target.value);
              setSaved(false);
            }}
          />
        </div>
        <div>
          <Label htmlFor="ml-markup">Markup % (internal)</Label>
          <Input
            id="ml-markup"
            type="number"
            min={0}
            step="0.1"
            value={Number.isFinite(markup) ? markup : 0}
            onChange={(e) => {
              setMarkup(Number(e.target.value));
              setSaved(false);
            }}
          />
        </div>
        <div>
          <Label htmlFor="ml-status">Status</Label>
          <Select
            id="ml-status"
            value={status}
            onChange={(e) => {
              setStatus(e.target.value as MaterialListStatus);
              setSaved(false);
            }}
          >
            {MATERIAL_LIST_STATUSES.map((s) => (
              <option key={s} value={s}>
                {titleCase(s)}
              </option>
            ))}
          </Select>
        </div>
      </div>

      {/* Items */}
      <div className="rounded-[--radius] border border-border bg-surface p-5">
        <p className="label-industrial mb-3">Materials</p>
        <div className="space-y-3">
          {rows.map((r, idx) => (
            <div key={idx} className="rounded-[--radius] border border-border p-3">
              <div className="flex items-start gap-2">
                <div className="flex-1">
                  <MaterialCombobox
                    value={r.name}
                    onChange={(name) => setRow(idx, { name })}
                    onSelect={(hit) =>
                      setRow(idx, {
                        name: hit.name,
                        model: hit.model ?? r.model,
                        unit: hit.unit ?? r.unit,
                        store: hit.last_store,
                        hdPrice: hit.last_hd_price,
                        lowesPrice: hit.last_lowes_price,
                        otherPrice:
                          hit.last_store === "other" ? hit.last_unit_cost : null,
                      })
                    }
                  />
                </div>
                <button
                  type="button"
                  onClick={() => removeRow(idx)}
                  className="mt-2 text-muted hover:text-danger"
                  aria-label="Remove material"
                >
                  <Trash2 size={16} />
                </button>
              </div>

              <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-4">
                <Input
                  placeholder="Model / SKU"
                  className="sm:col-span-2"
                  value={r.model ?? ""}
                  onChange={(e) => setRow(idx, { model: e.target.value || null })}
                />
                <Input
                  type="number"
                  min={0}
                  step="any"
                  placeholder="Qty"
                  value={r.qty}
                  onChange={(e) => setRow(idx, { qty: Number(e.target.value) })}
                />
                <Input
                  placeholder="Unit (ea, box…)"
                  value={r.unit ?? ""}
                  onChange={(e) => setRow(idx, { unit: e.target.value || null })}
                />
              </div>

              <div className="mt-3">
                <MaterialPriceCompare
                  name={r.name}
                  model={r.model}
                  store={r.store}
                  hdPrice={r.hdPrice}
                  lowesPrice={r.lowesPrice}
                  otherPrice={r.otherPrice}
                  hdStoreId={org.hd_store_id}
                  lowesStoreId={org.lowes_store_id}
                  zip={org.zip}
                  onStore={(store) => setRow(idx, { store })}
                  onHd={(hdPrice) => setRow(idx, { hdPrice })}
                  onLowes={(lowesPrice) => setRow(idx, { lowesPrice })}
                  onOther={(otherPrice) => setRow(idx, { otherPrice })}
                />
              </div>

              <div className="mt-2 flex items-center justify-between gap-2 border-t border-border pt-2">
                <label className="flex items-center gap-1 text-xs text-muted">
                  Markup override %
                  <Input
                    type="number"
                    min={0}
                    step="0.1"
                    placeholder={String(markup)}
                    className="h-7 w-16 text-right text-xs"
                    value={r.markupPct ?? ""}
                    onChange={(e) =>
                      setRow(idx, {
                        markupPct:
                          e.target.value === "" ? null : Number(e.target.value),
                      })
                    }
                  />
                </label>
                <span className="text-sm font-medium">
                  {formatCurrency(Math.round(r.qty * unitCost(r)))}
                </span>
              </div>
            </div>
          ))}
        </div>
        <Button type="button" variant="ghost" size="sm" className="mt-3" onClick={addRow}>
          <Plus size={16} /> Add material
        </Button>
      </div>

      {/* Summary */}
      <div className="grid gap-4 rounded-[--radius] border border-border bg-surface p-5 sm:grid-cols-2">
        <div className="space-y-1.5 text-sm">
          <div className="flex justify-between">
            <span className="text-muted">Material cost</span>
            <span className="font-semibold">{formatCurrency(cost)}</span>
          </div>
          {savings > 0 && (
            <div className="flex justify-between">
              <span className="text-muted">Saved by comparing</span>
              <span className="font-semibold text-success">
                {formatCurrency(savings)}
              </span>
            </div>
          )}
          <div className="flex justify-between border-t border-border pt-1.5">
            <span className="text-muted">Bill as 1 line (internal)</span>
            <span className="font-bold">{formatCurrency(marked)}</span>
          </div>
          <p className="text-xs text-muted">
            Customer sees a single &ldquo;{name || "Materials"}&rdquo; line at{" "}
            {formatCurrency(marked)} — markup and per-store costs stay private.
          </p>
        </div>
        <div className="space-y-1.5 text-sm">
          <p className="label-industrial">Cost by store</p>
          {(["home_depot", "lowes", "other", "unset"] as const).map((st) => {
            const t = storeTotal(calcItems, st);
            if (t <= 0 && st !== "unset") return null;
            return (
              <div key={st} className="flex justify-between">
                <span className="text-muted">
                  {st === "unset" ? "Unassigned" : MATERIAL_STORE_LABELS[st]}
                </span>
                <span>{formatCurrency(t)}</span>
              </div>
            );
          })}
        </div>
      </div>

      {/* Notes */}
      <div className="rounded-[--radius] border border-border bg-surface p-5">
        <Label htmlFor="ml-notes">Notes</Label>
        <Textarea
          id="ml-notes"
          rows={2}
          value={notes}
          onChange={(e) => {
            setNotes(e.target.value);
            setSaved(false);
          }}
        />
      </div>

      {/* Actions */}
      <div className="flex flex-wrap items-center gap-3">
        <Button type="button" onClick={save} disabled={pending}>
          <Save size={16} /> {pending ? "Saving…" : saved ? "Saved" : "Save"}
        </Button>
        <Button type="button" variant="dark" onClick={printList}>
          <Printer size={16} /> Print list
        </Button>
        <Button type="button" variant="outline" onClick={printPickup}>
          <ListChecks size={16} /> Pickup by store
        </Button>
      </div>

      {/* Add to a proposal / invoice */}
      <div className="rounded-[--radius] border border-border bg-surface p-5">
        <p className="label-industrial mb-3">Bill on a proposal / invoice</p>
        {attachedDoc ? (
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm">
              Attached to{" "}
              <Link
                href={`/documents/${attachedDoc.id}`}
                className="font-medium text-accent hover:underline"
              >
                {titleCase(attachedDoc.type)} #{attachedDoc.number}
              </Link>{" "}
              as a single {formatCurrency(marked)} line.{" "}
              <span className="text-muted">Save to re-sync after edits.</span>
            </p>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="text-danger"
              onClick={detach}
              disabled={pending}
            >
              <Unlink size={16} /> Remove from document
            </Button>
          </div>
        ) : !job ? (
          <p className="text-sm text-muted">
            This list isn&apos;t linked to a job. Create a materials list from a job to
            bill it on that job&apos;s proposal or invoice.
          </p>
        ) : unsignedDocs.length === 0 ? (
          <p className="text-sm text-muted">
            No open documents on{" "}
            <Link href={`/jobs/${job.id}`} className="text-accent hover:underline">
              {job.title}
            </Link>
            . Create a proposal or invoice first, then attach this list.
          </p>
        ) : (
          <div className="flex flex-wrap items-end gap-3">
            <div>
              <Label htmlFor="ml-doc">Document</Label>
              <Select
                id="ml-doc"
                className="w-56"
                value={targetDoc}
                onChange={(e) => setTargetDoc(e.target.value)}
              >
                {unsignedDocs.map((d) => (
                  <option key={d.id} value={d.id}>
                    {titleCase(d.type)} #{d.number}
                  </option>
                ))}
              </Select>
            </div>
            <Button type="button" variant="dark" onClick={attach} disabled={pending}>
              <FileOutput size={16} /> Add as one line
            </Button>
            <p className="flex items-center gap-1 text-xs text-muted">
              <Link2 size={12} /> Adds &ldquo;{name || "Materials"}&rdquo; ·{" "}
              {formatCurrency(marked)} (incl. {markup}% markup)
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
