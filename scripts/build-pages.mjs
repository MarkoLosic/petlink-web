// Pravi jezičke verzije sajta i SEO fajlove:
//   index.html (srpski, izvor)  →  hr/index.html, bs/index.html, en/index.html
//   + SEO blok u <head> svake stranice (title, description, canonical, hreflang,
//     Open Graph, Twitter, JSON-LD), sitemap.xml, robots.txt, llms.txt i 404.html
//
// Pokreće se preko: npm run build
import fs from 'node:fs';
import { execSync } from 'node:child_process';
import { parseHTML } from 'linkedom';
import { LANGUAGES, TRANSLATIONS, SITE, PLAY_URL, source, sr, translate, pageUrl, esc } from './lib/i18n-source.mjs';

const SEO_BLOCK = /<!-- SEO:START -->[\s\S]*?<!-- SEO:END -->/;
if (!SEO_BLOCK.test(source)) throw new Error('U index.html nedostaju markeri <!-- SEO:START --> / <!-- SEO:END -->');

// Ključevi koji nedostaju u prevodu — da se ne bi tiho prikazao srpski tekst
for (const lang of Object.keys(TRANSLATIONS)) {
  const missing = Object.keys(sr).filter((k) => !(k in TRANSLATIONS[lang]));
  if (missing.length) console.warn(`pages: [${lang}] nema prevod za: ${missing.join(', ')} (prikazuje se srpski)`);
}

// ---------------------------------------------------------------
// Datum poslednje izmene iz git-a (za sitemap i VideoObject).
// Fajl koji još nije commitovan dobija današnji datum.
// ---------------------------------------------------------------
const today = new Date().toISOString().slice(0, 10);
function gitDate(...files) {
  const dates = files.map((f) => {
    try {
      const dirty = execSync(`git status --porcelain -- "${f}"`, { encoding: 'utf8' }).trim();
      return dirty ? today : execSync(`git log -1 --format=%cs -- "${f}"`, { encoding: 'utf8' }).trim() || today;
    } catch { return today; }
  });
  return dates.sort().at(-1);
}

// ---------------------------------------------------------------
// Sadržaj koji se čita iz index.html: FAQ, funkcionalnosti i video
// (isti tekst kao na stranici, pa schema i llms.txt ne mogu da zastare)
// ---------------------------------------------------------------
const { document: srcDoc } = parseHTML(source);
const keysMatching = (re) => Object.keys(sr).filter((k) => re.test(k)).sort((a, b) => a.localeCompare(b, 'en', { numeric: true }));
const FAQ_KEYS = keysMatching(/^faq\.q\d+$/).map((q) => [q, q.replace('.q', '.a')]);
const FEATURE_KEYS = keysMatching(/^f\d+\.title$/).map((k) => [k, k.replace('.title', '.desc')]);
const VIDEOS = [...srcDoc.querySelectorAll('video[data-autoplay]')].map((v) => {
  const keys = [...v.closest('figure').querySelectorAll('figcaption [data-i18n]')].map((el) => el.getAttribute('data-i18n'));
  return { src: v.getAttribute('src'), poster: v.getAttribute('poster'), title: keys[0], desc: keys[1] };
});

const PORTFOLIO = 'https://markolosic.github.io/';
const INSTAGRAM = 'https://www.instagram.com/petlinkpetlink82/';
const AUTHOR = {
  '@type': 'Person',
  '@id': `${SITE}#author`,
  name: 'Marko Lošić',
  url: PORTFOLIO,
  image: `${SITE}assets/marko.webp`,
  jobTitle: 'QA Engineer',
  worksFor: { '@type': 'Organization', name: 'Bravo System' },
  homeLocation: { '@type': 'Place', name: 'Banja Luka, Bosnia and Herzegovina' },
  knowsAbout: ['Software testing', 'Test automation', 'Playwright', 'Maestro', 'Mobile app development'],
  sameAs: [PORTFOLIO, 'https://www.linkedin.com/in/markolo%C5%A1i%C4%87/', 'https://github.com/MarkoLosic'],
};

