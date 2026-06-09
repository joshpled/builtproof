"use client";

import { Document, Page, Text, View, StyleSheet } from "@react-pdf/renderer";
import { formatCurrency } from "@/lib/utils";
import type { MaterialStore } from "@/lib/constants";
import { defaultLocale } from "@/lib/i18n/config";
import { dictionaries } from "@/lib/i18n/dictionaries";
import { t } from "@/lib/i18n/t";
import { lineCost, storeTotal, listSavings } from "@/lib/materials/calc";
import type { MaterialsPdfData, MaterialsPdfItem } from "@/components/materials-pdf";

const GROUPS: MaterialStore[] = ["home_depot", "lowes", "other", "unset"];

const s = StyleSheet.create({
  page: { padding: 40, fontSize: 10, color: "#1c1917", fontFamily: "Helvetica" },
  between: { flexDirection: "row", justifyContent: "space-between", alignItems: "flex-start" },
  brand: { fontSize: 18, fontFamily: "Helvetica-Bold", color: "#27272a" },
  accent: { color: "#ea580c" },
  docType: { fontSize: 14, fontFamily: "Helvetica-Bold", textTransform: "uppercase" },
  muted: { color: "#78716c" },
  save: { color: "#16a34a", fontFamily: "Helvetica-Bold" },
  group: { marginTop: 18 },
  groupHead: { flexDirection: "row", justifyContent: "space-between", borderBottomWidth: 1.5, borderColor: "#27272a", paddingBottom: 4, fontFamily: "Helvetica-Bold", fontSize: 12 },
  td: { flexDirection: "row", alignItems: "center", borderBottomWidth: 1, borderColor: "#e7e5e4", paddingVertical: 6 },
  box: { width: 11, height: 11, borderWidth: 1, borderColor: "#57534e", borderRadius: 2, marginRight: 8 },
  item: { flex: 1 },
  qty: { width: 70, textAlign: "right", color: "#57534e" },
  amt: { width: 70, textAlign: "right" },
  subtotal: { flexDirection: "row", justifyContent: "flex-end", paddingTop: 4, fontFamily: "Helvetica-Bold" },
});

export function PickupListPDF({ data }: { data: MaterialsPdfData }) {
  const lang = data.lang ?? defaultLocale;
  const d = dictionaries[lang];
  const groupLabel = (store: MaterialStore) =>
    store === "unset" ? d.stores.unassigned : d.stores[store];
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
            <Text style={s.docType}>{d.materialsPdf.pickupList}</Text>
            <Text style={s.muted}>{data.listName}</Text>
            {data.zip ? <Text style={s.muted}>{d.materialsPdf.zip} {data.zip}</Text> : null}
            {savings > 0 ? (
              <Text style={[s.save, { marginTop: 4 }]}>
                {t(d.materialsPdf.savingByStore, { amount: formatCurrency(savings, lang) })}
              </Text>
            ) : null}
          </View>
        </View>

        {GROUPS.map((store) => {
          const items = data.items.filter((i) => i.store === store);
          if (items.length === 0) return null;
          return (
            <View style={s.group} key={store} wrap={false}>
              <View style={s.groupHead}>
                <Text>
                  {groupLabel(store)} ({items.length})
                </Text>
                <Text>{formatCurrency(storeTotal(data.items, store), lang)}</Text>
              </View>
              {items.map((i: MaterialsPdfItem, idx) => (
                <View style={s.td} key={idx}>
                  <View style={s.box} />
                  <View style={s.item}>
                    <Text>{i.name || "—"}</Text>
                    {i.model ? <Text style={s.muted}>{i.model}</Text> : null}
                  </View>
                  <Text style={s.qty}>
                    {i.qty}
                    {i.unit ? ` ${i.unit}` : ""}
                  </Text>
                  <Text style={s.amt}>{formatCurrency(lineCost(i), lang)}</Text>
                </View>
              ))}
            </View>
          );
        })}
      </Page>
    </Document>
  );
}
