// Generate SVG and PNG PWA/favicon icons for the minimal monochrome "c" mark using sharp.
// Run: node scripts/generate-icons.js
const path = require("path");
const fs = require("fs");
const sharp = require("sharp");

const ROOT_DIR = path.join(__dirname, "..");
const ICONS_DIR = path.join(ROOT_DIR, "icons");

const BG_COLOR = "#111214";
const FG_COLOR = "#F2EFE9";

// Minimal monochrome geometric sans-serif lowercase "c" in a 64x64 viewBox.
// Optically centered (x=33.5 compensates for the open right side) and drawn as a
// vector path so favicons and PNGs render identically without relying on system fonts.
const MONO_C_GLYPH_SVG = (color) => `
    <path d="M 43.74 24.25 A 12.5 13.5 0 1 0 43.74 39.75" fill="none" stroke="${color}" stroke-width="5.6" stroke-linecap="butt"/>`;

// 1) Rounded-square dark icon (favicon.svg, icons/icon.svg, icons/favicon-32.png)
const FAVICON_SVG_CONTENT = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" width="64" height="64">
  <rect width="64" height="64" rx="14" fill="${BG_COLOR}"/>
  <g transform="translate(32 32) scale(1.18) translate(-32 -32)">${MONO_C_GLYPH_SVG(FG_COLOR)}
  </g>
</svg>
`;

// 2) Full-bleed solid dark tile (manifest icons, maskable icons, Apple Touch icon)
const TILE_SVG_CONTENT = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" width="64" height="64">
  <rect width="64" height="64" fill="${BG_COLOR}"/>${MONO_C_GLYPH_SVG(FG_COLOR)}
</svg>
`;

const STANDARD_SVG = path.join(ICONS_DIR, "icon.svg");
const MASKABLE_SVG = path.join(ICONS_DIR, "icon-maskable.svg");
const FAVICON_SVG = path.join(ROOT_DIR, "favicon.svg");

const OUTPUTS = [
  { svg: Buffer.from(TILE_SVG_CONTENT, "utf8"), output: "icon-192.png", size: 192 },
  { svg: Buffer.from(TILE_SVG_CONTENT, "utf8"), output: "icon-512.png", size: 512 },
  { svg: Buffer.from(TILE_SVG_CONTENT, "utf8"), output: "icon-maskable-192.png", size: 192 },
  { svg: Buffer.from(TILE_SVG_CONTENT, "utf8"), output: "icon-maskable-512.png", size: 512 },
  { svg: Buffer.from(TILE_SVG_CONTENT, "utf8"), output: "apple-touch-icon.png", size: 180 },
  { svg: Buffer.from(FAVICON_SVG_CONTENT, "utf8"), output: "favicon-32.png", size: 32 },
];

async function generateIcons() {
  if (!fs.existsSync(ICONS_DIR)) {
    fs.mkdirSync(ICONS_DIR, { recursive: true });
  }

  fs.writeFileSync(STANDARD_SVG, FAVICON_SVG_CONTENT, "utf8");
  fs.writeFileSync(MASKABLE_SVG, TILE_SVG_CONTENT, "utf8");
  fs.writeFileSync(FAVICON_SVG, FAVICON_SVG_CONTENT, "utf8");

  for (let i = 0; i < OUTPUTS.length; i += 1) {
    const job = OUTPUTS[i];
    const outputPath = path.join(ICONS_DIR, job.output);
    await sharp(job.svg, { density: 384 })
      .resize(job.size, job.size)
      .png()
      .toFile(outputPath);
    console.log("Generated " + job.output + " (" + job.size + "x" + job.size + ")");
  }
}

generateIcons().catch(function (error) {
  console.error("Failed to generate icons:", error);
  process.exit(1);
});
