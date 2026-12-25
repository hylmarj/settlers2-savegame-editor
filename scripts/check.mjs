import { spawnSync } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const stages = [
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
];

/**
 * Run the same npm CLI that started this check. Passing the CLI path as a
 * separate argument also works with Windows installations under Program Files.
 * @param {string} stage - Script name from package.json.
 * @returns {boolean} Whether the command exited successfully.
 * @throws If npm cannot start or the user interrupts the check.
 */
function runStage(stage) {
  const { npm_execpath: npm } = process.env;
  if (!npm) throw new Error('Start the checks with npm run check.');
  const result = spawnSync(process.execPath, [npm, 'run', stage], { stdio: 'inherit' });
  if (result.error) throw result.error;
  // Windows can return STATUS_CONTROL_C_EXIT as a signed or unsigned number.
  if (
    result.signal === 'SIGINT' ||
    result.signal === 'SIGTERM' ||
    result.status >>> 0 === 0xc000013a
  ) {
    throw new Error('Checks interrupted.');
  }
  return result.status === 0;
}

/**
 * Collect every independent result, including failures before Playwright starts.
 * A failed build can leave an older offline editor in dist. Never test that file.
 * @param {(stage: string) => boolean} run - Executes one npm script synchronously.
 * @returns {Map<string, string>} Stage names and outcomes in execution order.
 */
export function checkAll(run) {
  const outcomes = new Map();
  for (const stage of stages) {
    if (stage === 'e2e' && outcomes.get('build') !== 'passed') {
      outcomes.set(stage, 'did not run (build failed)');
    } else {
      outcomes.set(stage, run(stage) ? 'passed' : 'failed');
    }
  }
  return outcomes;
}

// Early Node 24 releases did not expose import.meta.main.
if (import.meta.main ?? fileURLToPath(import.meta.url) === process.argv[1]) {
  mkdirSync('playwright-report', { recursive: true });
  const path = 'playwright-report/checks.txt';
  writeFileSync(path, 'Checks started but have not finished.\n');
  const results = checkAll(runStage);
  const summary = Array.from(results, ([stage, outcome]) => stage + ': ' + outcome).join('\n');
  writeFileSync(path, summary + '\n');
  console.log('\nCheck results (' + path + ')\n' + summary);
  if (Array.from(results.values()).some((outcome) => outcome !== 'passed')) process.exitCode = 1;
}