// ---------------------------------------------------------------
// SEO blok za <head>
// ---------------------------------------------------------------
function seoBlock(lang) {
  const t = translate(lang);
  const info = LANGUAGES[lang];
  const url = pageUrl(lang);
  const image = `${SITE}assets/og/og-${lang}.jpg`;
  const others = Object.keys(LANGUAGES).filter((l) => l !== lang);

  const jsonLd = {
    '@context': 'https://schema.org',
    '@graph': [
      AUTHOR,
      { '@type': 'WebSite', '@id': `${SITE}#website`, name: 'PetLink', url: SITE, inLanguage: info.htmlLang, publisher: { '@id': AUTHOR['@id'] } },
      {
        '@type': 'MobileApplication',
        '@id': `${SITE}#app`,
        name: 'PetLink',
        alternateName: ['PetLink app', 'PetLink aplikacija'],
        operatingSystem: 'Android',
        applicationCategory: 'LifestyleApplication',
        description: t('meta.desc'),
        url,
        image: `${SITE}assets/logo.png`,
        installUrl: PLAY_URL,
        sameAs: [PLAY_URL, INSTAGRAM],
        author: { '@id': AUTHOR['@id'] },
        creator: { '@id': AUTHOR['@id'] },
        publisher: { '@id': AUTHOR['@id'] },
        featureList: FEATURE_KEYS.map(([title]) => t(title)),
        inLanguage: Object.values(LANGUAGES).map((l) => l.htmlLang),
        isAccessibleForFree: true,
        offers: { '@type': 'Offer', price: '0', priceCurrency: 'EUR' },
      },
      {
        '@type': 'FAQPage',
        '@id': `${url}#pitanja`,
        inLanguage: info.htmlLang,
        mainEntity: FAQ_KEYS.map(([q, a]) => ({
          '@type': 'Question',
          name: t(q),
          acceptedAnswer: { '@type': 'Answer', text: t(a) },
        })),
      },
      ...VIDEOS.map((v) => ({
        '@type': 'VideoObject',
        name: `PetLink — ${t(v.title)}`,
        description: t(v.desc),
        thumbnailUrl: SITE + v.poster,
        contentUrl: SITE + v.src,
        uploadDate: gitDate(v.src),
        inLanguage: info.htmlLang,
        publisher: { '@id': AUTHOR['@id'] },
      })),
    ],
  };

  return [
    '<!-- SEO:START -->',
    `<title>${esc(t('meta.title'))}</title>`,
    `<meta name="description" content="${esc(t('meta.desc'))}" />`,
    `<link rel="canonical" href="${url}" />`,
    '',
    '<!-- Alternativne jezičke verzije (za Google) -->',
    ...Object.entries(LANGUAGES).map(([l, i]) => `<link rel="alternate" hreflang="${l}" href="${pageUrl(l)}" />`),
    `<link rel="alternate" hreflang="x-default" href="${SITE}" />`,
    '',
    '<!-- Open Graph (deljenje na društvenim mrežama) -->',
    '<meta property="og:type" content="website" />',
    '<meta property="og:site_name" content="PetLink" />',
    `<meta property="og:url" content="${url}" />`,
    `<meta property="og:title" content="${esc(t('meta.title'))}" />`,
    `<meta property="og:description" content="${esc(t('meta.desc'))}" />`,
    `<meta property="og:image" content="${image}" />`,
    '<meta property="og:image:width" content="1200" />',
    '<meta property="og:image:height" content="630" />',
    `<meta property="og:image:alt" content="${esc(t('meta.title'))}" />`,
    `<meta property="og:locale" content="${info.ogLocale}" />`,
    ...others.map((l) => `<meta property="og:locale:alternate" content="${LANGUAGES[l].ogLocale}" />`),
    '<meta name="twitter:card" content="summary_large_image" />',
    `<meta name="twitter:title" content="${esc(t('meta.title'))}" />`,
    `<meta name="twitter:description" content="${esc(t('meta.desc'))}" />`,
    `<meta name="twitter:image" content="${image}" />`,
    '',
    '<!-- Strukturirani podaci (Google) -->',
    `<script type="application/ld+json">${JSON.stringify(jsonLd).replace(/</g, '\\u003c')}</script>`,
    '<!-- SEO:END -->',
  ].join('\n  ');
}

// ---------------------------------------------------------------
// SEO blok za pravne stranice (privacy.html, terms.html)
// Naslov i opis se čitaju iz postojećeg bloka (srpski); jedan URL važi
// za sve jezike (?lang=), pa nema hreflang alternativa.
// ---------------------------------------------------------------
const LEGAL_PAGES = ['privacy.html', 'terms.html'];

