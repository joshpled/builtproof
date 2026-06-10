// The type system already guarantees en/es have the same keys (`es: Messages`).
// These tests catch translation drift types cannot see: empty Spanish values and
// {placeholder} mismatches (e.g. a Spanish plural form that dropped {count}).
import { describe, expect, it } from "vitest";
import { en } from "./en";
import { es } from "./es";

type Dict = { [key: string]: string | Dict };

function flatten(obj: Dict, prefix = ""): Map<string, string> {
  const out = new Map<string, string>();
  for (const [key, value] of Object.entries(obj)) {
    const path = prefix ? `${prefix}.${key}` : key;
    if (typeof value === "string") out.set(path, value);
    else for (const [p, v] of flatten(value, path)) out.set(p, v);
  }
  return out;
}

function placeholders(s: string): string[] {
  return [...s.matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort();
}

const enFlat = flatten(en as Dict);
const esFlat = flatten(es as unknown as Dict);

describe("dictionary parity (en ↔ es)", () => {
  it("has no empty Spanish translations", () => {
    const empty = [...esFlat].filter(([, v]) => v.trim() === "").map(([k]) => k);
    expect(empty).toEqual([]);
  });

  it("has no empty English source strings", () => {
    const empty = [...enFlat].filter(([, v]) => v.trim() === "").map(([k]) => k);
    expect(empty).toEqual([]);
  });

  it("uses identical {placeholder} sets in both languages", () => {
    const mismatched = [...enFlat]
      .filter(([key, enValue]) => {
        const esValue = esFlat.get(key);
        return (
          esValue !== undefined &&
          JSON.stringify(placeholders(enValue)) !== JSON.stringify(placeholders(esValue))
        );
      })
      .map(([key, enValue]) => ({
        key,
        en: placeholders(enValue),
        es: placeholders(esFlat.get(key)!),
      }));
    expect(mismatched).toEqual([]);
  });
});
