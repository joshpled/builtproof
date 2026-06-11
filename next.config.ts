import type { NextConfig } from "next";

const SUPABASE = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
const isDev = process.env.NODE_ENV === "development";

// Dev needs 'unsafe-eval' + ws: for Turbopack/React Fast Refresh.
const csp = [
  `default-src 'self'`,
  // 'wasm-unsafe-eval' lets @react-pdf's yoga-layout (WASM) run without allowing JS eval.
  `script-src 'self' 'unsafe-inline' 'wasm-unsafe-eval'${isDev ? " 'unsafe-eval'" : ""}`,
  `style-src 'self' 'unsafe-inline'`,
  `img-src 'self' data: blob:`,
  // @react-pdf spawns a render worker from a blob: URL.
  `worker-src 'self' blob:`,
  `font-src 'self' data:`,
  // data: lets @react-pdf's worker fetch the inlined yoga WASM (data: URL).
  `connect-src 'self' data: ${SUPABASE} ${SUPABASE.replace("https://", "wss://")}${isDev ? " ws:" : ""}`,
  `frame-ancestors 'none'`,
  `object-src 'none'`,
  `base-uri 'self'`,
  `form-action 'self'`,
]
  .join("; ")
  .replace(/\s+/g, " ")
  .trim();

const securityHeaders = [
  { key: "Content-Security-Policy", value: csp },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  {
    key: "Permissions-Policy",
    value: "camera=(), microphone=(), geolocation=(), usb=(), payment=()",
  },
  {
    key: "Strict-Transport-Security",
    value: "max-age=63072000; includeSubDomains; preload",
  },
];

const nextConfig: NextConfig = {
  // Native page-transition crossfades via React's <ViewTransition> (used in
  // app/(app)/template.tsx). Experimental: if it misbehaves, delete that
  // template file and this flag together.
  experimental: { viewTransition: true },
  async headers() {
    return [{ source: "/:path*", headers: securityHeaders }];
  },
};

export default nextConfig;
