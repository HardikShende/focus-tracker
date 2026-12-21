// Generate SVG and PNG PWA/favicon icons for the Cadence C-clock mark using sharp.
// Run: node scripts/generate-icons.js
const path = require("path");
const fs = require("fs");
const sharp = require("sharp");

const ROOT_DIR = path.join(__dirname, "..");
const ICONS_DIR = path.join(ROOT_DIR, "icons");

// Canonical Cadence 2-hand Swiss-geometric C-clock geometry in 64x64 viewBox.
// Centered at (32, 32): r=19, stroke=8 (outer=23, inner=15), symmetrical 75°
// opening centered at 3 o'clock (from 1:45 / -37.5° to 4:15 / +37.5°) with flat
// radial cut ends (stroke-linecap="butt").
// Hands: stroke=2.6 (32.5% of C stroke), flat-ended; minute hand points to
// 12 o'clock (length 11.5), hour hand points to 2 o'clock (length 8.6),
// crisp circular pivot dot (r=2.3) at exact center (32, 32).
const C_CLOCK_GEOMETRY_SVG = (fillColor) => `
    <path d="M 47.07 20.43 A 19 19 0 1 0 47.07 43.57" fill="none" stroke="${fillColor}" stroke-width="8" stroke-linecap="butt"/>
    <line x1="32" y1="32" x2="32" y2="20.5" stroke="${fillColor}" stroke-width="2.6" stroke-linecap="butt"/>
    <line x1="32" y1="32" x2="39.45" y2="27.7" stroke="${fillColor}" stroke-width="2.6" stroke-linecap="butt"/>
    <circle cx="32" cy="32" r="2.3" fill="${fillColor}"/>`;

// 1) Squircle icon (favicon.svg, icons/icon.svg, icons/favicon-32.png, sidebar mark)
const SQUIRCLE_SVG_CONTENT = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" width="64" height="64">
  <rect width="64" height="64" rx="16" fill="#E85D2E"/>${C_CLOCK_GEOMETRY_SVG("#FAFAFA")}
</svg>
`;

// 2) Full-bleed maskable & Apple Touch icon (flat terracotta tile, mark safely centered inside maskable zone)
const MASKABLE_SVG_CONTENT = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" width="64" height="64">
  <rect width="64" height="64" fill="#E85D2E"/>
  <g transform="translate(32 32) scale(0.86) translate(-32 -32)">${C_CLOCK_GEOMETRY_SVG("#FAFAFA")}
  </g>
</svg>
`;

// 3) Transparent-background flat terracotta C-clock mark for Android splash screen (purpose: "any")
const TRANSPARENT_SVG_CONTENT = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" width="64" height="64">
  <g transform="translate(32 32) scale(1.12) translate(-32 -32)">${C_CLOCK_GEOMETRY_SVG("#E85D2E")}
  </g>
</svg>
`;

const STANDARD_SVG = path.join(ICONS_DIR, "icon.svg");
const MASKABLE_SVG = path.join(ICONS_DIR, "icon-maskable.svg");
const FAVICON_SVG = path.join(ROOT_DIR, "favicon.svg");

const OUTPUTS = [
  { svg: Buffer.from(TRANSPARENT_SVG_CONTENT, "utf8"), output: "icon-192.png", size: 192 },
  { svg: Buffer.from(TRANSPARENT_SVG_CONTENT, "utf8"), output: "icon-512.png", size: 512 },
  { svg: Buffer.from(MASKABLE_SVG_CONTENT, "utf8"), output: "icon-maskable-192.png", size: 192 },
  { svg: Buffer.from(MASKABLE_SVG_CONTENT, "utf8"), output: "icon-maskable-512.png", size: 512 },
  { svg: Buffer.from(MASKABLE_SVG_CONTENT, "utf8"), output: "apple-touch-icon.png", size: 180 },
  { svg: Buffer.from(SQUIRCLE_SVG_CONTENT, "utf8"), output: "favicon-32.png", size: 32 },
];

async function generateIcons() {
  if (!fs.existsSync(ICONS_DIR)) {
    fs.mkdirSync(ICONS_DIR, { recursive: true });
  }

  fs.writeFileSync(STANDARD_SVG, SQUIRCLE_SVG_CONTENT, "utf8");
  fs.writeFileSync(MASKABLE_SVG, MASKABLE_SVG_CONTENT, "utf8");
  fs.writeFileSync(FAVICON_SVG, SQUIRCLE_SVG_CONTENT, "utf8");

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
