// Pravi QR kod (SVG) koji vodi na Google Play stranicu aplikacije → assets/qr-play.svg
// Lokalni fajl umesto vanjskog servisa: sajt ne šalje nikakve zahteve trećoj strani.
//
// Pokreće se preko: npm run build (ili samo: npm run qr)
import fs from 'node:fs';
import QRCode from 'qrcode';
import { PLAY_URL } from './lib/i18n-source.mjs';

const OUT = 'assets/qr-play.svg';

const svg = await QRCode.toString(PLAY_URL, {
  type: 'svg',
  errorCorrectionLevel: 'M',
  margin: 0,
  color: { dark: '#1F1A17', light: '#FFFFFF' },
});
fs.writeFileSync(OUT, svg);
console.log('qr:', OUT, '→', PLAY_URL);
