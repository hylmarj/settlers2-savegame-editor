import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const cli = fileURLToPath(import.meta.resolve('@bladesk/crap-check/dist/cli.js'));
const reportPath = 'coverage/crap.json';

/**
 * Include new files even in a ZIP extraction. The CLI asks Git for tracked
 * paths. Give the child processes their own empty index and point their work
 * tree at the current project so both relative and absolute LCOV paths work.
 *
 * @returns {string} Complete whole-project report as printed by the installed CLI.
 * @throws If Git is unavailable, the index cannot be created or the CLI fails.
 */
function runAnalyzer() {
  const temp = mkdtempSync(join(tmpdir(), 's2-risk-'));
  // An inherited pre-commit index or work tree must never receive our path list.
  const env = Object.fromEntries(
    Object.entries(process.env).filter(([key]) => !/^GIT_/i.test(key)),
  );
  const options = { env, encoding: 'utf8', windowsHide: true, maxBuffer: 64 * 1024 * 1024 };
  try {
    execFileSync('git', ['init', '--quiet', '--template=', temp], options);
    env.GIT_DIR = join(temp, '.git');
    env.GIT_WORK_TREE = process.cwd();
    execFileSync('git', ['add', '--intent-to-add', '--force', '--', 'src'], options);
    // Launch the npm binary with Node to avoid platform-specific shell wrappers.
    return execFileSync(
      process.execPath,
      [cli, '--all', '--no-run', '--json', '--limit', '99999'],
      options,
    );
  } finally {
    rmSync(temp, { recursive: true, force: true, maxRetries: 3 });
  }
}

/**
 * Read every measured function. Version 0.2.0 prints a Markdown table in
 * --all mode even with --json. Its footer lets us verify that no rows were
 * silently dropped by a changed format or the CLI row limit.
 *
 * @param {string} output - Captured stdout from the whole-project analysis.
 * @returns {Array<{file:string,line:number,name:string,complexity:number,coveragePercent:number,crap:number}>}
 *   One entry per function, including callbacks and overloaded names.
 * @throws If the report is empty, truncated or has an unknown format.
 */
function parseReport(output) {
  const footer = /^(\d+) of (\d+) functions, worst first\.$/m.exec(output);
  const pattern = /^\| (\d+\.\d+) \| (\d+) \| (\d+)% \| `(.+):(\d+)` (.*) \|$/gm;
  const rows = Array.from(output.matchAll(pattern), ([, score, cc, cov, file, line, name]) => ({
    file: file.replaceAll('\\|', '|'),
    line: Number(line),
    name: name.replaceAll('\\|', '|'),
    complexity: Number(cc),
    coveragePercent: Number(cov),
    crap: Number(score),
  }));
  if (
    !footer ||
    !rows.length ||
    rows.length !== Number(footer[1]) ||
    rows.length !== Number(footer[2])
  ) {
    throw new Error('Empty, truncated or unexpected crap-check report.');
  }
  return rows;
}

/**
 * Distinguish files with zero executed lines from files missing measurements.
 * Pure type declarations produce no functions and need no instrumented lines.
 *
 * @param {string} lcov - Jest LCOV report from the same checkout.
 * @returns {Set<string>} Absolute paths with at least one valid line counter.
 * @throws If the report is empty or ends with an incomplete record.
 */
function measuredFiles(lcov) {
  const records = lcov.split('end_of_record');
  if (records.pop().trim()) throw new Error('Incomplete LCOV report.');
  const measured = new Set();
  for (const record of records) {
    const source = /^SF:(.+)$/m.exec(record);
    if (source && /^DA:\d+,\d+/m.test(record)) measured.add(resolve(source[1]));
  }
  if (!measured.size) throw new Error('No line data in the LCOV report.');
  return measured;
}

/**
 * Apply the repository threshold to every result. Whole-project mode normally
 * exits successfully even when its highest score exceeds the threshold.
 *
 * @returns {number} Exit code 0 for a pass or 1 for a measured threshold failure.
 * @throws On missing inputs, incomplete coverage or analyzer failure.
 * @example Run npm run coverage first, then node scripts/risk.mjs.
 */
function checkRisk() {
  rmSync(reportPath, { force: true });
  const config = JSON.parse(readFileSync('crap.config.json', 'utf8'));
  const { threshold } = config;
  if (!Number.isFinite(threshold) || threshold < 0) throw new Error('Invalid CRAP threshold.');
  const measured = measuredFiles(readFileSync(config.packages[0].coverage, 'utf8'));
  const functions = parseReport(runAnalyzer());
  const missing = new Set(
    functions.map((row) => row.file).filter((file) => !measured.has(resolve(file))),
  );
  if (missing.size) throw new Error('Missing LCOV records for ' + [...missing].join(', '));
  const failed = functions.filter((row) => row.crap > threshold).length;
  const result = { threshold, checked: functions.length, failed, functions };
  writeFileSync(reportPath, JSON.stringify(result, null, 2) + '\n');
  console.log(
    `CRAP threshold ${threshold}. Checked ${functions.length} functions. Failed ${failed}. See ${reportPath}.`,
  );
  for (const row of functions.slice(0, Math.max(5, failed))) {
    console.log(
      `${row.crap.toFixed(1)} | CC ${row.complexity} | ${row.coveragePercent}% | ${row.file}:${row.line} ${row.name}`,
    );
  }
  return failed ? 1 : 0;
}

try {
  process.exitCode = checkRisk();
} catch (error) {
  console.error('Cannot measure CRAP. Run npm run coverage and check Git is on PATH.');
  console.error(error.message);
  process.exitCode = 2;
}
