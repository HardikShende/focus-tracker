// Generate SVG and PNG PWA/favicon icons for the Horizontal Focus Momentum mark using sharp.
// Run: node scripts/generate-icons.js
const path = require("path");
const fs = require("fs");
const sharp = require("sharp");

const ROOT_DIR = path.join(__dirname, "..");
const ICONS_DIR = path.join(ROOT_DIR, "icons");

const STANDARD_SVG_CONTENT = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" width="64" height="64">
  <defs>
    <clipPath id="dft-tile-clip">
      <rect x="1" y="1" width="62" height="62" rx="16"/>
    </clipPath>
    <linearGradient id="dft-trail" x1="0%" y1="0%" x2="100%" y2="0%">
      <stop offset="0%" stop-color="#F26B3A"/>
      <stop offset="100%" stop-color="#FF965E"/>
    </linearGradient>
  </defs>
  <rect x="1" y="1" width="62" height="62" rx="16" fill="#141416"/>
  <g clip-path="url(#dft-tile-clip)">
    <rect x="1" y="21" width="38" height="22" fill="url(#dft-trail)"/>
    <circle cx="39" cy="32" r="11" fill="#F4F4F5"/>
  </g>
  <rect x="1" y="1" width="62" height="62" rx="16" fill="none" stroke="#27272A" stroke-width="1.5"/>
</svg>
`;

const MASKABLE_SVG_CONTENT = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" width="64" height="64">
  <defs>
    <linearGradient id="dft-trail" x1="0%" y1="0%" x2="100%" y2="0%">
      <stop offset="0%" stop-color="#F26B3A"/>
      <stop offset="100%" stop-color="#FF965E"/>
    </linearGradient>
  </defs>
  <rect width="64" height="64" fill="#141416"/>
  <rect x="0" y="23.5" width="38" height="17" fill="url(#dft-trail)"/>
  <circle cx="38" cy="32" r="8.5" fill="#F4F4F5"/>
</svg>
`;

const STANDARD_SVG = path.join(ICONS_DIR, "icon.svg");
const MASKABLE_SVG = path.join(ICONS_DIR, "icon-maskable.svg");
const FAVICON_SVG = path.join(ROOT_DIR, "favicon.svg");

const OUTPUTS = [
  { input: STANDARD_SVG, output: "icon-192.png", size: 192 },
  { input: STANDARD_SVG, output: "icon-512.png", size: 512 },
  { input: MASKABLE_SVG, output: "icon-maskable-512.png", size: 512 },
  { input: STANDARD_SVG, output: "apple-touch-icon.png", size: 180 },
  { input: FAVICON_SVG, output: "favicon-32.png", size: 32 },
];

async function generateIcons() {
  if (!fs.existsSync(ICONS_DIR)) {
    fs.mkdirSync(ICONS_DIR, { recursive: true });
  }

  fs.writeFileSync(STANDARD_SVG, STANDARD_SVG_CONTENT, "utf8");
  fs.writeFileSync(MASKABLE_SVG, MASKABLE_SVG_CONTENT, "utf8");
  fs.writeFileSync(FAVICON_SVG, STANDARD_SVG_CONTENT, "utf8");

  for (let i = 0; i < OUTPUTS.length; i += 1) {
    const job = OUTPUTS[i];
    const outputPath = path.join(ICONS_DIR, job.output);
    await sharp(job.input, { density: 384 })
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
