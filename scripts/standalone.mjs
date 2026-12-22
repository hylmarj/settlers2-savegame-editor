import { readFile, writeFile } from 'node:fs/promises';

// Keep the development server and its websocket out of the release policy.
// An inline application needs inline scripts and styles but no network access.
const page = await readFile('dist/index.html', 'utf8');
if (/<script\b[^>]*\bsrc=|<link\b[^>]*rel="stylesheet"/i.test(page)) {
  throw new Error('Unbundled script or stylesheet in the offline build');
}
const notice = await readFile('node_modules/preact/LICENSE', 'utf8');
const policy =
  "default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src data:; connect-src 'none'; base-uri 'none'; form-action 'none'";
const offline =
  page.replace(
    '<head>',
    '<head><meta http-equiv="Content-Security-Policy" content="' + policy + '">',
  ) +
  '\n<!-- Preact\n' +
  notice +
  '-->\n';
for (const name of ['index', 'Settlers-II-Gold-editor']) {
  await writeFile('dist/' + name + '.html', offline);
}
