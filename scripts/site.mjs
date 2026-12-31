import { copyFile, mkdir, readFile, writeFile } from 'node:fs/promises';
import { languages as codes } from '../src/i18n/Language.ts';
import { website, repository, directory, download, illustration } from '../src/i18n/publication.ts';
import { guideText } from '../src/i18n/guide.ts';
import { GOODS_LIMIT, RANK_LIMIT } from '../src/model/quantityLimits.ts';
import metadata from '../package.json' with { type: 'json' };
import { verifyAsset } from './release-asset.mjs';

// The interactive editor comes from the matching standalone build. Check it
// before writing any localized output, including when regenerating only the guides.
const tag = 'v' + metadata.version;
if (process.env.RELEASE_TAG && process.env.RELEASE_TAG !== tag) {
  throw new Error('Release tag does not match package.json');
}
const token = process.env.GOOGLE_SITE_VERIFICATION?.trim();
if (token && !/^[a-zA-Z0-9_-]+$/.test(token)) {
  throw new Error('GOOGLE_SITE_VERIFICATION must contain only the HTML verification token');
}
const builtHtml = await readFile('dist/Settlers-II-Gold-editor.html');
const receipt = JSON.parse(await readFile('dist/standalone.json', 'utf8'));
verifyAsset(builtHtml, metadata.version, receipt);
const offline = builtHtml.toString('utf8');
const texts = await Promise.all(
  codes.map(async (code) => (await import(`../src/i18n/${code}.ts`))[code]),
);
const style = await readFile('scripts/guide.css', 'utf8');
const target = 'dist/site/';
const images = [
  'preview.png',
  ...codes.flatMap((code) => [
    illustration(code, 'welcome'),
    illustration(code, 'editor'),
    illustration(code, 'finder'),
    illustration(code, 'rttr'),
    illustration(code, 'military'),
  ]),
];

/**
 * Escape catalog content for text nodes and double-quoted attributes.
 * @param {string} value Plain translated text.
 * @returns {string} HTML with no active markup.
 */
function escape(value) {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');
}

/**
 * Describe each alternate, including the current page. Language links in the
 * body remain relative so local previews work under any deployment prefix.
 * @param {string} route Either the empty editor path or the guide subdirectory.
 * @param {string} root Relative link back to the project root.
 * @returns {{alternate:string,links:string}} Head tags and a visible language menu.
 */
function navigation(route, root) {
  const alternate = [...codes, 'x-default']
    .map((code) => {
      const prefix = directory(code === 'x-default' ? 'en' : code);
      return `<link rel="alternate" hreflang="${code}" href="${website}${prefix}${route}">`;
    })
    .join('\n');
  const links = texts
    .map(
      ({ locale, languageName }) =>
        `<a lang="${locale}" hreflang="${locale}" href="${root}${directory(locale)}${route}">${escape(languageName)}</a>`,
    )
    .join(' ');
  return { alternate, links };
}

/**
 * Build a localized head. Keep marketing and user activity out of the schema.
 * @param {object} t Catalog for this route.
 * @param {string} route Relative path within the current language.
 * @param {string} alternate Reciprocal hreflang tags.
 * @returns {string} Metadata for either the application or its how-to page.
 */
function head(t, route, alternate) {
  const url = website + directory(t.locale) + route;
  const name = route ? t.guideTitle : t.pageTitle;
  const description = route ? t.tagline : t.description;
  const image = website + 'images/preview.png';
  const schema = {
    '@context': 'https://schema.org',
    name,
    url,
    image,
    inLanguage: t.locale,
    description,
    ...(route
      ? { '@type': 'WebPage', isPartOf: { '@type': 'WebSite', url: website } }
      : {
          '@type': 'SoftwareApplication',
          applicationCategory: 'UtilitiesApplication',
          operatingSystem: 'Cross-platform',
          softwareVersion: metadata.version,
          offers: { '@type': 'Offer', price: 0, priceCurrency: 'EUR' },
          screenshot: website + 'images/' + illustration(t.locale, 'editor'),
          license: repository + '/blob/' + tag + '/LICENSE',
          downloadUrl: `${repository}/releases/download/${tag}/Settlers-II-Editor-${tag}.html`,
        }),
  };
  return `<title>${escape(name)}</title>
<meta name="description" content="${escape(description)}">
${token ? `<meta name="google-site-verification" content="${token}">` : ''}
<link rel="canonical" href="${url}">
${alternate}
<meta property="og:type" content="website">
<meta property="og:title" content="${escape(name)}">
<meta property="og:description" content="${escape(description)}">
<meta property="og:url" content="${url}">
<meta property="og:image" content="${image}">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="${escape(t.tagline)}">
<meta name="twitter:card" content="summary_large_image">
<script type="application/ld+json">${JSON.stringify(schema).replaceAll('<', '\\u003c')}</script>`;
}

/**
 * Explain a complete save round trip even if scripts are disabled.
 * @param {object} t Catalog for the requested language.
 * @param {string} root Relative prefix for shared screenshot assets.
 * @param {boolean} guide Include the detailed guide and screenshots when true.
 * @param {string} links Static anchors for all languages of the same page.
 * @returns {string} Semantic content shared between the guide and the initial HTML.
 */
