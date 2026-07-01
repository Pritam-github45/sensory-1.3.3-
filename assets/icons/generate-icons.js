/**
 * generate-icons.js
 * Run this once with Node.js to generate placeholder PNG icons.
 * Usage: node generate-icons.js  (from the assets/icons/ directory)
 *
 * This creates simple SVG-based PNGs for each required size.
 * For production, replace with professionally designed icons.
 */

const fs = require('fs');
const path = require('path');

const sizes = [16, 32, 48, 128];
const ICONS_DIR = __dirname;

// SVG template for each size
function makeSvg(size) {
  const fontSize = Math.round(size * 0.55);
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}">
  <defs>
    <linearGradient id="g" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" style="stop-color:#6c72ff"/>
      <stop offset="100%" style="stop-color:#a78bfa"/>
    </linearGradient>
  </defs>
  <rect width="${size}" height="${size}" rx="${Math.round(size * 0.2)}" fill="url(#g)"/>
  <text x="50%" y="54%" font-family="Arial,sans-serif" font-size="${fontSize}" font-weight="bold"
        fill="white" text-anchor="middle" dominant-baseline="middle">♿</text>
</svg>`;
}

sizes.forEach(size => {
  const svgContent = makeSvg(size);
  const svgPath = path.join(ICONS_DIR, `icon${size}.svg`);
  fs.writeFileSync(svgPath, svgContent);
  console.log(`Created ${svgPath}`);
});

console.log('\nSVG icons created. Convert to PNG using a tool like sharp, Inkscape, or ImageMagick:');
console.log('  npx sharp-cli icon16.svg -o icon16.png');
console.log('  npx sharp-cli icon32.svg -o icon32.png');
console.log('  npx sharp-cli icon48.svg -o icon48.png');
console.log('  npx sharp-cli icon128.svg -o icon128.png');
