"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { Plus, Trash2, Save, Printer, ListChecks, ArrowLeft, Lock } from "lucide-react";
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
  type DocType,
  type MaterialListStatus,
  type MaterialStore,
} from "@/lib/constants";
import type { Locale } from "@/lib/i18n/config";
import { useDict, useLocale } from "@/lib/i18n/client";
import { t } from "@/lib/i18n/t";
import { LangPicker } from "@/components/lang-picker";
import {
  listCost,
  listSavings,
  storeTotal,
  markedUpTotal,
  type CalcItem,
} from "@/lib/materials/calc";
import { saveMaterialList, deleteMaterialList } from "@/app/(app)/materials/actions";
import { useAutosave } from "@/lib/use-autosave";
import { SaveStatusBadge } from "@/components/save-status";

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
  document,
  locked = false,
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
  document: { id: string; type: string; number: number | null } | null;
  locked?: boolean;
}) {
  const d = useDict();
  const uiLocale = useLocale();
  const [name, setName] = useState(initial.name);
  const [markup, setMarkup] = useState(initial.markup_pct);
  const [status, setStatus] = useState<MaterialListStatus>(initial.status);
  const [notes, setNotes] = useState(initial.notes ?? "");
  const [rows, setRows] = useState<Row[]>(
    initial.items.length ? initial.items.map(toRow) : [emptyRow()]
  );
  // Output language for the printable PDFs — independent of the UI language.
  const [pdfLang, setPdfLang] = useState<Locale>(uiLocale);
  const [pending, startTransition] = useTransition();

  const docName = document
    ? `${d.pdf[document.type as DocType] ?? document.type} #${document.number}`
    : d.materials.theDocument;

  const { status: saveState, schedule, saveNow } = useAutosave(
    () => ({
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
    }),
    (payload) => saveMaterialList(listId, payload),
    { delay: 900, enabled: !locked }
  );
  // Change handlers call setSaved(false); reuse that to trigger debounced autosave.
  const setSaved = (dirty: boolean) => {
    if (!dirty) schedule();
  };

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

  function pdfData(): MaterialsPdfData {
    return {
      listName: name || d.materials.materials,
      orgName: org.name,
      zip: org.zip,
      lang: pdfLang,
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

  function removeList() {
    startTransition(async () => {
      await deleteMaterialList(listId);
    });
  }

  return (
    <div className="space-y-6">
      {/* Context banner — this list lives to fill one document */}
      {document && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-(--radius) border border-accent/40 bg-accent/10 p-4">
          <span className="flex items-center gap-2 text-sm">
            <ListChecks size={18} className="text-accent" />
            <span>
              {d.materials.materialsFor}{" "}
              <Link
                href={`/documents/${document.id}`}
                className="font-semibold text-accent hover:underline"
              >
                {docName}
              </Link>
              . {t(d.materials.billsAsOneLine, { amount: formatCurrency(marked) })}
            </span>
          </span>
          <Link href={`/documents/${document.id}`}>
            <Button type="button" variant="outline" size="sm">
              <ArrowLeft size={16} />{" "}
              {t(d.materials.backTo, {
                doc: d.pdf[document.type as DocType] ?? document.type,
              })}
            </Button>
          </Link>
        </div>
      )}

      {locked && (
        <div className="flex items-center gap-2 rounded-(--radius) border border-border bg-bg px-4 py-3 text-sm text-muted">
          <Lock size={16} /> {t(d.materials.lockedNotice, { doc: docName })}
        </div>
      )}

      <fieldset
        disabled={locked}
        className="m-0 space-y-6 border-0 p-0 disabled:opacity-70"
      >
      {/* List meta */}
      <div className="grid gap-4 rounded-(--radius) border border-border bg-surface p-5 sm:grid-cols-3">
        <div className="sm:col-span-1">
          <Label htmlFor="ml-name">{d.materials.listName}</Label>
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
          <Label htmlFor="ml-markup">{d.materials.markupPct}</Label>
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
          <Label htmlFor="ml-status">{d.materials.status}</Label>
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
                {d.statuses.materialList[s]}
              </option>
            ))}
          </Select>
        </div>
      </div>

      {/* Items */}
      <div className="rounded-(--radius) border border-border bg-surface p-5">
        <p className="label-industrial mb-3">{d.materials.materials}</p>
        <div className="space-y-3">
          {rows.map((r, idx) => (
            <div key={idx} className="rounded-(--radius) border border-border p-3">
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
                  aria-label={d.materials.removeMaterial}
                >
                  <Trash2 size={16} />
                </button>
              </div>

              <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-4">
                <Input
                  placeholder={d.materials.modelSku}
                  className="sm:col-span-2"
                  value={r.model ?? ""}
                  onChange={(e) => setRow(idx, { model: e.target.value || null })}
                />
                <Input
                  type="number"
                  min={0}
                  step="any"
                  placeholder={d.materials.qty}
                  value={r.qty}
                  onChange={(e) => setRow(idx, { qty: Number(e.target.value) })}
                />
                <Input
                  placeholder={d.materials.unitPlaceholder}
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
                  {d.materials.markupOverride}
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
          <Plus size={16} /> {d.materials.addMaterial}
        </Button>
      </div>

      {/* Summary */}
      <div className="grid gap-4 rounded-(--radius) border border-border bg-surface p-5 sm:grid-cols-2">
        <div className="space-y-1.5 text-sm">
          <div className="flex justify-between">
            <span className="text-muted">{d.materials.materialCost}</span>
            <span className="font-semibold">{formatCurrency(cost)}</span>
          </div>
          {savings > 0 && (
            <div className="flex justify-between">
              <span className="text-muted">{d.materials.savedByComparing}</span>
              <span className="font-semibold text-success">
                {formatCurrency(savings)}
              </span>
            </div>
          )}
          <div className="flex justify-between border-t border-border pt-1.5">
            <span className="text-muted">{d.materials.billAsOneLine}</span>
            <span className="font-bold">{formatCurrency(marked)}</span>
          </div>
          <p className="text-xs text-muted">
            {t(d.materials.customerSeesLine, {
              name: name || d.materials.materials,
              amount: formatCurrency(marked),
            })}
          </p>
        </div>
        <div className="space-y-1.5 text-sm">
          <p className="label-industrial">{d.materials.costByStore}</p>
          {(["home_depot", "lowes", "other", "unset"] as const).map((st) => {
            const t = storeTotal(calcItems, st);
            if (t <= 0 && st !== "unset") return null;
            return (
              <div key={st} className="flex justify-between">
                <span className="text-muted">
                  {st === "unset" ? d.stores.unassigned : d.stores[st]}
                </span>
                <span>{formatCurrency(t)}</span>
              </div>
            );
          })}
        </div>
      </div>

      {/* Notes */}
      <div className="rounded-(--radius) border border-border bg-surface p-5">
        <Label htmlFor="ml-notes">{d.materials.notes}</Label>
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
      </fieldset>

      {/* Actions */}
      <div className="flex flex-wrap items-center gap-3">
        {!locked && (
          <>
            <Button type="button" onClick={saveNow} disabled={saveState === "saving"}>
              <Save size={16} /> {d.common.save}
            </Button>
            <SaveStatusBadge status={saveState} onRetry={saveNow} />
          </>
        )}
        <Button type="button" variant="dark" onClick={printList}>
          <Printer size={16} /> {d.materials.printList}
        </Button>
        <Button type="button" variant="outline" onClick={printPickup}>
          <ListChecks size={16} /> {d.materials.pickupByStore}
        </Button>
        <div className="flex items-center gap-2">
          <span className="text-sm text-muted">{d.materials.pdfLanguage}</span>
          <LangPicker
            value={pdfLang}
            onChange={setPdfLang}
            label={d.materials.pdfLanguage}
          />
        </div>
      </div>

      {/* Remove */}
      {!locked && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-(--radius) border border-border bg-surface p-4">
          <p className="text-xs text-muted">
            {t(d.materials.savingUpdatesLine, {
              name: name || d.materials.materials,
              doc: docName,
            })}
          </p>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="text-danger"
            onClick={removeList}
            disabled={pending}
          >
            <Trash2 size={16} /> {d.materials.removeList}
          </Button>
        </div>
      )}
    </div>
  );
}
