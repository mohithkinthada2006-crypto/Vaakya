/**
 * tests/extension_verify.js
 * Verifies manifest.json validity, referenced file existence & non-emptiness,
 * and PNG icon signatures & dimensions.
 */

const fs = require('fs');
const path = require('path');

const EXT_DIR = path.join(__dirname, '..', 'extension');
const MANIFEST_PATH = path.join(EXT_DIR, 'manifest.json');

console.log('1. Validating manifest.json...');
const manifestRaw = fs.readFileSync(MANIFEST_PATH, 'utf8');
const manifest = JSON.parse(manifestRaw);
console.log('Manifest name:', manifest.name, 'version:', manifest.version);

// Collect all referenced files
const filesToCheck = [];

// Icons
if (manifest.icons) {
  Object.values(manifest.icons).forEach(f => filesToCheck.push(f));
}
// Action icons & popup
if (manifest.action) {
  if (manifest.action.default_popup) filesToCheck.push(manifest.action.default_popup);
  if (manifest.action.default_icon) {
    Object.values(manifest.action.default_icon).forEach(f => filesToCheck.push(f));
  }
}
// Background service worker
if (manifest.background && manifest.background.service_worker) {
  filesToCheck.push(manifest.background.service_worker);
}
// Content scripts
if (manifest.content_scripts) {
  manifest.content_scripts.forEach(cs => {
    if (cs.js) cs.js.forEach(f => filesToCheck.push(f));
    if (cs.css) cs.css.forEach(f => filesToCheck.push(f));
  });
}

// Deduplicate
const uniqueFiles = Array.from(new Set(filesToCheck));
console.log('2. Checking referenced files:', uniqueFiles);

let failed = false;

uniqueFiles.forEach(relPath => {
  const fullPath = path.join(EXT_DIR, relPath);
  if (!fs.existsSync(fullPath)) {
    console.error(`FAIL: Missing referenced file: ${relPath}`);
    failed = true;
    return;
  }
  const stat = fs.statSync(fullPath);
  if (stat.size === 0) {
    console.error(`FAIL: Empty file: ${relPath}`);
    failed = true;
    return;
  }
  console.log(`OK: ${relPath} (${stat.size} bytes)`);
});

// Check popup.html references
console.log('3. Checking popup.html references...');
const popupHtmlPath = path.join(EXT_DIR, 'popup.html');
const popupHtml = fs.readFileSync(popupHtmlPath, 'utf8');

const popupRefs = [];
const linkMatches = popupHtml.matchAll(/href=["']([^"']+)["']/g);
for (const m of linkMatches) {
  if (!m[1].startsWith('http') && !m[1].startsWith('#')) popupRefs.push(m[1]);
}
const scriptMatches = popupHtml.matchAll(/src=["']([^"']+)["']/g);
for (const m of scriptMatches) {
  if (!m[1].startsWith('http')) popupRefs.push(m[1]);
}

popupRefs.forEach(relPath => {
  const fullPath = path.join(EXT_DIR, relPath);
  if (!fs.existsSync(fullPath)) {
    console.error(`FAIL: Missing popup ref: ${relPath}`);
    failed = true;
  } else {
    console.log(`OK popup ref: ${relPath} (${fs.statSync(fullPath).size} bytes)`);
  }
});

// 4. Verify PNG signatures and dimensions
console.log('4. Verifying PNG signatures and dimensions...');
const expectedSizes = {
  'icons/icon16.png': 16,
  'icons/icon32.png': 32,
  'icons/icon48.png': 48,
  'icons/icon128.png': 128
};

const PNG_SIGNATURE = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);

for (const [iconRel, expSize] of Object.entries(expectedSizes)) {
  const iconPath = path.join(EXT_DIR, iconRel);
  const buf = fs.readFileSync(iconPath);

  // Check signature
  if (buf.subarray(0, 8).compare(PNG_SIGNATURE) !== 0) {
    console.error(`FAIL: ${iconRel} does not have valid PNG signature!`);
    failed = true;
    continue;
  }

  // Check IHDR dimensions
  const width = buf.readUInt32BE(16);
  const height = buf.readUInt32BE(20);

  if (width !== expSize || height !== expSize) {
    console.error(`FAIL: ${iconRel} dimensions ${width}x${height} != expected ${expSize}x${expSize}`);
    failed = true;
  } else {
    console.log(`OK PNG: ${iconRel} - Valid signature, dimensions ${width}x${height}`);
  }
}

if (failed) {
  console.error('Extension verification FAILED');
  process.exit(1);
} else {
  console.log('Extension verification PASSED ALL CHECKS');
  process.exit(0);
}
