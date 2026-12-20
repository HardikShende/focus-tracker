// Generate SVG and PNG PWA/favicon icons for the Cadence Metronome mark using sharp.
// Run: node scripts/generate-icons.js
const path = require("path");
const fs = require("fs");
const sharp = require("sharp");

const ROOT_DIR = path.join(__dirname, "..");
const ICONS_DIR = path.join(ROOT_DIR, "icons");

// Canonical Cadence Metronome geometry in 64x64 viewBox (white foreground elements).
// Uses a mask cutout around the tilted pendulum rod and circular weight so the
// negative-space gap stays truly transparent on every background.
const METRONOME_GEOMETRY_SVG = (maskId, fillColor) => `
    <mask id="${maskId}" maskUnits="userSpaceOnUse" x="0" y="0" width="64" height="64">
      <rect width="64" height="64" fill="#FFFFFF"/>
      <line x1="32" y1="41.5" x2="49.5" y2="12.5" stroke="#000000" stroke-width="8.5" stroke-linecap="round"/>
      <circle cx="42.2" cy="24.4" r="6.7" fill="#000000"/>
    </mask>
    <path d="M 26 14.5 L 38 14.5 L 45.5 48.5 L 18.5 48.5 Z" fill="none" stroke="${fillColor}" stroke-width="5" stroke-linejoin="round" mask="url(#${maskId})"/>
    <path d="M 19.8 42.5 L 44.2 42.5 L 45.5 48.5 L 18.5 48.5 Z" fill="${fillColor}" stroke="${fillColor}" stroke-width="5" stroke-linejoin="round"/>
    <line x1="32" y1="41.5" x2="48.5" y2="14" stroke="${fillColor}" stroke-width="4" stroke-linecap="round"/>
    <circle cx="42.2" cy="24.4" r="4.3" fill="${fillColor}"/>`;

// 1) Squircle icon (favicon.svg, icons/icon.svg, sidebar mark)
const SQUIRCLE_SVG_CONTENT = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" width="64" height="64">
  <defs>
    <linearGradient id="cadence-bg" x1="0%" y1="0%" x2="0%" y2="100%">
      <stop offset="0%" stop-color="#FA7E4B"/>
      <stop offset="100%" stop-color="#DC5022"/>
    </linearGradient>
  </defs>
  <rect width="64" height="64" rx="16" fill="url(#cadence-bg)"/>
  <g transform="translate(32 32) scale(0.95) translate(-32 -32)">${METRONOME_GEOMETRY_SVG("cadence-cut-sq", "#F4F4F5")}
  </g>
</svg>
`;

// 2) Full-bleed maskable & Apple Touch icon (no inner border; mark safely centered inside maskable zone)
const MASKABLE_SVG_CONTENT = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" width="64" height="64">
  <defs>
    <linearGradient id="cadence-bg" x1="0%" y1="0%" x2="0%" y2="100%">
      <stop offset="0%" stop-color="#FA7E4B"/>
      <stop offset="100%" stop-color="#DC5022"/>
    </linearGradient>
  </defs>
  <rect width="64" height="64" fill="url(#cadence-bg)"/>
  <g transform="translate(32 32) scale(0.9) translate(-32 -32)">${METRONOME_GEOMETRY_SVG("cadence-cut-mk", "#F4F4F5")}
  </g>
</svg>
`;

// 3) Transparent-background terracotta Metronome mark for Android splash screen (purpose: "any")
//    Uses a single alpha mask so the gradient fills cleanly across the whole mark with true transparency outside.
const TRANSPARENT_SVG_CONTENT = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" width="64" height="64">
  <defs>
    <linearGradient id="cadence-bg" x1="0%" y1="0%" x2="0%" y2="100%">
      <stop offset="0%" stop-color="#FA7E4B"/>
      <stop offset="100%" stop-color="#DC5022"/>
    </linearGradient>
    <mask id="cadence-frame-alpha" maskUnits="userSpaceOnUse" x="0" y="0" width="64" height="64">
      <rect width="64" height="64" fill="#FFFFFF"/>
      <line x1="32" y1="41.5" x2="49.5" y2="12.5" stroke="#000000" stroke-width="8.5" stroke-linecap="round"/>
      <circle cx="42.2" cy="24.4" r="6.7" fill="#000000"/>
    </mask>
    <mask id="cadence-mark-alpha" maskUnits="userSpaceOnUse" x="0" y="0" width="64" height="64">
      <rect width="64" height="64" fill="#000000"/>
      <g transform="translate(32 32) scale(1.1) translate(-32 -32)">
        <path d="M 26 14.5 L 38 14.5 L 45.5 48.5 L 18.5 48.5 Z" fill="none" stroke="#FFFFFF" stroke-width="5" stroke-linejoin="round" mask="url(#cadence-frame-alpha)"/>
        <path d="M 19.8 42.5 L 44.2 42.5 L 45.5 48.5 L 18.5 48.5 Z" fill="#FFFFFF" stroke="#FFFFFF" stroke-width="5" stroke-linejoin="round"/>
        <line x1="32" y1="41.5" x2="48.5" y2="14" stroke="#FFFFFF" stroke-width="4" stroke-linecap="round"/>
        <circle cx="42.2" cy="24.4" r="4.3" fill="#FFFFFF"/>
      </g>
    </mask>
  </defs>
  <rect width="64" height="64" fill="url(#cadence-bg)" mask="url(#cadence-mark-alpha)"/>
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
