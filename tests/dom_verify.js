const fs = require('fs');

const html = fs.readFileSync('./web/index.html', 'utf8');
const css = fs.readFileSync('./web/style.css', 'utf8');
const js = fs.readFileSync('./web/app.js', 'utf8');

console.log('HTML length:', html.length);
console.log('CSS length:', css.length);
console.log('JS length:', js.length);

// Extract all document.getElementById calls
const regex = /document\.getElementById\(['"]([^'"]+)['"]\)/g;
let match;
const missingIds = [];
const dynamicIds = ['missing-age-input', 'missing-occ-input'];

while ((match = regex.exec(js)) !== null) {
  const id = match[1];
  if (!html.includes(`id="${id}"`) && !dynamicIds.includes(id)) {
    missingIds.push(id);
  }
}

console.log('Missing DOM IDs referenced by JS:', missingIds);

// Verify referenced asset files
console.log('References style.css:', html.includes('href="style.css"'));
console.log('References app.js:', html.includes('src="app.js"'));

if (missingIds.length > 0) {
  process.exit(1);
} else {
  console.log('ALL DOM IDs VERIFIED SUCCESSFULLY!');
  process.exit(0);
}