function legalSeoBlock(page, html) {
  const block = html.match(SEO_BLOCK)?.[0];
  if (!block) throw new Error(`U ${page} nedostaju markeri <!-- SEO:START --> / <!-- SEO:END -->`);
  const { document } = parseHTML(`<html><head>${block}</head></html>`);
  const title = document.querySelector('title').textContent.trim();
  const desc = document.querySelector('meta[name="description"]').getAttribute('content');
  const url = SITE + page;
  const image = `${SITE}assets/og/og-sr.jpg`;

  return [
    '<!-- SEO:START -->',
    `<title>${esc(title)}</title>`,
    `<meta name="description" content="${esc(desc)}" />`,
    `<link rel="canonical" href="${url}" />`,
    '<meta property="og:type" content="website" />',
    '<meta property="og:site_name" content="PetLink" />',
    `<meta property="og:url" content="${url}" />`,
    `<meta property="og:title" content="${esc(title)}" />`,
    `<meta property="og:description" content="${esc(desc)}" />`,
    `<meta property="og:image" content="${image}" />`,
    '<meta property="og:image:width" content="1200" />',
    '<meta property="og:image:height" content="630" />',
    `<meta property="og:locale" content="${LANGUAGES.sr.ogLocale}" />`,
    '<meta name="twitter:card" content="summary_large_image" />',
    `<meta name="twitter:title" content="${esc(title)}" />`,
    `<meta name="twitter:description" content="${esc(desc)}" />`,
    `<meta name="twitter:image" content="${image}" />`,
    '<!-- SEO:END -->',
  ].join('\n  ');
}

const setLegalLang = (document, lang) => document.querySelectorAll('a[data-legal-link]').forEach((a) => {
  a.setAttribute('href', a.getAttribute('href').split('?')[0] + '?lang=' + lang);
});

