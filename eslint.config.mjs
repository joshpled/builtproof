import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  // i18n guard: user-facing text must come from lib/i18n dictionaries, not JSX
  // literals. Warn-level reminder — the hard gate is the `es: Messages` type
  // check (a missing translation fails `next build`).
  {
    files: ["app/**/*.tsx", "components/**/*.tsx"],
    rules: {
      "react/jsx-no-literals": [
        "warn",
        {
          noStrings: true,
          ignoreProps: true,
          allowedStrings: [
            "·", "—", "–", "•", "$", "/", "#", "%", "(", ")", "©", "×", "&", ".", ",", "1",
            "Builtproof", "Built", "proof", "PIN", "ZIP", "QR", "2FA",
            "Stripe", "Google", "Home Depot", "Lowe's", "0.00", "123456", "••••",
          ],
        },
      ],
    },
  },
  // The dictionaries themselves are all string literals by design.
  {
    files: ["lib/i18n/**"],
    rules: { "react/jsx-no-literals": "off" },
  },
  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
  ]),
]);

export default eslintConfig;
