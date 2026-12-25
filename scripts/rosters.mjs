import { runnerImport } from 'vite';

// Use the same TypeScript module resolver as the editor without running a server.
const { module } = await runnerImport('./tests/matrix/rosters.ts', { configFile: false });
for (const version of [9, 14, 15]) {
  const count = module.verifyVersion(version);
  console.log(`Snapshot ${version} passed ${count} garrison round trips.`);
}
console.log(`Gold Edition passed ${module.verifyGold()} garrison round trips.`);

const batches = await runnerImport('./tests/matrix/postBatches.ts', { configFile: false });
console.log(`Military batches passed ${batches.module.verifyBatches()} roster previews.`);
