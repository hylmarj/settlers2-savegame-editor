import assert from 'node:assert/strict';
import { resolve } from 'node:path';
import { describe, it } from 'node:test';
import { localSummary } from './playwright-local.mjs';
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

/**
 * Create the parts of a Playwright case used by the local text reporter.
 * @param {string} title - Distinct case label inside a named suite.
 * @param {string} [status] - Result status, absent when the case never started.
 * @param {string} expectedStatus - Expected outcome declared by the test.
 * @returns {object} A single selected Firefox case.
 */
function browserCase(title, status, expectedStatus = 'passed') {
  return {
    titlePath: () => ['', 'firefox', 'labels.spec.ts', 'Contrast', title],
    location: { file: resolve('labels.spec.ts'), line: 57, column: 3 },
    results: status ? [{ status }] : [],
    expectedStatus,
    outcome: () => (status === expectedStatus ? 'expected' : 'unexpected'),
  };
}

describe('Playwright local summary', () => {
  const run = { status: 'failed', startTime: new Date(0) };

  it('lists every failure past the job preview limit and keeps assertion values readable', () => {
    const cases = Array.from({ length: 31 }, (_, index) => browserCase(`Case ${index}`, 'failed'));
    cases[0].results[0].error = {
      message: '\x1b[31mHráč 1\x1b[0m\nExpected: >= 4.5\nReceived: 3.1',
    };
    cases.push(browserCase('Later success', 'passed'));
    const summary = localSummary(cases, [], run);
    assert.match(summary, /32 selected, 31 failed, 1 passed/);
    assert.equal(summary.match(/^failed \[firefox\]/gm).length, 31);
    assert.ok(summary.includes('labels.spec.ts:57:3 | Contrast / Case 30'));
    assert.ok(summary.includes('Hráč 1 Expected: >= 4.5 Received: 3.1'));
    assert.doesNotMatch(summary, /Later success|\x1b/);
    assert.ok(!summary.includes(process.cwd()));
  });

  it('distinguishes timeouts and interruptions from declared skips and missing results', () => {
    const cases = [
      browserCase('Deadline', 'timedOut'),
      browserCase('Cancelled', 'interrupted'),
      browserCase('Disabled', 'skipped', 'skipped'),
      browserCase('Worker stopped', 'skipped'),
      browserCase('Never started'),
    ];
    const summary = localSummary(cases, [{ value: 'Worker error' }], run);
    assert.ok(summary.includes('1 timed out, 1 interrupted, 1 skipped, 2 did not run'));
    assert.match(summary, /^interrupted .*Cancelled$/m);
    assert.match(summary, /^skipped .*Disabled$/m);
    assert.match(summary, /^did not run .*Never started$/m);
    assert.match(summary, /^Runner error: Worker error$/m);
  });

  it('reports an error before any case was selected', () => {
    const summary = localSummary([], [{ message: 'Cannot start preview' }], run);
    assert.ok(summary.includes('0 selected, 1 runner error'));
    assert.ok(summary.includes('Cannot start preview'));
  });
});
