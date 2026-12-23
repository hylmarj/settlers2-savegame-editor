import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';

/**
 * Record the final bytes after the offline policy and license notices are in place.
 * Hash the bytes directly so decoding cannot hide a change to the original file.
 *
 * @param {Buffer} html - Complete, nonempty standalone HTML.
 * @param {string} version - Package version of the source checkout, without a leading v.
 * @returns {{version: string, sha256: string}} A receipt for this specific build.
 * @throws {Error} If the build produced an empty file.
 */
export function describeAsset(html, version) {
  if (!html.length) throw new Error('Empty standalone HTML. Run npm run build again.');
  return { version, sha256: createHash('sha256').update(html).digest('hex') };
}

/**
 * Check the standalone file before a generator can wrap it in release metadata.
 * A local build receipt detects stale files. In Actions the expected digest must
 * come from a fresh build of the checked commit, never from a release attachment.
 *
 * @param {Buffer} html - Exact bytes to verify.
 * @param {string} version - Version required by the source checkout.
 * @param {{version: string, sha256: string}} receipt - Expected build identity.
 * @returns {void} Returns only for a matching version and digest.
 * @throws {Error} If either the build identity or the HTML differs.
 */
export function verifyAsset(html, version, receipt) {
  if (receipt?.version !== version) {
    throw new Error('Standalone build version does not match package.json. Run npm run build.');
  }
  const actual = describeAsset(html, version);
  if (receipt.sha256 !== actual.sha256) {
    throw new Error(
      'Standalone HTML SHA-256 mismatch for v' +
        version +
        '. Expected ' +
        receipt.sha256 +
        ', received ' +
        actual.sha256 +
        '. Rebuild from the tagged commit and check the release attachment.',
    );
  }
}

// The policy lives on main. Read the selected version from the working directory
// so a rollback can verify releases that predate local build receipts.
if (import.meta.main) {
  const { version } = JSON.parse(await readFile('package.json', 'utf8'));
  if (process.env.RELEASE_TAG !== 'v' + version) {
    throw new Error('Release tag does not match package.json');
  }
  const built = await readFile('dist/Settlers-II-Gold-editor.html');
  const expected = describeAsset(built, version);
  verifyAsset(await readFile('../editor.html'), version, expected);
  console.log(
    'Release HTML matches the verified v' + version + ' build. SHA-256 ' + expected.sha256,
  );
}
