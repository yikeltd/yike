/**
 * Refine apple-touch-icon (or SOURCE) → high-res logo.webp with vignette removed
 * and edge alpha feathering — no painted fill colors.
 *
 * Run: node scripts/refine-brand-logo.mjs
 */
import sharp from "sharp";
import { mkdir, stat } from "fs/promises";
import { join, dirname } from "path";
import { fileURLToPath } from "url";
import { isSplashBackgroundPixel } from "./lib/logo-splash-mark.mjs";

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = join(__dirname, "..");
const DEFAULT_SOURCE = join(ROOT, "public/apple-touch-icon.png");
const SOURCE = process.env.LOGO_SOURCE ?? DEFAULT_SOURCE;
const OUT_DIR = join(ROOT, "public/images");
const MASTER_PX = 1024;
const OUT_LOGO_WEBP = join(OUT_DIR, "logo.webp");
const OUT_MASTER_PNG = join(OUT_DIR, "logo-master.png");

function featherAlpha(data, width, height) {
  const edgeBand = Math.min(width, height) * 0.1;
  const softBgBand = Math.min(width, height) * 0.06;

  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const i = (y * width + x) * 4;
      const r = data[i];
      const g = data[i + 1];
      const b = data[i + 2];
      let a = data[i + 3];

      const distEdge = Math.min(x, y, width - 1 - x, height - 1 - y);
      const edgeMul = distEdge < edgeBand ? distEdge / edgeBand : 1;

      const lum = (r + g + b) / 3;
      const isBg =
        isSplashBackgroundPixel(r, g, b) ||
        (r < 55 && g < 75 && b < 115 && lum < 72);

      if (isBg) {
        const cx = width / 2;
        const cy = height / 2;
        const nx = (x - cx) / (width / 2);
        const ny = (y - cy) / (height / 2);
        const radial = Math.sqrt(nx * nx + ny * ny);
        const vignette = radial > 0.62 ? (radial - 0.62) / 0.38 : 0;
        const bgFade = Math.min(1, vignette * 1.35 + (72 - lum) / 72);
        a = Math.round(a * (1 - bgFade));
        if (a < 8) a = 0;
      }

      if (edgeMul < 1 && a > 0) {
        a = Math.round(a * (0.35 + 0.65 * edgeMul));
      }

      if (a > 0 && a < 255 && distEdge < softBgBand) {
        const t = distEdge / softBgBand;
        a = Math.round(a * t);
      }

      data[i + 3] = a;
    }
  }
}

async function main() {
  await mkdir(OUT_DIR, { recursive: true });
  const upscaled = await sharp(SOURCE)
    .rotate()
    .resize(MASTER_PX, MASTER_PX, {
      fit: "contain",
      background: { r: 0, g: 0, b: 0, alpha: 0 },
      kernel: sharp.kernel.lanczos3,
    })
    .sharpen({ sigma: 0.65, m1: 0.7, m2: 0.35 })
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });

  featherAlpha(upscaled.data, upscaled.info.width, upscaled.info.height);

  const masterPng = await sharp(upscaled.data, {
    raw: {
      width: upscaled.info.width,
      height: upscaled.info.height,
      channels: 4,
    },
  })
    .png({ compressionLevel: 9 })
    .toBuffer();

  await sharp(masterPng).toFile(OUT_MASTER_PNG);

  await sharp(masterPng)
    .webp({ quality: 86, effort: 6, smartSubsample: true, alphaQuality: 100 })
    .toFile(OUT_LOGO_WEBP);

  await sharp(masterPng)
    .resize(192, 192, { fit: "contain", background: { r: 0, g: 0, b: 0, alpha: 0 } })
    .webp({ quality: 82, effort: 6, smartSubsample: true, alphaQuality: 100 })
    .toFile(join(OUT_DIR, "logo-sm.webp"));

  const { size } = await stat(SOURCE);
  console.log(`Source: ${SOURCE} (${(size / 1024).toFixed(1)}KB)`);
  console.log(`Wrote ${OUT_MASTER_PNG}`);
  console.log(`Wrote ${OUT_LOGO_WEBP}`);
  console.log(`Wrote ${join(OUT_DIR, "logo-sm.webp")}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});