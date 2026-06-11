"use client";

import { Path, Rect, Svg, Text, View } from "@react-pdf/renderer";
import { BRAND_MARK_PATH } from "@/components/brand/logo";

/* Brand lockup for @react-pdf templates — same monogram geometry and chip
   treatment as the web Logo, in PDF-safe primitives. */
export const PDF_ACCENT = "#ff5a1f";

export function PdfBrand({ size = 20 }: { size?: number }) {
  const chip = size * 1.15;
  return (
    <View style={{ flexDirection: "row", alignItems: "center" }}>
      <Svg width={chip} height={chip} viewBox="0 0 64 64">
        <Rect width={64} height={64} rx={14} fill="#0f0f10" />
        <Path
          d={BRAND_MARK_PATH}
          fill={PDF_ACCENT}
          fillRule="evenodd"
          transform="translate(13.44 11.52) scale(0.64)"
        />
      </Svg>
      <Text
        style={{
          fontSize: size,
          fontFamily: "Helvetica-Bold",
          color: "#1c1917",
          marginLeft: 6,
        }}
      >
        Built<Text style={{ color: PDF_ACCENT }}>proof</Text>
      </Text>
    </View>
  );
}
