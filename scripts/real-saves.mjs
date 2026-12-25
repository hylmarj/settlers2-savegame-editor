/**
 * Exercise an offline build with copies of known good DOS 1.51 saves.
 * Run from an unpacked project with Node 24 and Playwright installed.
 * Arguments: path to the standalone HTML and path to a directory of TRANS files.
 * Only Playwright temporary downloads are used. The input directory stays untouched.
 */
import assert from 'node:assert/strict';
import { readFile, readdir } from 'node:fs/promises';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { goldContract, goldMarker } from '../tests/fixtures/goldWords.ts';
import { rttrVocabulary } from '../tests/fixtures/rttrVocabulary.ts';
import { chromium, firefox, webkit } from '@playwright/test';

const [html, directory] = process.argv.slice(2);
assert(html && directory, 'Pass the offline HTML and the directory of known good saves.');
const fileNames = (await readdir(directory)).filter((name) =>
  /^TRANS\d{3}(?: ?\(\d+\))?\.DAT$/i.test(name),
);
assert(fileNames.length > 0, 'No TRANS files found.');

// Keep the expected offsets independent of the application and its display order.
const inventoryContract = goldContract(rttrVocabulary);
const offsets = new Map(inventoryContract.map(([key, offset]) => [key, offset]));

/**
 * Search for adjacent structure and inventory headers without parsing the road network.
 * @param {Buffer} bytes Original bytes of a known complete save.
 * @returns {Map} Active slots with the first writable offset and the building owner.
 * @throws If descriptors are ambiguous or a reverse reference is inconsistent.
 */
function findActive(bytes) {
  const structures = [];
  const matches = [];
  for (let i = 0; i + 34 <= bytes.length; i++) {
    const stride = bytes.readUInt32LE(i + 12);
    if ((stride !== 28 && stride !== 141) || bytes.readUInt16LE(i + 28) !== 1) continue;
    const capacity = bytes.readUInt32LE(i);
    const length = bytes.readUInt32LE(i + 30);
    if (!capacity || capacity * stride !== length || i + 34 + length > bytes.length) continue;
    if (stride === 28) structures.push({ base: i + 34, end: i + 34 + length });
    else
      for (const s of structures)
        if (s.end === i)
          matches.push({
            start: s.base,
            base: i + 34,
            capacity,
            expected: bytes.readUInt32LE(i + 16),
          });
  }
  assert.equal(matches.length, 1, 'Expected a unique adjacent pair of tables.');
  const { start, base, capacity, expected } = matches[0];
  const active = new Map();
  for (let slot = 0; slot < capacity; slot++) {
    const address = base + 141 * slot;
    const building = bytes.readUInt16LE(address + 138);
    if (building === 65535) continue;
    const at = start + 28 * building;
    assert(at + 28 <= base - 34 && [22, 23, 24].includes(bytes[at]));
    assert.equal(bytes.readUInt16LE(at + 16), slot);
    active.set(slot, { address, owner: bytes[at + 3], structure: at });
  }
  assert.equal(active.size, expected);
  return active;
}

/**
 * Inspect all fields on every building and, optionally, dispatch a distinct value in each.
 * @param {import('@playwright/test').Page} page Browser showing the current save.
 * @param {Buffer} bytes Expected input. A private copy is patched for comparison.
 * @param {boolean} edit Whether to dispatch input events after comparing the values.
 * @returns {Promise<Buffer>} Expected contents after all actions.
 */
async function inspect(page, bytes, edit) {
  const active = findActive(bytes);
  const expected = Buffer.from(bytes);
  assert.equal(await page.locator('.directory button').count(), active.size);
  for (const [slot, { address, owner, structure }] of active) {
    await page.getByTestId('row-' + slot).click();
    assert.equal(await page.getByTestId('player').inputValue(), String(owner));
    assert.equal(await page.getByTestId('building').inputValue(), String(slot));
    const patch = {};
    const values = await page
      .locator('.field input')
      .evaluateAll((fields) => Object.fromEntries(fields.map((f) => [f.id, f.value])));
    assert.equal(Object.keys(values).length, offsets.size);
    for (const [key, offset] of offsets) {
      const current = bytes.readUInt16LE(address + offset);
      assert.equal(values[key], String(current), key + ' at slot ' + slot);
      const value = goldMarker(slot, offset, current);
      if (edit) {
        expected.writeUInt16LE(value, address + offset);
        // Each nonzero HQ rank edit also supplies any missing guards.
        // Use the physical rank offset here, independent of application code.
        if (bytes[structure] === 24 && offset >= 106 && offset <= 114) {
          const guard = structure + 20 + (offset - 106) / 2;
          const quota = bytes[guard] >>> 4;
          if ((bytes[guard] & 15) < quota) expected[guard] = 17 * quota;
        }
        patch[key] = String(value);
      }
    }
    // Batch browser input events to avoid hundreds of animated scrolls.
    if (edit)
      await page.evaluate((changes) => {
        for (const [id, value] of Object.entries(changes)) {
          const input = document.getElementById(id);
          input.value = value;
          input.dispatchEvent(new Event('input', { bubbles: true }));
        }
      }, patch);
  }
  return expected;
}

