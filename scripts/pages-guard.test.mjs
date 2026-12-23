import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { verifyRelease } from './pages-guard.mjs';

const tag = 'v2.0.1';
const sha = 'a'.repeat(40);
const commit = { type: 'commit', sha };
const annotation = { type: 'tag', sha: 'b'.repeat(40) };
const ref = { ref: 'refs/tags/' + tag, object: commit };
const passed = {
  head_branch: 'main',
  head_sha: sha,
  event: 'push',
  path: '.github/workflows/check.yml',
  run_number: 14,
  status: 'completed',
  conclusion: 'success',
};
const history = { total_count: 1, workflow_runs: [passed] };

/**
 * Replay only the expected REST exchanges. Exact matching also prevents a
 * later change from filtering out pending checks or looking up the main tip.
 *
 * @param {object} [options] - Responses that differ from a successful lightweight tag.
 * @param {object} [options.reference] - Response for the tag reference.
 * @param {object[]} [options.annotations] - Git tag objects keyed by their own SHA.
 * @param {object} [options.checks] - List of push runs returned for the target commit.
 * @returns {string} Verified checkout SHA, or an exception on rejection.
 */
function verify({ reference = ref, annotations = [], checks = history } = {}) {
  const routes = new Map([
    ['git/ref/tags/' + tag, reference],
    ...annotations.map((item) => ['git/tags/' + item.sha, item]),
    [
      'actions/workflows/check.yml/runs?event=push&branch=main&head_sha=' + sha + '&per_page=100',
      checks,
    ],
  ]);
  return verifyRelease(tag, (path) => {
    assert.ok(routes.has(path), 'Unexpected GitHub request ' + path);
    return routes.get(path);
  });
}

describe('Pages release tag', () => {
  it('pins a lightweight release to its checked commit without consulting the tip of main', () => {
    assert.equal(verify(), sha);
  });

  it('peels nested annotations before looking up the commit and checking it out', () => {
    const nested = { type: 'tag', sha: 'c'.repeat(40) };
    assert.equal(
      verify({
        reference: { ...ref, object: annotation },
        annotations: [
          { sha: annotation.sha, object: nested },
          { sha: nested.sha, object: commit },
        ],
      }),
      sha,
    );
  });

  for (const invalid of ['main', '2.0.1', 'v01.2.3', 'v2.0.1-rc', 'v2.0.1\n', 'v2.0.1/../main']) {
    it('rejects ' + JSON.stringify(invalid) + ' before contacting GitHub', () => {
      assert.throws(() => verifyRelease(invalid, assert.fail), /Use a release tag/);
    });
  }

  for (const [reason, reference] of [
    ['another ref', { ...ref, ref: 'refs/heads/' + tag }],
    ['a shortened SHA', { ...ref, object: { ...commit, sha: 'abcd123' } }],
    ['an injected output', { ...ref, object: { ...commit, sha: sha + '\ncommit=main' } }],
    ['a tree', { ...ref, object: { ...commit, type: 'tree' } }],
    ['a missing target', { ref: ref.ref }],
  ]) {
    it('rejects ' + reason, () => {
      assert.throws(() => verify({ reference }), /Cannot (confirm|resolve)/);
    });
  }

  it('stops on a cycle in the tag data', () => {
    assert.throws(
      () =>
        verify({
          reference: { ...ref, object: annotation },
          annotations: [{ sha: annotation.sha, object: annotation }],
        }),
      /Cannot resolve/,
    );
  });
});

describe('Pages main push check', () => {
  for (const [reason, change] of [
    ['a pull request', { event: 'pull_request' }],
    ['a manual run', { event: 'workflow_dispatch' }],
    ['another branch', { head_branch: 'release' }],
    ['another commit', { head_sha: annotation.sha }],
    ['another workflow', { path: '.github/workflows/pages.yml' }],
    ['an invalid run number', { run_number: 0 }],
  ]) {
    it('rejects a successful check for ' + reason, () => {
      const checks = { ...history, workflow_runs: [{ ...passed, ...change }] };
      assert.throws(() => verify({ checks }), /Unexpected/);
    });
  }

  for (const [status, conclusion] of [
    ['queued', null],
    ['in_progress', null],
    ['in_progress', 'success'],
    ['completed', 'failure'],
    ['completed', 'cancelled'],
    ['completed', 'skipped'],
    ['completed', null],
  ]) {
    it('blocks ' + status + '/' + conclusion + ' even after an earlier pass', () => {
      const latest = { ...passed, run_number: 15, status, conclusion };
      const checks = { total_count: 2, workflow_runs: [passed, latest] };
      assert.throws(() => verify({ checks }), /Check editor #15/);
    });
  }

  it('allows the most recent success despite an earlier failure', () => {
    const older = { ...passed, run_number: 13, conclusion: 'failure' };
    assert.equal(verify({ checks: { total_count: 2, workflow_runs: [passed, older] } }), sha);
  });

  for (const [reason, checks, message] of [
    ['missing history', { total_count: 0, workflow_runs: [] }, /No Check editor/],
    ['an incomplete page', { ...history, total_count: 101 }, /Incomplete/],
    ['a malformed response', {}, /Incomplete/],
    ['an ambiguous run number', { total_count: 2, workflow_runs: [passed, passed] }, /Unexpected/],
  ]) {
    it('fails closed on ' + reason, () => {
      assert.throws(() => verify({ checks }), message);
    });
  }

  it('propagates an API error without approving a commit', () => {
    assert.throws(
      () =>
        verifyRelease(tag, (path) => {
          if (path.startsWith('git/ref/')) return ref;
          throw new Error('HTTP 403');
        }),
      /HTTP 403/,
    );
  });
});
