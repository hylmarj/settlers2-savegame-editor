# Change risk checks

Run the check from the project root after `npm ci`. The check requires a Git executable on `PATH`. It also works in a folder extracted from a ZIP, with no Git history or remote.

```sh
npm run risk
```

Each run first executes Jest with coverage and maps the results back to TypeScript. Only a successful test run proceeds to scoring with the new `coverage/lcov.info`. If Jest fails, ignore any earlier score report still on disk. Playwright exercises the packaged editor separately and contributes no hits to this report.

## Reading the result

The check ranks functions in `src/**/*.ts` and `src/**/*.tsx` by Change Risk Anti-Patterns (CRAP) score, including callbacks. The console lists the five highest scores and any additional failures. Open `coverage/crap.json` for the threshold, counts and all measured functions in descending order. Each entry contains the file, starting line, function name, cyclomatic complexity, coverage percentage and score.

The exit codes below apply once Jest passes and the scoring step starts.

| Exit code | Meaning                                                                              |
| --------- | ------------------------------------------------------------------------------------ |
| 0         | All reported scores are at or below 30.                                              |
| 1         | At least one reported score exceeds 30. The full report is available.                |
| 2         | The check could not produce a verdict. Check the LCOV report, Git and tool versions. |

[crap-check](https://github.com/bladerik/crap-check) calculates the score using cyclomatic complexity `CC` and the fraction `c` of the function's instrumented lines that ran. The analyzer treats nested function bodies separately. Its formula is `CC² × (1 - c)³ + CC`. For example, a function with complexity 6 scores 42 with no coverage and 6 with full coverage. Scores are rounded to one decimal place by the analyzer. The displayed coverage percentage is also rounded, so it may be too coarse to reproduce a score exactly.

Start with the highest score. Look for an untested branch, an unclear responsibility or a missing failure case. Check that the tests assert the observable result. A low score cannot tell whether an assertion catches a broken save file. The same metric also appears in [crap4clj](https://github.com/unclebob/crap4clj). This project runs the TypeScript analyzer only.

## Implementation and maintenance

The installed CLI discovers source paths through Git. `scripts/risk.mjs` creates a temporary repository with a private index, points its work tree at this project and registers every path under `src` using Git's intent-to-add mode. The check includes newly created files and leaves your repository and staging area untouched. It removes the temporary directory when the command finishes.

The wrapper uses the npm binary through Node so Windows does not need a shell script. It runs the equivalent of `crap-check --all --no-run --json --limit 99999` and reads the threshold and LCOV location from `crap.config.json`. In version 0.2.0, whole-project mode emits a Markdown table even with `--json` and exits successfully when scores exceed the threshold. The wrapper validates both row counts against the footer, enforces the threshold and writes JSON. It rejects missing or empty data, incomplete LCOV records, missing line counters for any file with a measured function, and truncated or unrecognized analyzer output. Type-only modules need no line counters.

Run `npm run test:risk` when upgrading the analyzer or changing this check. These tests invoke the installed CLI in temporary directories, exercise the threshold boundary, and verify that failed measurements remove stale reports.
