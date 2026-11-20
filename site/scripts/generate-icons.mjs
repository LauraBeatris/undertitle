// Renders app/icon.svg into the raster icons Next.js serves:
//   app/favicon.ico   16, 32 and 48px PNGs in one ICO (fallback for /favicon.ico)
//   app/apple-icon.png 180px, full bleed (iOS rounds the corners itself)
//   public/email/logo.png 120px with the rounded tile, shown at 40px in the Resend waitlist templates
// Run with: npm run icons
import { mkdir, readFile, writeFile } from "node:fs/promises";
import sharp from "sharp";

const svg = await readFile(new URL("../app/icon.svg", import.meta.url), "utf8");

const png = (source, size) => sharp(Buffer.from(source), { density: 72 * (size / 32) * 4 }).resize(size, size).png().toBuffer();

// favicon.ico: an ICO container holding PNG images
const sizes = [16, 32, 48];
const images = await Promise.all(sizes.map((s) => png(svg, s)));
const header = Buffer.alloc(6);
header.writeUInt16LE(0, 0); // reserved
header.writeUInt16LE(1, 2); // type: icon
header.writeUInt16LE(images.length, 4);
let offset = 6 + 16 * images.length;
const entries = images.map((img, i) => {
  const e = Buffer.alloc(16);
  e.writeUInt8(sizes[i] % 256, 0); // width (0 means 256)
  e.writeUInt8(sizes[i] % 256, 1); // height
  e.writeUInt8(0, 2); // palette
  e.writeUInt8(0, 3); // reserved
  e.writeUInt16LE(1, 4); // color planes
  e.writeUInt16LE(32, 6); // bits per pixel
  e.writeUInt32LE(img.length, 8);
  e.writeUInt32LE(offset, 12);
  offset += img.length;
  return e;
});
await writeFile(new URL("../app/favicon.ico", import.meta.url), Buffer.concat([header, ...entries, ...images]));

// apple-icon.png: same picture without the rounded tile, so iOS can apply its own mask
const square = svg
  .replace(/rx="7\.5"/g, 'rx="0"')
  .replace(/<rect x="0\.5"[^>]*\/>\n/, "");
await writeFile(new URL("../app/apple-icon.png", import.meta.url), await png(square, 180));

// email/logo.png: the rounded tile as-is, at 3x the 40px it is shown at in the waitlist emails
await mkdir(new URL("../public/email/", import.meta.url), { recursive: true });
await writeFile(new URL("../public/email/logo.png", import.meta.url), await png(svg, 120));

console.log("wrote app/favicon.ico (16, 32, 48), app/apple-icon.png (180) and public/email/logo.png (120)");