/**
 * Check every translation on the last edited inventory before exporting.
 * Read all labels in one browser call so large saves need no extra map traversal.
 * @param {import('@playwright/test').Page} page Editor with pending changes.
 * @returns {Promise<void>} Resolves when the selection and localized labels match.
 * @throws If a language switch changes the selected building or mislabels an item.
 */
async function checkTranslations(page) {
  const building = page.getByTestId('building');
  const selected = await building.inputValue();
  for (const language of Object.keys(inventoryContract[0][2])) {
    await page.getByTestId('language').selectOption(language);
    await page.locator('html[lang="' + language + '"]').waitFor();
    assert.equal(await building.inputValue(), selected);
    const labels = await page
      .locator('.field input')
      .evaluateAll((fields) =>
        Object.fromEntries(fields.map((field) => [field.id, field.getAttribute('aria-label')])),
      );
    for (const [key, , names] of inventoryContract) {
      assert.equal(labels[key], names[language], language + ' label for ' + key);
    }
  }
}

/**
 * Compare a downloaded buffer, including every byte outside the requested words.
 * @param {import('@playwright/test').Browser} browser Test browser with internet disabled per page.
 * @param {string} name Basename of an input under the specified directory.
 * @returns {Promise<void>} Resolves only after reopening the checked output.
 */
async function exercise(browser, name) {
  const page = await browser.newPage({
    offline: browser.browserType().name() !== 'webkit',
    viewport: { width: 1366, height: 800 },
  });
  // WebKit's offline flag also disables file URLs. Explicitly block HTTP(S) in every engine.
  await page.context().route(/^https?:/, (route) => route.abort('internetdisconnected'));
  const failures = [];
  page.on('pageerror', (err) => failures.push(err.message));
  page.on('request', (req) => {
    if (/^https?:/.test(req.url())) failures.push('Network request');
  });
  try {
    page.setDefaultTimeout(25000);
    const path = join(directory, name);
    const input = await readFile(path);
    const count = findActive(input).size;
    const id = (key) => page.getByTestId(key);
    await page.goto(pathToFileURL(html).href);
    assert.equal(await page.locator('html').getAttribute('lang'), 'en');
    await id('file').setInputFiles(path);
    await id('editor').waitFor();
    const expected = await inspect(page, input, true);
    await checkTranslations(page);
    // A collapsed group has no item buttons. Expand each inventory explicitly
    // before comparing the number of visible edits to the independent total.
    assert.equal(await page.locator('.edit-group').count(), count);
    await page.locator('.edit-toggle[aria-expanded=false]').evaluateAll((buttons) => {
      for (const button of buttons) button.click();
    });
    assert.equal(await page.locator('.entries .change').count(), count * offsets.size);
    await id('agree').check();
    const [download] = await Promise.all([page.waitForEvent('download'), id('save').click()]);
    assert.equal(download.suggestedFilename(), name.slice(0, 8).toUpperCase() + '.DAT');
    const actual = await readFile(await download.path());
    assert(actual.equals(expected), 'Downloaded bytes differ from the expected output.');
    // Closing after checking the actual bytes is intentional in this positive path.
    await id('confirm-saved').click();
    await id('confirmed').waitFor();
    await id('exit').click();
    await id('file').setInputFiles({
      name: download.suggestedFilename(),
      mimeType: 'application/octet-stream',
      buffer: actual,
    });
    await id('editor').waitFor();
    await inspect(page, actual, false);
    assert((await readFile(path)).equals(input), 'Input file was modified.');
    assert.deepEqual(failures, []);
    console.log(
      browser.browserType().name(),
      name,
      input.length,
      'bytes',
      count,
      'inventories',
      count * offsets.size,
      'fields OK',
    );
  } finally {
    await page.close();
  }
}

for (const engine of [chromium, firefox, webkit]) {
  const browser = await engine.launch();
  try {
    console.log(engine.name(), browser.version());
    for (const name of fileNames) await exercise(browser, name);
  } finally {
    await browser.close();
  }
}
