import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, it } from 'node:test';
import { fileURLToPath } from 'node:url';
import metadata from '../package.json' with { type: 'json' };
import { describeAsset, verifyAsset } from './release-asset.mjs';

const built = Buffer.from('<script>openEditor("2.0.2")</script>');
const stale = Buffer.from('<script>openEditor("2.0.1")</script>');
const changed = Buffer.from('<script>openEditor("2.0.2")</script> ');

/**
 * Run the real policy or generator without touching the developer's dist folder.
 * The release download is a sibling of the checkout, as in the Pages workflow.
 *
 * @param {import('node:test').TestContext} t - Test that owns the temporary files.
 * @param {string} version - Version in the selected checkout.
 * @param {Buffer} html - Standalone HTML in that checkout.
 * @returns {{source: string, run: Function}} Checkout directory and a script runner.
 */
function checkout(t, version, html) {
  const root = mkdtempSync(join(tmpdir(), 'editor-pages-'));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const source = join(root, 'source');
  mkdirSync(join(source, 'dist'), { recursive: true });
  writeFileSync(join(source, 'package.json'), JSON.stringify({ version }));
  writeFileSync(join(source, 'dist', 'Settlers-II-Gold-editor.html'), html);

  /**
   * Run a policy script from this checkout with an explicit release identity.
   * @param {string} script - File in the policy scripts directory.
   * @param {string} [tag] - Release tag, defaulting to the checkout version.
   * @returns {import('node:child_process').SpawnSyncReturns<string>} Exit status and diagnostics.
   */
  function run(script, tag = 'v' + version) {
    return spawnSync(process.execPath, [fileURLToPath(new URL(script, import.meta.url))], {
      cwd: source,
      env: { ...process.env, RELEASE_TAG: tag, GOOGLE_SITE_VERIFICATION: '' },
      encoding: 'utf8',
    });
  }
  return { source, run };
}

describe('Standalone build receipt', () => {
  it('records the package version and the SHA-256 of the original bytes', () => {
    const bytes = Buffer.from('abc');
    const receipt = {
      version: '2.0.2',
      sha256: 'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad',
    };
    assert.deepEqual(describeAsset(bytes, '2.0.2'), receipt);
    verifyAsset(bytes, '2.0.2', receipt);
  });

  it('rejects empty HTML instead of giving it a valid receipt', () => {
    assert.throws(() => describeAsset(Buffer.alloc(0), metadata.version), /Empty standalone/);
  });

  it('distinguishes different invalid byte sequences even if UTF-8 decoding would hide them', () => {
    const receipt = describeAsset(Buffer.from([0xff]), metadata.version);
    assert.throws(() => verifyAsset(Buffer.from([0xfe]), metadata.version, receipt), /SHA-256/);
  });

  for (const [reason, html, receipt, error] of [
    ['a previous build', stale, describeAsset(built, metadata.version), /SHA-256 mismatch/],
    ['altered HTML', changed, describeAsset(built, metadata.version), /SHA-256 mismatch/],
    [
      'a stale receipt and its matching HTML',
      stale,
      describeAsset(stale, '1.2.0'),
      /version does not match/,
    ],
    ['a missing receipt', built, undefined, /standalone\.json/],
    ['a missing digest', built, { version: metadata.version }, /SHA-256 mismatch/],
  ]) {
    it('stops the local site generator before writing pages for ' + reason, (t) => {
      const { source, run } = checkout(t, metadata.version, html);
      if (receipt) writeFileSync(join(source, 'dist', 'standalone.json'), JSON.stringify(receipt));
      const result = run('site.mjs');
      assert.equal(result.status, 1, result.stderr);
      assert.match(result.stderr, error);
      assert.equal(existsSync(join(source, 'dist', 'site')), false);
    });
  }
});

describe('Pages release HTML', () => {
  for (const version of new Set(['2.0.0', '2.0.1', '2.0.2', '2.0.3', metadata.version])) {
    it(
      'accepts a matching v' + version + ' release using only the fresh build as evidence',
      (t) => {
        const html = Buffer.from('<html>' + version + '</html>');
        const { source, run } = checkout(t, version, html);
        writeFileSync(join(source, '..', 'editor.html'), html);
        const result = run('release-asset.mjs');
        assert.equal(result.status, 0, result.stderr);
        assert.match(result.stdout, /SHA-256 [a-f0-9]{64}/);
      },
    );
  }

  for (const [reason, tag, asset, error] of [
    ['a previous release', 'v2.0.2', stale, /SHA-256 mismatch/],
    ['a single added byte', 'v2.0.2', changed, /SHA-256 mismatch/],
    ['a different tag', 'v2.0.1', built, /Release tag does not match/],
    ['an empty download', 'v2.0.2', Buffer.alloc(0), /Empty standalone/],
  ]) {
    it('blocks deployment for ' + reason, (t) => {
      const { source, run } = checkout(t, '2.0.2', built);
      writeFileSync(join(source, '..', 'editor.html'), asset);
      const result = run('release-asset.mjs', tag);
      assert.equal(result.status, 1, result.stderr);
      assert.match(result.stderr, error);
    });
  }
});
