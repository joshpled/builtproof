/* Regenerates app/apple-icon.png and app/favicon.ico from app/icon.svg.
   Run after changing the brand mark: node scripts/generate-icons.mjs */
import { chromium } from "@playwright/test";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";

const svg = readFileSync("app/icon.svg", "utf8");
// Apple masks its own corner radius — ship the apple icon full-bleed.
const appleSvg = svg.replace(/rx="\d+"/, 'rx="0"');

mkdirSync(".icons", { recursive: true });

const browser = await chromium.launch();
const page = await browser.newPage();

async function shot(svgStr, size, path) {
  await page.setViewportSize({ width: size, height: size });
  const sized = svgStr.replace("<svg ", `<svg width="${size}" height="${size}" `);
  await page.setContent(`<style>*{margin:0;padding:0}</style>${sized}`);
  await page.screenshot({ path, omitBackground: true });
  console.log("wrote", path);
}

await shot(appleSvg, 180, "app/apple-icon.png");
await shot(svg, 32, ".icons/icon-32.png");
await shot(svg, 16, ".icons/icon-16.png");

await browser.close();

// ICO container with PNG-compressed entries (supported everywhere that matters;
// png-to-ico pads the file out to ~285K of upscaled BMPs, so we write it ourselves).
const entries = [16, 32].map((size) => ({
  size,
  data: readFileSync(`.icons/icon-${size}.png`),
}));
const header = Buffer.alloc(6);
header.writeUInt16LE(1, 2); // type: icon
header.writeUInt16LE(entries.length, 4);
let offset = 6 + 16 * entries.length;
const dir = entries.map(({ size, data }) => {
  const e = Buffer.alloc(16);
  e.writeUInt8(size, 0);
  e.writeUInt8(size, 1);
  e.writeUInt16LE(1, 4); // color planes
  e.writeUInt16LE(32, 6); // bpp
  e.writeUInt32LE(data.length, 8);
  e.writeUInt32LE(offset, 12);
  offset += data.length;
  return e;
});
writeFileSync(
  "app/favicon.ico",
  Buffer.concat([header, ...dir, ...entries.map((e) => e.data)])
);
console.log("wrote app/favicon.ico");
