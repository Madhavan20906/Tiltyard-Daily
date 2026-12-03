/**
 * Generates assets/icon.png (1024x1024) using @resvg/resvg-js.
 * Run: node scripts/gen-icon.mjs
 */
import { Resvg } from '@resvg/resvg-js';
import { writeFileSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';

const marble = (id, light, base, dark) => `
    <radialGradient id="${id}" cx="35%" cy="30%" r="65%">
      <stop offset="0%" stop-color="${light}"/>
      <stop offset="45%" stop-color="${base}"/>
      <stop offset="100%" stop-color="${dark}"/>
    </radialGradient>`;

const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1024" height="1024" viewBox="0 0 1024 1024">
  <defs>
    <radialGradient id="felt" cx="40%" cy="35%" r="75%">
      <stop offset="0%" stop-color="#245440"/>
      <stop offset="100%" stop-color="#0B1C14"/>
    </radialGradient>
    <linearGradient id="walnut" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#7A5034"/>
      <stop offset="100%" stop-color="#3E2716"/>
    </linearGradient>
    <radialGradient id="maple" cx="40%" cy="35%" r="80%">
      <stop offset="0%" stop-color="#F2DDB0"/>
      <stop offset="100%" stop-color="#CFAE76"/>
    </radialGradient>
    <linearGradient id="brass" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#E6B75A"/>
      <stop offset="100%" stop-color="#9C7128"/>
    </linearGradient>
    <radialGradient id="well" cx="50%" cy="40%" r="60%">
      <stop offset="0%" stop-color="#0D0805"/>
      <stop offset="100%" stop-color="#2A1A10"/>
    </radialGradient>
    ${marble('verm', '#FFA184', '#E2492B', '#7E1E08')}
    ${marble('lagoon', '#8FE6EF', '#138FA0', '#06414A')}
  </defs>

  <rect width="1024" height="1024" fill="url(#felt)"/>

  <!-- Walnut frame, brass hairline, maple field -->
  <rect x="96" y="96" width="832" height="832" rx="56" fill="url(#walnut)"/>
  <rect x="96" y="96" width="832" height="832" rx="56" fill="none" stroke="#9A6A41" stroke-width="4" opacity="0.6"/>
  <rect x="150" y="150" width="724" height="724" rx="20" fill="none" stroke="url(#brass)" stroke-width="10"/>
  <rect x="160" y="160" width="704" height="704" rx="14" fill="url(#maple)"/>
  <g stroke="#B8915A" stroke-width="3" opacity="0.35" fill="none">
    <path d="M160 260 C 400 240, 620 285, 864 255"/>
    <path d="M160 420 C 380 440, 640 395, 864 430"/>
    <path d="M160 590 C 420 570, 600 615, 864 585"/>
    <path d="M160 760 C 360 780, 660 740, 864 770"/>
  </g>

  <!-- L-shaped wall rail -->
  <g>
    <rect x="512" y="300" width="96" height="320" rx="10" fill="#6E4628"/>
    <rect x="512" y="290" width="96" height="320" rx="10" fill="#A8744A"/>
    <rect x="512" y="290" width="96" height="10" rx="5" fill="#C48C5C"/>
  </g>

  <!-- Holes: brass rim, coloured well tint, engraved glyph -->
  <circle cx="300" cy="730" r="82" fill="url(#brass)"/>
  <circle cx="300" cy="730" r="66" fill="url(#well)"/>
  <circle cx="300" cy="730" r="66" fill="#E2492B" opacity="0.18"/>
  <circle cx="300" cy="730" r="16" fill="#E2492B" opacity="0.75"/>

  <circle cx="740" cy="730" r="82" fill="url(#brass)"/>
  <circle cx="740" cy="730" r="66" fill="url(#well)"/>
  <circle cx="740" cy="730" r="66" fill="#138FA0" opacity="0.18"/>
  <path d="M740 710 L758 744 L722 744 Z" fill="#138FA0" opacity="0.85"/>

  <!-- Motion trails: both marbles roll down together -->
  <g stroke-linecap="round" stroke-width="14" opacity="0.28">
    <line x1="300" y1="250" x2="300" y2="360" stroke="#E2492B"/>
    <line x1="740" y1="250" x2="740" y2="360" stroke="#138FA0"/>
  </g>

  <!-- Shadows -->
  <ellipse cx="312" cy="488" rx="84" ry="30" fill="#000" opacity="0.22"/>
  <ellipse cx="752" cy="488" rx="84" ry="30" fill="#000" opacity="0.22"/>

  <!-- Marbles -->
  <circle cx="300" cy="440" r="90" fill="url(#verm)"/>
  <ellipse cx="266" cy="402" rx="30" ry="20" fill="#fff" opacity="0.6"/>
  <circle cx="300" cy="440" r="22" fill="none" stroke="rgba(255,255,255,0.75)" stroke-width="7"/>

  <circle cx="740" cy="440" r="90" fill="url(#lagoon)"/>
  <ellipse cx="706" cy="402" rx="30" ry="20" fill="#fff" opacity="0.6"/>
  <path d="M740 418 L762 458 L718 458 Z" fill="none" stroke="rgba(255,255,255,0.75)" stroke-width="7" stroke-linejoin="round"/>
</svg>`;

mkdirSync(join(process.cwd(), 'assets'), { recursive: true });
const resvg = new Resvg(svg, { fitTo: { mode: 'width', value: 1024 } });
const pngBuffer = resvg.render().asPng();
writeFileSync(join(process.cwd(), 'assets', 'icon.png'), pngBuffer);
console.log('Generated assets/icon.png (%d bytes)', pngBuffer.length);