// ---------------------------------------------------------------
// Prevedena stranica (hr / bs / en)
// ---------------------------------------------------------------
const isRelative = (u) => u && !/^(#|[a-z]+:|\/|data:)/i.test(u);

function translatedPage(lang) {
  const t = translate(lang);
  const { document } = parseHTML(source);

  document.documentElement.setAttribute('lang', LANGUAGES[lang].htmlLang);
  document.querySelectorAll('[data-i18n]').forEach((el) => { el.textContent = t(el.getAttribute('data-i18n')); });
  document.querySelectorAll('[data-i18n-aria]').forEach((el) => el.setAttribute('aria-label', t(el.getAttribute('data-i18n-aria'))));
  document.querySelectorAll('[data-i18n-alt]').forEach((el) => el.setAttribute('alt', t(el.getAttribute('data-i18n-alt'))));

  const menuToggle = document.getElementById('menu-toggle');
  menuToggle.setAttribute('aria-label', t('menu.open'));
  menuToggle.setAttribute('data-label-open', t('menu.open'));
  menuToggle.setAttribute('data-label-close', t('menu.close'));

  // Izbor jezika: oznaka na dugmetu + aktivna stavka
  document.getElementById('lang-current').textContent = LANGUAGES[lang].label;
  document.querySelectorAll('.lang-option').forEach((a) => {
    const active = a.getAttribute('data-lang') === lang;
    ['bg-brand-50', 'font-semibold', 'text-brand-700'].forEach((c) => a.classList.toggle(c, active));
    if (active) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current');
  });

  // Pravne stranice (privacy.html, terms.html) biraju jezik preko ?lang=
  setLegalLang(document, lang);

  // Preusmeravanje po jeziku radi samo na korenu
  document.getElementById('lang-redirect')?.remove();

  // Stranica je jedan folder dublje: assets/x → ../assets/x, hr/ → ../hr/, ./ → ../
  document.querySelectorAll('[src], [href], [poster]').forEach((el) => {
    for (const attr of ['src', 'href', 'poster']) {
      const v = el.getAttribute(attr);
      if (isRelative(v)) el.setAttribute(attr, '../' + v.replace(/^\.\//, ''));
    }
  });

  const html = '<!DOCTYPE html>\n' + document.documentElement.outerHTML + '\n';
  return html
    .replace(SEO_BLOCK, seoBlock(lang))
    .replace('<html', `<!-- GENERISANO iz index.html + src/i18n.mjs (npm run build) — ne menjaj ručno -->\n<html`);
}

// ---------------------------------------------------------------
// Upis
// ---------------------------------------------------------------
// Srpski koren: menja se samo SEO blok, ostatak fajla ostaje kako je napisan
fs.writeFileSync('index.html', source.replace(SEO_BLOCK, seoBlock('sr')));

for (const lang of Object.keys(LANGUAGES).filter((l) => l !== 'sr')) {
  fs.mkdirSync(LANGUAGES[lang].path, { recursive: true });
  fs.writeFileSync(LANGUAGES[lang].path + 'index.html', translatedPage(lang));
}

for (const page of LEGAL_PAGES) {
  const html = fs.readFileSync(page, 'utf8');
  fs.writeFileSync(page, html.replace(SEO_BLOCK, legalSeoBlock(page, html)));
}

const alternates = Object.keys(LANGUAGES)
  .map((l) => `    <xhtml:link rel="alternate" hreflang="${l}" href="${pageUrl(l)}"/>`)
  .concat(`    <xhtml:link rel="alternate" hreflang="x-default" href="${SITE}"/>`)
  .join('\n');
fs.writeFileSync('sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">
${Object.keys(LANGUAGES).map((l) => `  <url>
    <loc>${pageUrl(l)}</loc>
    <lastmod>${gitDate('index.html', 'src/i18n.mjs')}</lastmod>
${alternates}
  </url>`).join('\n')}
${LEGAL_PAGES.map((p) => `  <url>
    <loc>${SITE}${p}</loc>
    <lastmod>${gitDate(p)}</lastmod>
  </url>`).join('\n')}
</urlset>
`);

fs.writeFileSync('robots.txt', `User-agent: *
Allow: /

Sitemap: ${SITE}sitemap.xml
`);

// ---------------------------------------------------------------
// llms.txt — kratak opis za AI asistente (ChatGPT, Perplexity, Gemini…)
// Engleski tekst iz src/i18n.mjs, pa prati izmene na sajtu.
// ---------------------------------------------------------------
const en = translate('en');
fs.writeFileSync('llms.txt', `# PetLink

> ${en('meta.desc')}

PetLink is a free mobile pet care app for dog and cat owners, available on Google Play for Android (an iOS version is not available yet). The app and this website are available in Serbian, Croatian, Bosnian and English. PetLink was created by Marko Lošić. PetLink is not affiliated with the PetLink microchip registry (petlink.net).

## Features

${FEATURE_KEYS.map(([title, desc]) => `- **${en(title)}**: ${en(desc)}`).join('\n')}

## FAQ

${FAQ_KEYS.map(([q, a]) => `### ${en(q)}\n\n${en(a)}`).join('\n\n')}

## Links

- [Download on Google Play](${PLAY_URL})
${Object.entries(LANGUAGES).map(([l, i]) => `- [Website (${i.label})](${pageUrl(l)})`).join('\n')}
- [Privacy policy](${SITE}privacy.html?lang=en)
- [Terms of use](${SITE}terms.html?lang=en)
`);

// ---------------------------------------------------------------
// 404.html — Vercel ga prikazuje za svaki nepostojeći link.
// Putanje su apsolutne jer se stranica servira na bilo kojoj adresi.
// ---------------------------------------------------------------
const base = new URL(SITE).pathname;
const notFound = { sr: 'Ova stranica ne postoji.', hr: 'Ova stranica ne postoji.', bs: 'Ova stranica ne postoji.', en: 'This page does not exist.' };
fs.writeFileSync('404.html', `<!-- GENERISANO (npm run build) — ne menjaj ručno -->
<!DOCTYPE html>
<html lang="sr-Latn">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <meta name="robots" content="noindex" />
  <title>404 — PetLink</title>
  <link rel="icon" type="image/svg+xml" href="${base}assets/favicon.svg?v=3" />
  <link rel="stylesheet" href="${base}assets/styles.css?v=2" />
</head>
<body class="bg-cream font-sans text-ink">
  <main class="mx-auto flex min-h-screen max-w-xl flex-col items-center justify-center px-6 text-center">
    <img src="${base}assets/logo-80.webp" alt="PetLink" width="80" height="80" class="h-20 w-20 rounded-3xl shadow-soft" />
    <p class="mt-8 font-display text-6xl font-extrabold text-brand-500">404</p>
    <ul class="mt-8 space-y-3">
${Object.entries(LANGUAGES).map(([l, i]) => `      <li lang="${i.htmlLang}"><span class="text-ink/70">${notFound[l]}</span> <a href="${base}${i.path}" class="font-semibold text-brand-600 underline-offset-4 hover:underline">${esc(translate(l)('nav.home'))} →</a></li>`).join('\n')}
    </ul>
  </main>
</body>
</html>
`);

console.log(`pages: ${Object.keys(LANGUAGES).join(', ')} + ${LEGAL_PAGES.join(', ')} (SEO) + sitemap.xml + robots.txt + llms.txt + 404.html`);
