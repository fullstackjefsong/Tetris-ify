const fs = require('fs'), path = require('path');
const { chromium } = require('playwright');
const cols = [['#22d3ee','#0891b2'],['#c084fc','#9333ea'],['#fde047','#eab308'],['#fb7185','#e11d48'],['#4ade80','#16a34a']];
const heights = [2,4,3,5,2];
const S = 56, P = 64, x0 = 100, bottom = 420;
let defs = '', blocks = '';
cols.forEach(([a,b],i) => {
  defs += `<linearGradient id="g${i}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient>`;
  for (let h = 0; h < heights[i]; h++){
    const x = x0 + i*P, y = bottom - (h+1)*P + (P-S);
    blocks += `<rect x="${x}" y="${y}" width="${S}" height="${S}" rx="11" fill="url(#g${i})"/>`;
    blocks += `<rect x="${x+8}" y="${y+7}" width="${S-16}" height="10" rx="5" fill="#fff" opacity=".42"/>`;
  }
});
const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" width="512" height="512">
<defs>${defs}
<radialGradient id="bg" cx="30%" cy="15%" r="95%"><stop offset="0" stop-color="#1d2547"/><stop offset=".6" stop-color="#0d1124"/><stop offset="1" stop-color="#070911"/></radialGradient>
<radialGradient id="glow" cx="50%" cy="100%" r="60%"><stop offset="0" stop-color="#6ee7ff" stop-opacity=".35"/><stop offset="1" stop-color="#6ee7ff" stop-opacity="0"/></radialGradient>
</defs>
<rect x="16" y="16" width="480" height="480" rx="108" fill="url(#bg)"/>
<rect x="16" y="16" width="480" height="480" rx="108" fill="url(#glow)"/>
<rect x="17.5" y="17.5" width="477" height="477" rx="106.5" fill="none" stroke="#fff" stroke-opacity=".12" stroke-width="3"/>
${blocks}
</svg>`;
fs.writeFileSync('build/icon.svg', svg);
(async () => {
  const br = await chromium.launch();
  const pg = await br.newPage();
  const pngs = {};
  for (const s of [16,24,32,48,64,128,256,512]){
    await pg.setViewportSize({ width:s, height:s });
    await pg.setContent(`<html><body style="margin:0;background:transparent"><img src="data:image/svg+xml;base64,${Buffer.from(svg).toString('base64')}" width="${s}" height="${s}"></body></html>`);
    pngs[s] = await pg.screenshot({ omitBackground:true });
  }
  await br.close();
  fs.writeFileSync('build/icon.png', pngs[512]);
  const sizes = [16,24,32,48,64,128,256];
  const head = Buffer.alloc(6 + 16*sizes.length);
  head.writeUInt16LE(0,0); head.writeUInt16LE(1,2); head.writeUInt16LE(sizes.length,4);
  let off = head.length;
  sizes.forEach((s,i) => {
    const e = 6 + 16*i, len = pngs[s].length;
    head.writeUInt8(s === 256 ? 0 : s, e); head.writeUInt8(s === 256 ? 0 : s, e+1);
    head.writeUInt16LE(1, e+4); head.writeUInt16LE(32, e+6);
    head.writeUInt32LE(len, e+8); head.writeUInt32LE(off, e+12); off += len;
  });
  fs.writeFileSync('build/icon.ico', Buffer.concat([head, ...sizes.map(s => pngs[s])]));
  console.log('icon done', fs.statSync('build/icon.ico').size);
})();
