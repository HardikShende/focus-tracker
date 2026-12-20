// Generate PNG PWA and favicon icons from the SVG source marks using sharp.
// Run: node scripts/generate-icons.js
const path = require("path");
const fs = require("fs");
const sharp = require("sharp");

const ROOT_DIR = path.join(__dirname, "..");
const ICONS_DIR = path.join(ROOT_DIR, "icons");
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

  for (let i = 0; i < OUTPUTS.length; i += 1) {
    const job = OUTPUTS[i];
    const outputPath = path.join(ICONS_DIR, job.output);
    await sharp(job.input, { density: 300 })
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
