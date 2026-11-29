// Kopira gotov sajt u public/ — folder koji Vercel objavljuje.
// (Sajt živi u korenu repozitorijuma zbog GitHub Pages, a Vercel posle
//  builda traži poseban izlazni folder.)
//
// Pokreće se preko: npm run vercel-build (Vercel ga sam pokreće umesto "build")
import fs from 'node:fs';

const OUT = 'public';
const FILES = [
  'index.html', 'hr', 'bs', 'en', 'privacy.html', 'terms.html', '404.html',
  'assets', 'favicon.ico', 'robots.txt', 'sitemap.xml', 'llms.txt',
];

fs.rmSync(OUT, { recursive: true, force: true });
fs.mkdirSync(OUT);
for (const f of FILES) {
  if (!fs.existsSync(f)) throw new Error(`export: nedostaje ${f}`);
  fs.cpSync(f, `${OUT}/${f}`, { recursive: true, filter: (src) => !src.endsWith('.DS_Store') });
}
console.log(`export: ${FILES.length} stavki → ${OUT}/`);
