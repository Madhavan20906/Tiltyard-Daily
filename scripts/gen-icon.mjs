/**
 * Generates assets/icon.png (1024x1024) using @resvg/resvg-js.
 * Run: node scripts/gen-icon.mjs
 */
import { Resvg } from '@resvg/resvg-js';
import { writeFileSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';

const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1024" height="1024" viewBox="0 0 1024 1024">
  <defs>
    <radialGradient id="bg" cx="50%" cy="50%" r="50%">
      <stop offset="0%" stop-color="#1E4433"/>
      <stop offset="100%" stop-color="#0F241B"/>
    </radialGradient>
    <radialGradient id="maple" cx="50%" cy="50%" r="50%">
      <stop offset="0%" stop-color="#EDD5A3"/>
      <stop offset="100%" stop-color="#D4B883"/>
    </radialGradient>
    <radialGradient id="marble-shine" cx="35%" cy="30%" r="60%">
      <stop offset="0%" stop-color="#FF9A80"/>
      <stop offset="45%" stop-color="#E4572E"/>
      <stop offset="100%" stop-color="#8B2800"/>
    </radialGradient>
    <radialGradient id="hole-recess" cx="50%" cy="50%" r="50%">
      <stop offset="0%" stop-color="#2A1A10"/>
      <stop offset="100%" stop-color="#0D0805"/>
    </radialGradient>
  </defs>

  <!-- Felt background -->
  <rect width="1024" height="1024" fill="url(#bg)" rx="96"/>

  <!-- Walnut frame -->
  <rect x="80" y="80" width="864" height="864" fill="#5B3A24" rx="24"/>
  <rect x="80" y="80" width="864" height="4" fill="#7A5034" rx="2"/>
  <rect x="80" y="80" width="4" height="864" fill="#7A5034" rx="2"/>

  <!-- Maple playfield -->
  <rect x="112" y="112" width="800" height="800" fill="url(#maple)" rx="8"/>
  <!-- Grain lines -->
  <line x1="112" y1="200" x2="912" y2="200" stroke="#D4B07A" stroke-width="1.5" opacity="0.4"/>
  <line x1="112" y1="310" x2="912" y2="310" stroke="#D4B07A" stroke-width="1.5" opacity="0.3"/>
  <line x1="112" y1="420" x2="912" y2="420" stroke="#D4B07A" stroke-width="1.5" opacity="0.4"/>
  <line x1="112" y1="530" x2="912" y2="530" stroke="#D4B07A" stroke-width="1.5" opacity="0.3"/>
  <line x1="112" y1="640" x2="912" y2="640" stroke="#D4B07A" stroke-width="1.5" opacity="0.4"/>
  <line x1="112" y1="750" x2="912" y2="750" stroke="#D4B07A" stroke-width="1.5" opacity="0.3"/>

  <!-- Wall block (top-right area) -->
  <rect x="620" y="200" width="140" height="140" fill="#9A6A41" rx="4"/>
  <rect x="620" y="200" width="140" height="6" fill="#B07A4A" rx="2"/>
  <rect x="620" y="200" width="6" height="140" fill="#B07A4A" rx="2"/>
  <rect x="620" y="334" width="140" height="6" fill="#6E4628" rx="2"/>
  <rect x="754" y="200" width="6" height="140" fill="#6E4628" rx="2"/>

  <!-- Hole (bottom-left with brass rim) -->
  <circle cx="260" cy="750" r="68" fill="url(#hole-recess)"/>
  <circle cx="260" cy="750" r="68" fill="none" stroke="#E4572E" stroke-width="8" opacity="0.9"/>
  <!-- Glyph in hole -->
  <circle cx="260" cy="750" r="18" fill="#E4572E" opacity="0.6"/>

  <!-- Vermilion marble falling toward hole -->
  <circle cx="260" cy="560" r="72" fill="url(#marble-shine)"/>
  <!-- Highlight -->
  <ellipse cx="232" cy="533" rx="22" ry="16" fill="white" opacity="0.55"/>
  <!-- Colour-blind glyph -->
  <circle cx="260" cy="560" r="22" fill="none" stroke="rgba(255,255,255,0.7)" stroke-width="4"/>

  <!-- Trajectory shadow line (subtle) -->
  <line x1="260" y1="638" x2="260" y2="690" stroke="#E4572E" stroke-width="4" opacity="0.3" stroke-dasharray="8 6"/>
</svg>`;

mkdirSync(join(process.cwd(), 'assets'), { recursive: true });
const resvg = new Resvg(svg, { fitTo: { mode: 'width', value: 1024 } });
const pngData = resvg.render();
const pngBuffer = pngData.asPng();
writeFileSync(join(process.cwd(), 'assets', 'icon.png'), pngBuffer);
console.log('Generated assets/icon.png (%d bytes)', pngBuffer.length);
