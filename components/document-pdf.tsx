"use client";

import {
  Document,
  Page,
  Text,
  View,
  Image,
  StyleSheet,
} from "@react-pdf/renderer";
import { formatCurrency, formatDate } from "@/lib/utils";
import type { DocType } from "@/lib/constants";
import { defaultLocale, type Locale } from "@/lib/i18n/config";
import { dictionaries } from "@/lib/i18n/dictionaries";

export type PdfData = {
  type: string;
  /** Language the document is rendered in — independent of the UI language. */
  lang?: Locale;
  number: number | null;
  issued_date: string | null;
  due_date: string | null;
  notes: string | null;
  subtotal: number;
  tax: number;
  total: number;
  org: { name: string; address: string | null; phone: string | null; email: string | null };
  customer: { name: string; address: string | null; phone: string | null; email: string | null };
  items: { description: string; qty: number; unit_price: number; amount: number }[];
  signature?: { name: string; signed_at: string | null; image: string } | null;
};

const s = StyleSheet.create({
  page: { padding: 40, fontSize: 10, color: "#1c1917", fontFamily: "Helvetica" },
  row: { flexDirection: "row" },
  between: { flexDirection: "row", justifyContent: "space-between" },
  brand: { fontSize: 20, fontFamily: "Helvetica-Bold", color: "#27272a" },
  accent: { color: "#ea580c" },
  docType: { fontSize: 16, fontFamily: "Helvetica-Bold", textTransform: "uppercase" },
  muted: { color: "#78716c" },
  label: { color: "#78716c", fontSize: 8, textTransform: "uppercase", marginBottom: 2 },
  section: { marginTop: 24 },
  th: { flexDirection: "row", borderBottomWidth: 1, borderColor: "#27272a", paddingBottom: 4, fontFamily: "Helvetica-Bold" },
  td: { flexDirection: "row", borderBottomWidth: 1, borderColor: "#e7e5e4", paddingVertical: 6 },
  cDesc: { flex: 1 },
  cQty: { width: 50, textAlign: "right" },
  cPrice: { width: 70, textAlign: "right" },
  cAmt: { width: 70, textAlign: "right" },
  totals: { marginTop: 12, marginLeft: "auto", width: 200 },
  totalRow: { flexDirection: "row", justifyContent: "space-between", paddingVertical: 2 },
  grand: { flexDirection: "row", justifyContent: "space-between", paddingTop: 6, marginTop: 4, borderTopWidth: 1, borderColor: "#27272a", fontFamily: "Helvetica-Bold", fontSize: 12 },
  sig: { marginTop: 32, paddingTop: 12, borderTopWidth: 1, borderColor: "#e7e5e4" },
  sigImg: { width: 180, height: 60, objectFit: "contain" },
});

export function DocumentPDF({ data }: { data: PdfData }) {
  const lang = data.lang ?? defaultLocale;
  const d = dictionaries[lang];
  return (
    <Document>
      <Page size="A4" style={s.page}>
        <View style={s.between}>
          <View>
            <Text style={s.brand}>Built<Text style={s.accent}>proof</Text></Text>
            <Text style={[s.muted, { marginTop: 4 }]}>{data.org.name}</Text>
            {data.org.address ? <Text style={s.muted}>{data.org.address}</Text> : null}
            {data.org.phone ? <Text style={s.muted}>{data.org.phone}</Text> : null}
            {data.org.email ? <Text style={s.muted}>{data.org.email}</Text> : null}
          </View>
          <View style={{ alignItems: "flex-end" }}>
            <Text style={s.docType}>{d.pdf[data.type as DocType] ?? data.type}</Text>
            <Text style={s.muted}>#{data.number ?? "—"}</Text>
            <Text style={[s.muted, { marginTop: 4 }]}>{d.pdf.issued} {data.issued_date ?? "—"}</Text>
            {data.due_date ? <Text style={s.muted}>{d.pdf.due} {data.due_date}</Text> : null}
          </View>
        </View>

        <View style={s.section}>
          <Text style={s.label}>{d.pdf.billTo}</Text>
          <Text style={{ fontFamily: "Helvetica-Bold" }}>{data.customer.name}</Text>
          {data.customer.address ? <Text style={s.muted}>{data.customer.address}</Text> : null}
          {data.customer.phone ? <Text style={s.muted}>{data.customer.phone}</Text> : null}
          {data.customer.email ? <Text style={s.muted}>{data.customer.email}</Text> : null}
        </View>

        <View style={s.section}>
          <View style={s.th}>
            <Text style={s.cDesc}>{d.pdf.description}</Text>
            <Text style={s.cQty}>{d.pdf.qty}</Text>
            <Text style={s.cPrice}>{d.pdf.price}</Text>
            <Text style={s.cAmt}>{d.pdf.amount}</Text>
          </View>
          {data.items.map((i, idx) => (
            <View style={s.td} key={idx}>
              <Text style={s.cDesc}>{i.description}</Text>
              <Text style={s.cQty}>{i.qty}</Text>
              <Text style={s.cPrice}>{formatCurrency(i.unit_price, lang)}</Text>
              <Text style={s.cAmt}>{formatCurrency(i.amount, lang)}</Text>
            </View>
          ))}

          <View style={s.totals}>
            <View style={s.totalRow}>
              <Text style={s.muted}>{d.pdf.subtotal}</Text>
              <Text>{formatCurrency(data.subtotal, lang)}</Text>
            </View>
            <View style={s.totalRow}>
              <Text style={s.muted}>{d.pdf.tax}</Text>
              <Text>{formatCurrency(data.tax, lang)}</Text>
            </View>
            <View style={s.grand}>
              <Text>{d.pdf.total}</Text>
              <Text>{formatCurrency(data.total, lang)}</Text>
            </View>
          </View>
        </View>

        {data.notes ? (
          <View style={s.section}>
            <Text style={s.label}>{d.pdf.notes}</Text>
            <Text>{data.notes}</Text>
          </View>
        ) : null}

        {data.signature ? (
          <View style={s.sig}>
            <Text style={s.label}>{d.pdf.signedBy}</Text>
            {/* @react-pdf Image is a PDF primitive, not an HTML img — no alt prop. */}
            {/* eslint-disable-next-line jsx-a11y/alt-text */}
            <Image style={s.sigImg} src={data.signature.image} />
            <Text style={{ fontFamily: "Helvetica-Bold" }}>{data.signature.name}</Text>
            <Text style={s.muted}>{formatDate(data.signature.signed_at, lang)}</Text>
          </View>
        ) : null}
      </Page>
    </Document>
  );
}
