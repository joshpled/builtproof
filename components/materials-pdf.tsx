"use client";

import { Document, Page, Text, View, StyleSheet } from "@react-pdf/renderer";
import { formatCurrency } from "@/lib/utils";
import type { MaterialStore } from "@/lib/constants";
import { defaultLocale, type Locale } from "@/lib/i18n/config";
import { dictionaries } from "@/lib/i18n/dictionaries";
import { lineCost, listCost, listSavings } from "@/lib/materials/calc";

export type MaterialsPdfItem = {
  name: string;
  model: string | null;
  qty: number;
  unit: string | null;
  store: MaterialStore;
  hd_price: number | null;
  lowes_price: number | null;
  unit_cost: number;
};

export type MaterialsPdfData = {
  listName: string;
  orgName: string;
  zip: string | null;
  items: MaterialsPdfItem[];
  /** Language the PDF is rendered in — independent of the UI language. */
  lang?: Locale;
};

const s = StyleSheet.create({
  page: { padding: 40, fontSize: 9, color: "#1c1917", fontFamily: "Helvetica" },
  between: { flexDirection: "row", justifyContent: "space-between", alignItems: "flex-start" },
  brand: { fontSize: 18, fontFamily: "Helvetica-Bold", color: "#27272a" },
  accent: { color: "#ea580c" },
  docType: { fontSize: 14, fontFamily: "Helvetica-Bold", textTransform: "uppercase" },
  muted: { color: "#78716c" },
  internal: { fontSize: 7, color: "#a8a29e", textTransform: "uppercase", letterSpacing: 1, marginTop: 2 },
  section: { marginTop: 20 },
  th: { flexDirection: "row", borderBottomWidth: 1, borderColor: "#27272a", paddingBottom: 4, fontFamily: "Helvetica-Bold" },
  td: { flexDirection: "row", borderBottomWidth: 1, borderColor: "#e7e5e4", paddingVertical: 5 },
  cItem: { flex: 1, paddingRight: 4 },
  cQty: { width: 32, textAlign: "right" },
  cUnit: { width: 34, textAlign: "left", paddingLeft: 4 },
  cStore: { width: 58 },
  cNum: { width: 52, textAlign: "right" },
  totals: { marginTop: 12, marginLeft: "auto", width: 220 },
  totalRow: { flexDirection: "row", justifyContent: "space-between", paddingVertical: 2 },
  grand: { flexDirection: "row", justifyContent: "space-between", paddingTop: 6, marginTop: 4, borderTopWidth: 1, borderColor: "#27272a", fontFamily: "Helvetica-Bold", fontSize: 11 },
  save: { color: "#16a34a", fontFamily: "Helvetica-Bold" },
});

export function MaterialsPDF({ data }: { data: MaterialsPdfData }) {
  const lang = data.lang ?? defaultLocale;
  const d = dictionaries[lang];
  const cost = listCost(data.items);
  const savings = listSavings(data.items);

  return (
    <Document>
      <Page size="A4" style={s.page}>
        <View style={s.between}>
          <View>
            <Text style={s.brand}>
              Built<Text style={s.accent}>proof</Text>
            </Text>
            <Text style={[s.muted, { marginTop: 4 }]}>{data.orgName}</Text>
          </View>
          <View style={{ alignItems: "flex-end" }}>
            <Text style={s.docType}>{d.materialsPdf.materials}</Text>
            <Text style={s.muted}>{data.listName}</Text>
            {data.zip ? <Text style={s.muted}>{d.materialsPdf.zip} {data.zip}</Text> : null}
            <Text style={s.internal}>{d.materialsPdf.internalNote}</Text>
          </View>
        </View>

        <View style={s.section}>
          <View style={s.th}>
            <Text style={s.cItem}>{d.materialsPdf.item}</Text>
            <Text style={s.cQty}>{d.materialsPdf.qty}</Text>
            <Text style={s.cUnit}>{d.materialsPdf.unit}</Text>
            <Text style={s.cStore}>{d.materialsPdf.store}</Text>
            <Text style={s.cNum}>{d.stores.home_depot}</Text>
            <Text style={s.cNum}>{d.stores.lowes}</Text>
            <Text style={s.cNum}>{d.materialsPdf.cost}</Text>
            <Text style={s.cNum}>{d.materialsPdf.line}</Text>
          </View>
          {data.items.map((i, idx) => (
            <View style={s.td} key={idx} wrap={false}>
              <View style={s.cItem}>
                <Text>{i.name || "—"}</Text>
                {i.model ? <Text style={s.muted}>{i.model}</Text> : null}
              </View>
              <Text style={s.cQty}>{i.qty}</Text>
              <Text style={s.cUnit}>{i.unit ?? ""}</Text>
              <Text style={s.cStore}>{d.stores[i.store]}</Text>
              <Text style={s.cNum}>{i.hd_price ? formatCurrency(i.hd_price, lang) : "—"}</Text>
              <Text style={s.cNum}>{i.lowes_price ? formatCurrency(i.lowes_price, lang) : "—"}</Text>
              <Text style={s.cNum}>{i.unit_cost ? formatCurrency(i.unit_cost, lang) : "—"}</Text>
              <Text style={s.cNum}>{formatCurrency(lineCost(i), lang)}</Text>
            </View>
          ))}

          <View style={s.totals}>
            <View style={s.totalRow}>
              <Text style={s.muted}>{d.materialsPdf.materialCost}</Text>
              <Text>{formatCurrency(cost, lang)}</Text>
            </View>
            {savings > 0 ? (
              <View style={s.totalRow}>
                <Text style={s.muted}>{d.materialsPdf.savedByComparing}</Text>
                <Text style={s.save}>{formatCurrency(savings, lang)}</Text>
              </View>
            ) : null}
            <View style={s.grand}>
              <Text>{d.materialsPdf.total}</Text>
              <Text>{formatCurrency(cost, lang)}</Text>
            </View>
          </View>
        </View>
      </Page>
    </Document>
  );
}
