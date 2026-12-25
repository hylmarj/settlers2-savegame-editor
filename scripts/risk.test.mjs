import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, it } from 'node:test';
import { fileURLToPath } from 'node:url';

const cli = fileURLToPath(new URL('./risk.mjs', import.meta.url));
const config = readFileSync(new URL('../crap.config.json', import.meta.url), 'utf8');
const source = 'src/inventory unit.ts';

/**
 * Create a tiny fresh checkout with no .git directory and no real game data.
 * Exercise the actual installed analyzer and isolate every filesystem effect.
 *
 * @param {import('node:test').TestContext} context - Cleans up after assertions.
 * @param {string} code - TypeScript source for one inventory module.
 * @param {string | undefined} lcov - Optional LCOV report for this module.
 * @returns {{status:number|null, stdout:string, stderr:string, report:object|undefined}}
 *   Process output and any report generated in this run.
 */
function run(context, code, lcov) {
  const cwd = mkdtempSync(join(tmpdir(), 'inventory risk test '));
  context.after(() => rmSync(cwd, { recursive: true, force: true, maxRetries: 3 }));
  mkdirSync(join(cwd, 'src'));
  mkdirSync(join(cwd, 'coverage'));
  writeFileSync(join(cwd, 'crap.config.json'), config);
  writeFileSync(join(cwd, source), code);
  if (lcov !== undefined) writeFileSync(join(cwd, 'coverage/lcov.info'), lcov);
  const reportPath = join(cwd, 'coverage/crap.json');
  writeFileSync(reportPath, '{"stale":true}');
  const inheritedIndex = join(cwd, 'unrelated-index');
  const env = { ...process.env, GIT_INDEX_FILE: inheritedIndex };
  const { status, stdout, stderr } = spawnSync(process.execPath, [cli], {
    cwd,
    encoding: 'utf8',
    env,
  });
  assert.equal(existsSync(join(cwd, '.git')), false);
  assert.equal(existsSync(inheritedIndex), false);
  assert.equal(readFileSync(join(cwd, source), 'utf8'), code);
  const report = existsSync(reportPath) ? JSON.parse(readFileSync(reportPath, 'utf8')) : undefined;
  return { status, stdout, stderr, report };
}

/**
 * Generate an LCOV record for a one-line function with a controlled hit count.
 * @param {number} hits - Number of line executions, including a real zero.
 * @param {string} file - Source file recorded by Jest.
 * @returns {string} Complete report record with Windows line endings.
 */
function coverage(hits, file = source) {
  return ['TN:', 'SF:' + file, 'DA:1,' + hits, 'end_of_record', ''].join('\r\n');
}

describe('whole-project risk gate', () => {
  const branching = 'export function select(a,b,c,d,e,f){ return a || b || c || d || e || f; }';
  for (const [code, hits, score, exit] of [
    [branching, 1, 6, 0],
    [branching, 0, 42, 1],
    ['function choose(a,b,c,d,e){ return a || b || c || d || e; }', 0, 30, 1],
    [
      'export function atLimit(...args){ return ' +
        Array.from({ length: 15 }, (_, i) => 'args[' + i + ']').join(' || ') +
        '; }',
      1,
      15,
      0,
    ],
    [
      'export function overLimit(...args){ return ' +
        Array.from({ length: 16 }, (_, i) => 'args[' + i + ']').join(' || ') +
        '; }',
      1,
      16,
      1,
    ],
  ]) {
    it('reports CRAP ' + score + ' and exits with ' + exit + ' in a ZIP extraction', (context) => {
      const result = run(context, code, coverage(hits));
      assert.equal(result.status, exit, result.stderr);
      assert.equal(result.report.threshold, 15);
      assert.equal(result.report.checked, 1);
      assert.equal(result.report.failed, exit);
      assert.equal(result.report.functions[0].crap, score);
      assert.equal(result.report.functions[0].file, source);
      assert.match(result.stdout, /inventory unit.ts:1/);
    });
  }

  for (const [reason, code, lcov] of [
    ['a missing report', branching, undefined],
    ['an empty report', branching, ''],
    ['a truncated record', branching, 'SF:' + source + '\nDA:1,1'],
    ['a missing source', branching, coverage(1, 'src/elsewhere.ts')],
    ['a project with no functions', 'export const version = 1;', coverage(1)],
  ]) {
    it('rejects ' + reason + ' and removes any stale result', (context) => {
      const result = run(context, code, lcov);
      assert.equal(result.status, 2, result.stderr);
      assert.equal(result.report, undefined);
      assert.match(result.stderr, /Cannot measure CRAP/);
    });
  }
});
