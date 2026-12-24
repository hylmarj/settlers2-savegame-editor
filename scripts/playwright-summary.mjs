import { appendFileSync, readFileSync } from 'node:fs';
import { stripVTControlCharacters } from 'node:util';

/**
 * Keep console colors, multiline assertions and Markdown syntax out of the
 * table structure. Bound each cell before escaping to limit report size.
 * @param {string} value - Text from a test or the browser under test.
 * @returns {string} One line of literal text for a GitHub Markdown table.
 */
function cell(value) {
  const text = stripVTControlCharacters(value).replace(/\s+/gu, ' ').trim();
  const excerpt = text.length > 420 ? text.slice(0, 417) + '...' : text;
  return excerpt.replace(/[\\|`*_[\]<>~&@!]/g, (char) => `&#${char.charCodeAt(0)};`);
}

/**
 * A spec can pass on one browser and fail on another. Check each outcome
 * independently and keep the first assertion, including its measured widths.
 * @param {import('@playwright/test/reporter').JSONReportSuite} suite - A file or describe block.
 * @returns {Generator<string[]>} One row per unexpected project outcome.
 */
function* failures(suite) {
  for (const spec of suite.specs) {
    for (const test of spec.tests) {
      if (test.status !== 'unexpected') continue;
      const result = test.results[0];
      const message =
        result?.error?.message ??
        result?.error?.value ??
        result?.errors?.[0]?.message ??
        result?.status;
      yield [test.projectName, spec.title, `${spec.file}:${spec.line}`, message ?? 'No result'];
    }
  }
  for (const child of suite.suites ?? []) yield* failures(child);
}

/**
 * Include runner errors even when a worker could not start a single test.
 * Limit large failures to a short preview. The full log remains in Actions.
 * @param {import('@playwright/test/reporter').JSONReport} report - Playwright JSON output.
 * @returns {string} A Markdown summary, empty for an earlier successful Windows run.
 */
export function failureSummary(report) {
  const rows = report.suites.flatMap((suite) => [...failures(suite)]);
  for (const error of report.errors) {
    rows.push(['Runner', 'Outside a test', '-', error.message ?? error.value ?? 'Unknown error']);
  }
  if (!rows.length) return '';
  const lines = [
    '### Playwright failures',
    '',
    '| Profile | Test | File and line | First error |',
    '| --- | --- | --- | --- |',
  ];
  for (const row of rows.slice(0, 25)) lines.push('| ' + row.map(cell).join(' | ') + ' |');
  if (rows.length > 25) lines.push('', `Showing 25 of ${rows.length} failures. See the full log.`);
  return lines.join('\n') + '\n';
}

if (import.meta.main) {
  try {
    const report = JSON.parse(readFileSync(process.env.PLAYWRIGHT_JSON_OUTPUT_FILE, 'utf8'));
    const summary = failureSummary(report);
    if (summary) appendFileSync(process.env.GITHUB_STEP_SUMMARY, summary);
  } catch {
    // A worker crash can interrupt JSON output. Keep the original job failure.
    console.warn('Playwright summary unavailable. See the browser test log.');
  }
}
