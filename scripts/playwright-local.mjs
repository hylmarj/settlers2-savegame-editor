import { mkdirSync, writeFileSync } from 'node:fs';
import { join, relative, sep } from 'node:path';
import { stripVTControlCharacters } from 'node:util';

/**
 * Match the distinction Playwright makes between skipped and unstarted tests.
 * Interrupted workers can leave a skipped result even for an enabled test.
 * @param {import('@playwright/test/reporter').TestCase} test - One selected case on one profile.
 * @returns {string} A short outcome for the counts and the individual entry.
 */
function outcome(test) {
  const result = test.results.at(-1);
  if (!result) return 'did not run';
  if (result.status === 'interrupted') return 'interrupted';
  if (result.status === 'skipped')
    return test.expectedStatus === 'skipped' ? 'skipped' : 'did not run';
  const final = test.outcome();
  if (final === 'expected') return 'passed';
  if (final === 'flaky') return 'flaky';
  return result.status === 'timedOut' ? 'timed out' : 'failed';
}

/**
 * Retain measured and expected values on one line. Keep stack traces,
 * screenshots and save data out of the report.
 * @param {import('@playwright/test/reporter').TestError} error - Assertion or runner error.
 * @returns {string} A plain text excerpt without console formatting or the project prefix.
 */
function excerpt(error) {
  return stripVTControlCharacters(error.message ?? error.value ?? 'Unknown error')
    .replaceAll(process.cwd() + sep, '')
    .replace(/\s+/gu, ' ')
    .trim()
    .slice(0, 600);
}

/**
 * Include every affected case, even if a worker never started. Keep the
 * source location relative to the directory used for the Playwright command.
 * @param {import('@playwright/test/reporter').TestCase[]} tests - Selected cases in suite order.
 * @param {import('@playwright/test/reporter').TestError[]} errors - Errors outside a test.
 * @param {import('@playwright/test/reporter').FullResult} run - Final status and start time.
 * @returns {string} Counts followed by every exception to a clean run.
 */
export function localSummary(tests, errors, run) {
  const counts = new Map();
  const lines = [];
  for (const test of tests) {
    const status = outcome(test);
    counts.set(status, (counts.get(status) ?? 0) + 1);
    if (status === 'passed') continue;

    const [, profile, , ...titles] = test.titlePath();
    const { file, line, column } = test.location;
    const source = `${relative(process.cwd(), file)}:${line}:${column}`;
    lines.push(`${status} [${profile}] ${source} | ${titles.join(' / ')}`);
    const error = test.results.find((result) => result.error)?.error;
    if (error) lines.push('  ' + excerpt(error));
  }

  for (const error of errors) lines.push('Runner error: ' + excerpt(error));
  const totals = Array.from(counts, ([status, count]) => `${count} ${status}`);
  const runnerErrors = `${errors.length} runner error${errors.length === 1 ? '' : 's'}`;
  return [
    `Playwright ${run.status} | ${run.startTime.toISOString()}`,
    [`${tests.length} selected`, ...totals, runnerErrors].join(', '),
    '',
    ...lines,
    '',
  ].join('\n');
}

/** Save a portable summary without changing Playwright's exit status. */
export default class LocalReporter {
  #tests = [];
  #errors = [];
  #path;

  /**
   * Resolve the destination from the working directory used to launch the tests.
   * @param {{ fileName: string }} options - Separate names for full and offline WebKit runs.
   */
  constructor({ fileName }) {
    this.#path = join('playwright-report', fileName);
  }

  /**
   * Replace the previous report immediately so a hard crash cannot look like success.
   * @param {import('@playwright/test/reporter').FullConfig} _config - Resolved runner settings.
   * @param {import('@playwright/test/reporter').Suite} suite - Root of the filtered suite.
   * @returns {void} Creates an incomplete report before any test starts.
   */
  onBegin(_config, suite) {
    if (process.argv.includes('--list')) return;
    this.#tests = suite.allTests();
    mkdirSync('playwright-report', { recursive: true });
    writeFileSync(this.#path, 'Playwright started but has not written a final result.\n');
  }

  /**
   * Include runner failures alongside individual assertions.
   * @param {import('@playwright/test/reporter').TestError} error - Error outside an individual case.
   * @returns {void} Retains the error until the report is written.
   */
  onError(error) {
    this.#errors.push(error);
  }

  /**
   * Preserve the last completed run when a developer only lists test names.
   * @param {import('@playwright/test/reporter').FullResult} run - Playwright's final outcome.
   * @returns {void} Writes the final summary and prints its path for a test run.
   */
  onEnd(run) {
    if (process.argv.includes('--list')) return;
    writeFileSync(this.#path, localSummary(this.#tests, this.#errors, run));
    console.log(`Playwright summary: ${this.#path}`);
  }
}
