import { ImageResponse } from "next/og";
import { en } from "@/lib/i18n/dictionaries/en";
import { BRAND_MARK_PATH } from "@/components/brand/logo";

// Static EN-only artifact: reading the request locale (cookies) here would make
// the whole route dynamic, and link crawlers don't send a language anyway.
export const alt = en.meta.title;
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OpengraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: 72,
          backgroundColor: "#0a0a0b",
          backgroundImage:
            "radial-gradient(640px 420px at 18% -10%, rgba(255,90,31,0.22), transparent 65%), radial-gradient(720px 480px at 85% 0%, rgba(255,90,31,0.12), transparent 60%)",
          color: "#f5f5f4",
          fontFamily: "sans-serif",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 20 }}>
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              width: 76,
              height: 76,
              borderRadius: 16,
              backgroundColor: "#18181b",
              border: "1px solid #27272a",
            }}
          >
            <svg viewBox="0 0 64 64" width="48" height="48" fill="#ff5a1f">
              <path d={BRAND_MARK_PATH} fillRule="evenodd" transform="translate(3 0)" />
            </svg>
          </div>
          <div style={{ display: "flex", fontSize: 44, fontWeight: 800 }}>
            Builtproof
          </div>
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
          <div style={{ display: "flex", fontSize: 92, fontWeight: 800 }}>
            {en.marketing.hero.title1}
          </div>
          <div
            style={{ display: "flex", fontSize: 92, fontWeight: 800, color: "#ff5a1f" }}
          >
            {en.marketing.hero.title2}
          </div>
        </div>
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            fontSize: 30,
            color: "#a1a1aa",
          }}
        >
          <div style={{ display: "flex" }}>{en.marketing.hero.badge}</div>
          <div
            style={{
              display: "flex",
              padding: "8px 20px",
              borderRadius: 999,
              border: "1px solid #27272a",
              backgroundColor: "#141416",
              color: "#f5f5f4",
            }}
          >
            {en.marketing.bilingual.badge}
          </div>
        </div>
      </div>
    ),
    size
  );
}
