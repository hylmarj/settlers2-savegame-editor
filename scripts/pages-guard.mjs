import { execFileSync } from 'node:child_process';
import { appendFileSync } from 'node:fs';

/**
 * Read one REST resource in the repository that owns the workflow. The runner
 * provides GH_TOKEN. Keep it out of command arguments and error annotations.
 *
 * @param {string} path - Repository-relative endpoint, including any query.
 * @returns {object} Parsed response from the authenticated GitHub CLI.
 * @throws {Error} If GitHub cannot return a readable response.
 */
function readGitHub(path) {
  try {
    const endpoint = 'repos/' + process.env.GITHUB_REPOSITORY + '/' + path;
    return JSON.parse(execFileSync('gh', ['api', endpoint], { encoding: 'utf8' }));
  } catch (cause) {
    throw new Error(
      'Cannot read ' +
        path +
        '. Check the tag and Actions read permission, then retry Publish Pages.',
      { cause },
    );
  }
}

/**
 * Resolve an exact tag ref. Lightweight tags point directly at a commit.
 * Annotated tags identify a separate Git object, possibly another annotation.
 *
 * @param {string} tag - Release name such as v2.0.1, without a ref prefix.
 * @param {typeof readGitHub} read - Repository API reader.
 * @returns {string} Full commit SHA suitable for both the check and checkout.
 * @throws {Error} For non-release input or a ref that cannot identify a commit.
 */
function resolveCommit(tag, read) {
  if (!/^v(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)$/.test(tag)) {
    throw new Error('Use a release tag in the form v1.2.3.');
  }
  const ref = read('git/ref/tags/' + tag);
  if (ref?.ref !== 'refs/tags/' + tag) throw new Error('Cannot confirm the tag ' + tag + '.');
  let target = ref.object;
  // Bound requests even if the API returns a cycle or a long tag chain.
  const seen = new Set();
  while (true) {
    if (typeof target?.sha !== 'string' || !/^[0-9a-f]{40}$/.test(target.sha)) break;
    if (target.type === 'commit') return target.sha;
    if (target.type !== 'tag' || seen.has(target.sha) || seen.size === 8) break;
    seen.add(target.sha);
    const annotation = read('git/tags/' + target.sha);
    if (annotation?.sha !== target.sha) break;
    target = annotation.object;
  }
  throw new Error('Cannot resolve ' + tag + ' to a commit. Check the release tag.');
}

/**
 * Check the identity of a run independently of the server-side filters.
 *
 * @param {object} run - A workflow run returned by GitHub.
 * @param {string} sha - The resolved commit of the selected release.
 * @returns {boolean} Whether this is a numbered main push check for that commit.
 */
function matchesCheck(run, sha) {
  return (
    run?.path === '.github/workflows/check.yml' &&
    run.event === 'push' &&
    run.head_branch === 'main' &&
    run.head_sha === sha &&
    Number.isSafeInteger(run.run_number) &&
    run.run_number > 0
  );
}

/**
 * Require the latest main push check for this commit, even for a rollback.
 * Filtering for successes at the API would hide a newer pending or failed run.
 *
 * @param {string} tag - Published version selected by the operator.
 * @param {typeof readGitHub} [read] - Repository API reader, replaceable in tests.
 * @returns {string} The only commit the packaging step may check out.
 * @throws {Error} Unless the response proves a completed, successful check.
 * @example const commit = verifyRelease('v2.0.1');
 */
export function verifyRelease(tag, read = readGitHub) {
  const sha = resolveCommit(tag, read);
  const query = 'event=push&branch=main&head_sha=' + sha + '&per_page=100';
  const result = read('actions/workflows/check.yml/runs?' + query);
  const runs = result?.workflow_runs;
  if (!Array.isArray(runs) || runs.length !== result.total_count) {
    throw new Error(
      'Incomplete Check editor history for ' + sha + '. Verify the run list in Actions.',
    );
  }
  if (!runs.length) {
    throw new Error(
      'No Check editor push run on main for ' + sha + '. Check the tag and run history.',
    );
  }

  const numbers = new Set();
  let latest;
  for (const run of runs) {
    if (!matchesCheck(run, sha) || numbers.has(run.run_number)) {
      throw new Error(
        'Unexpected Check editor history for ' + sha + '. Verify the run list in Actions.',
      );
    }
    numbers.add(run.run_number);
    if (!latest || run.run_number > latest.run_number) latest = run;
  }
  if (latest.status !== 'completed' || latest.conclusion !== 'success') {
    throw new Error(
      'Check editor #' +
        latest.run_number +
        ' for ' +
        sha +
        ' has not passed. Wait for or re-run that main push check, then start Publish Pages again.',
    );
  }
  return sha;
}

if (import.meta.main) {
  try {
    const commit = verifyRelease(process.env.TAG);
    appendFileSync(process.env.GITHUB_OUTPUT, 'commit=' + commit + '\n');
    console.log('Check editor passed on main for ' + commit + '.');
  } catch (error) {
    console.error('::error::' + error.message);
    process.exitCode = 1;
  }
}