function article(t, root, guide, links) {
  const details = guideText[t.locale];
  const number = new Intl.NumberFormat(t.locale);
  const title = guide ? t.guideTitle : t.pageTitle;
  const action = guide ? '../' : './guide/';
  const label = guide ? t.back : t.guide;
  const goods = t.stockHint.replace('{limit}', number.format(GOODS_LIMIT));
  const army = t.armyHint.replace('{limit}', number.format(RANK_LIMIT));
  return `<article class="manual">
  <nav aria-label="${escape(t.language)}">${links}</nav>
  <p class="edition">${escape(t.format)} · ${tag}</p>
  <h1>${escape(title)}</h1>
  <p>${escape(t.tagline)} ${escape(t.local)}.</p>
  <a class="open" href="${action}">${escape(label)}</a>
  <h2>1. ${escape(t.backup)}</h2><p>${escape(t.backupText)}</p>
  ${guide ? `<img src="${root}images/${illustration(t.locale, 'welcome')}" alt="${escape(t.start)}">` : ''}
  <h2>2. ${escape(t.choose)}</h2><p>${escape(t.chooseText)}</p>
  ${
    guide
      ? `<p>${escape(t.helpHeadquarters)}</p><h3>Gold Edition</h3><p>${escape(t.helpOwner)}</p><p>${escape(t.helpGoldScope)}</p><p>${escape(t.helpWorkers)}</p>
    <img src="${root}images/${illustration(t.locale, 'editor')}" alt="${escape(t.screenshot)}">
    <dl><dt>${escape(t.goods)}</dt><dd>${escape(goods)}</dd>
    <dt>${escape(t.soldiers)}</dt><dd>${escape(army)}</dd></dl>
    <p>${escape(t.helpChanges)}</p>
    <h3>${escape(t.finder.title)}</h3>
    <p>${escape(t.finder.help)}</p>
    <img src="${root}images/${illustration(t.locale, 'finder')}" alt="${escape(t.finder.alt)}">
    <h3>Return to the Roots</h3>
    <p>${escape(t.helpRttr)}</p><p>${escape(details.harbor)}</p>
    <p>${escape(details.example)}</p>
    <img src="${root}images/${illustration(t.locale, 'rttr')}" alt="${escape(details.screenshot)}">
    <p>${escape(details.minimum)}</p><p>${escape(details.owners)}</p><p>${escape(t.helpNoStorage)}</p>
    <h3>${escape(t.posts.military)}</h3>
    <p>${escape(t.finder.confirm)}</p>
    <p>${escape(t.postBatch.help)}</p><p>${escape(t.postBatch.protected)}</p>
    <p>${escape(t.posts.help)}</p><p>${escape(t.posts.rules)}</p><p>${escape(t.posts.gold)}</p><p>${escape(t.posts.locked)} ${escape(t.posts.reassign)}</p>
    <img src="${root}images/${illustration(t.locale, 'military')}" alt="${escape(t.posts.alt)}">`
      : ''
  }
  <h2>3. ${escape(t.play)}</h2><p>${escape(t.playText)}</p>
  ${
    guide
      ? `<p>${escape(t.helpExport)}</p><p>${escape(details.copy)}</p>
  <p>${escape(details.helpers)}</p><p>${escape(t.helpCounts)}</p>`
      : ''
  }
  <h2>${escape(t.offline)}</h2><p>${escape(t.downloadTip)}</p>
  <nav><a href="${action}">${escape(label)}</a><a href="${download}">${escape(t.offline)}</a>
  <a href="${repository}">${escape(t.project)}</a><a href="${repository}/issues/new">${escape(t.report)}</a></nav>
  <small>${escape(t.unofficial)}</small></article>`;
}

/**
 * Transform only the shell of the standalone document. A release with an
 * incompatible shell must fail here instead of shipping blank localized pages.
 * @param {object} t Current locale.
 * @param {string} meta Generated document metadata.
 * @param {string} body Readable fallback replaced when the editor starts.
 * @returns {string} Hosted application with the published scripts and CSP intact.
 */
function editor(t, meta, body) {
  const prefix = offline.split('<script', 1)[0];
  const description = /<meta\s+name="description"[^>]*>/;
  const title = /<title>[^<]+<\/title>/;
  const mount = '<div id="app"></div>';
  if (
    !prefix.includes('<html lang="en">') ||
    !description.test(prefix) ||
    !title.test(prefix) ||
    !offline.includes(mount)
  ) {
    throw new Error('Unsupported standalone HTML');
  }
  return offline
    .replace('<html lang="en">', `<html lang="${t.locale}" data-language="${t.locale}">`)
    .replace(description, '')
    .replace(title, () => meta)
    .replace(mount, () => `<div id="app"><style>${style}</style>${body}</div>`);
}

await mkdir(target + 'images', { recursive: true });
for (const name of images) await copyFile('docs/images/' + name, target + 'images/' + name);
const urls = [];
for (const t of texts) {
  const base = directory(t.locale);
  await mkdir(target + base + 'guide', { recursive: true });
  for (const route of ['', 'guide/']) {
    const root = '../'.repeat(Number(!!base) + Number(!!route)) || './';
    const { alternate, links } = navigation(route, root);
    const meta = head(t, route, alternate);
    const body = article(t, root, !!route, links);
    const page = route
      ? `<!doctype html>
<html lang="${t.locale}"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; img-src 'self'; style-src 'unsafe-inline'; base-uri 'none'">
${meta}<style>${style}</style></head>
<body style="margin:0;background:#f9f6ec"><main>${body}</main></body></html>`
      : editor(t, meta, body);
    await writeFile(target + base + route + 'index.html', page);
    urls.push(`  <url><loc>${website}${base}${route}</loc></url>`);
  }
}
await writeFile(
  target + 'sitemap.xml',
  `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.join('\n')}
</urlset>\n`,
);
