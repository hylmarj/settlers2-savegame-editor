import { readFile, writeFile } from 'node:fs/promises';
import metadata from '../package.json' with { type: 'json' };
import { describeAsset } from './release-asset.mjs';

// Keep the development server and its websocket out of the release policy.
// An inline application needs inline scripts and styles but no network access.
const page = await readFile('dist/index.html', 'utf8');
if (/<script\b[^>]*\bsrc=|<link\b[^>]*rel="stylesheet"/i.test(page)) {
  throw new Error('Unbundled script or stylesheet in the offline build');
}
const license = await readFile('LICENSE', 'utf8');
const notice = await readFile('node_modules/preact/LICENSE', 'utf8');
const bz = (await readFile('third-party/bzip2/LICENSE', 'utf8')).replace(/^-+$/gm, '');
const policy =
  "default-src 'none'; script-src 'unsafe-inline' 'wasm-unsafe-eval'; style-src 'unsafe-inline'; img-src data:; connect-src 'none'; base-uri 'none'; form-action 'none'";
const offline =
  page.replace(
    '<head>',
    '<head><meta http-equiv="Content-Security-Policy" content="' + policy + '">',
  ) +
  '\n<!-- Settlers II Savegame Editor\n' +
  license +
  '-->\n<!-- Preact\n' +
  notice +
  '\nlibbzip2\n' +
  bz +
  '-->\n';
for (const name of ['index', 'Settlers-II-Gold-editor']) {
  await writeFile('dist/' + name + '.html', offline);
}

// Keep the receipt outside dist/site. The single HTML file still works offline.
const receipt = describeAsset(Buffer.from(offline), metadata.version);
await writeFile('dist/standalone.json', JSON.stringify(receipt) + '\n');
