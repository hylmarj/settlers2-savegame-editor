import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { checkAll } from './check.mjs';

describe('Project checks', () => {
  it('runs every release check once and builds before starting browsers', () => {
    const calls = [];
    const results = checkAll((stage) => {
      calls.push(stage);
      return true;
    });
    assert.deepEqual(calls, [
      'format:check',
      'lint',
      'test:pages',
      'test:risk',
      'risk',
      'test:rosters',
      'build',
      'test:docs',
      'docs',
      'e2e',
    ]);
    assert.ok(Array.from(results.values()).every((status) => status === 'passed'));
  });

  it('retains independent failures and still runs browser tests', () => {
    const failures = ['lint', 'risk', 'test:docs', 'e2e'];
    const results = checkAll((stage) => !failures.includes(stage));
    assert.deepEqual(
      Array.from(results.keys()).filter((stage) => results.get(stage) === 'failed'),
      failures,
    );
    assert.equal(results.get('docs'), 'passed');
  });

  it('avoids a stale editor on a failed build and still checks documentation', () => {
    const results = checkAll((stage) => {
      assert.notEqual(stage, 'e2e');
      return stage !== 'build';
    });
    assert.equal(results.get('build'), 'failed');
    assert.equal(results.get('test:docs'), 'passed');
    assert.equal(results.get('docs'), 'passed');
    assert.equal(results.get('e2e'), 'did not run (build failed)');
  });

  it('respects an explicit interruption', () => {
    const stop = new Error('Interrupted');
    assert.throws(
      () =>
        checkAll(() => {
          throw stop;
        }),
      stop,
    );
  });
});
