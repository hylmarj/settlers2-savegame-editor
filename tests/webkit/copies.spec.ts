import { registerCopyScenarios } from '../e2e/support/copyScenarios';
import { it } from '../e2e/support/scenarios';

it.use({ localFile: true });

// Playwright includes repeatEachIndex in its worker key. Named suites keep
// one worker and browser for all rounds while preserving per-test isolation.
for (let round = 1; round <= 10; round++) {
  it.describe(`Save selection round ${round}`, registerCopyScenarios);
}
