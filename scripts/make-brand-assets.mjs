// generate brand assets: og.png (1200x630) + icon.svg
import sharp from "sharp";
import fs from "node:fs";

const OUT = "/home/z/my-project/trendn/public";

// ---------- og image ----------
const ogSvg = Buffer.from(`
<svg width="1200" height="630" xmlns="http://www.w3.org/2000/svg">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#3B1626"/>
      <stop offset="0.6" stop-color="#7F2F48"/>
      <stop offset="1" stop-color="#2A0F1C"/>
    </linearGradient>
    <radialGradient id="glow" cx="0.85" cy="0.15" r="0.7">
      <stop offset="0" stop-color="#D9F26B" stop-opacity="0.35"/>
      <stop offset="1" stop-color="#D9F26B" stop-opacity="0"/>
    </radialGradient>
    <linearGradient id="mint" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0" stop-color="#D9F26B"/>
      <stop offset="1" stop-color="#E7AFBF"/>
    </linearGradient>
  </defs>
  <rect width="1200" height="630" fill="url(#bg)"/>
  <rect width="1200" height="630" fill="url(#glow)"/>

  <!-- masthead rule -->
  <rect x="80" y="96" width="180" height="6" rx="3" fill="#F6EFE4" opacity="0.9"/>
  <text x="80" y="140" font-family="Noto Sans SC" font-weight="700" font-size="22" letter-spacing="6" fill="#E7AFBF">THE HONEST INDEX FOR INDIA</text>

  <!-- wordmark -->
  <text x="74" y="330" font-family="Noto Sans SC" font-weight="700" font-size="130" fill="#FFFFFF">trendn</text>
  <circle cx="633" cy="308" r="16" fill="#D9F26B"/>
  <text x="656" y="330" font-family="Noto Sans SC" font-weight="700" font-size="130" fill="#FFFFFF">in</text>

  <!-- tagline -->
  <text x="80" y="412" font-family="Noto Sans SC" font-weight="700" font-size="44" fill="#F6EFE4">Trending in India, checked by humans.</text>

  <!-- trust ticks -->
  <g font-family="Noto Sans SC" font-weight="700" font-size="24" fill="#E7AFBF">
    <circle cx="94" cy="498" r="7" fill="#D9F26B"/>
    <text x="114" y="506">No fake timers</text>
    <circle cx="318" cy="498" r="7" fill="#D9F26B"/>
    <text x="338" y="506">Real click data</text>
    <circle cx="560" cy="498" r="7" fill="#D9F26B"/>
    <text x="580" y="506">Prices fresh or hidden</text>
  </g>

  <!-- big ghost numeral, right side -->
  <text x="880" y="560" font-family="Noto Sans SC" font-weight="700" font-size="360" fill="none" stroke="#F6EFE4" stroke-opacity="0.18" stroke-width="2">01</text>
</svg>`);

await sharp(ogSvg).png({ quality: 90 }).toFile(`${OUT}/og.png`);
console.log("og.png done");

// ---------- icon.svg: rising spark + tangerine dot ----------
const icon = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">
  <rect width="512" height="512" rx="112" fill="#3B1626"/>
  <path d="M128 340 C 200 300, 260 320, 320 240 C 360 190, 380 180, 416 176" fill="none" stroke="#D9F26B" stroke-width="36" stroke-linecap="round"/>
  <circle cx="416" cy="176" r="34" fill="#D9F26B"/>
  <rect x="128" y="408" width="256" height="16" rx="8" fill="#F6EFE4" opacity="0.55"/>
</svg>`;
fs.writeFileSync(`${OUT}/icon.svg`, icon);
console.log("icon.svg done");
