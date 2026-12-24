import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { failureSummary } from './playwright-summary.mjs';

/**
 * Reproduce the nested suite and mixed browser outcomes of a layout failure.
 * @param {object} result - WebKit result with the first assertion failure.
 * @returns {object} The fields read from Playwright's JSON report.
 */
function layoutReport(result) {
  const spec = {
    file: 'interface.spec.ts',
    line: 324,
    title: 'fits at 320 CSS pixels',
    tests: [
      { projectName: 'chromium', status: 'expected' },
      { projectName: 'firefox', status: 'skipped' },
      { projectName: 'webkit', status: 'unexpected', results: [result] },
    ],
  };
  return { suites: [{ specs: [], suites: [{ specs: [spec] }] }], errors: [] };
}

describe('Playwright job summary', () => {
  it('identifies only the failed browser and retains the measured widths', () => {
    const message = '\x1b[31mfr · 320px · building\x1b[0m\nExpected: 110\nReceived: 116';
    const report = layoutReport({ error: { message } });
    const summary = failureSummary(report);
    assert.ok(summary.includes('| webkit | fits at 320 CSS pixels | interface.spec.ts:324 |'));
    assert.ok(summary.includes('fr · 320px · building Expected: 110 Received: 116'));
    assert.doesNotMatch(summary, /chromium|firefox|\x1b/);
  });

  it('keeps test markup and multiline errors inside a single table cell', () => {
    const message = '| \r\n![link](x) <img> &lt; `code` @user';
    const summary = failureSummary(layoutReport({ error: { message } }));
    const row = summary.trimEnd().split('\n').at(-1);
    assert.equal(row.split('|').length, 6);
    assert.ok(row.includes('&#124;'));
    assert.doesNotMatch(summary, /[<>`@\[\]]|&lt;/);
  });

  it('uses the first formatted assertion when there is no primary error', () => {
    const report = layoutReport({
      errors: [{ message: 'Assertion failed' }, { message: 'Cleanup failed' }],
    });
    const summary = failureSummary(report);
    assert.ok(summary.includes('Assertion failed'));
    assert.ok(!summary.includes('Cleanup failed'));
  });

  it('identifies runner errors and limits a large failure to a preview', () => {
    const errors = Array.from({ length: 30 }, () => ({
      value: 'Worker stopped ' + 'x'.repeat(800),
    }));
    const summary = failureSummary({ suites: [], errors });
    assert.equal(summary.match(/Worker stopped/g).length, 25);
    assert.ok(!summary.includes('x'.repeat(420)));
    assert.ok(summary.includes('Showing 25 of 30'));
  });

  it('omits a successful report if a subsequent Windows step failed before testing', () => {
    assert.equal(failureSummary({ suites: [], errors: [] }), '');
  });
});
