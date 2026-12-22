import assert from 'node:assert/strict';
import { join } from 'node:path';
import { describe, it } from 'node:test';
import ts from 'typescript';
import { checkComments } from './doc-comments.mjs';

/**
 * Parse a small module in memory. Parent links match the compiler program
 * used by TypeDoc and allow a test to distinguish declarations from lambdas.
 * @param {string} source - Isolated TypeScript snippet with optional JSDoc.
 * @param {string} directory - Project folder whose policy applies to the file.
 * @returns {string[]} Full diagnostics including the source location.
 */
function inspect(source, directory = 'src') {
  const name = join(directory, 'stock.ts');
  return checkComments(ts.createSourceFile(name, source, ts.ScriptTarget.Latest, true));
}

/**
 * Attach one comment to a declaration, retaining intentional empty tags.
 * @param {string} code - TypeScript declaration that follows the block.
 * @param {string[]} lines - Summary and tags in source order.
 * @returns {string} Complete snippet ready for the compiler.
 */
function documented(code, ...lines) {
  return ['/**', ...lines.map((line) => ' * ' + line), ' */', code].join('\n');
}

describe('JSDoc contracts', () => {
  const summary = 'Select one inventory record.';
  const param = '@param id - Stable record ID.';
  const result = '@returns The requested record.';
  const select = 'function select(id: number) { return records[id] }';
  const validate = 'function validate() { if (missing) throw new RangeError() }';

  for (const [reason, source, diagnostic] of [
    ['a tag-only comment', documented(select, param, result), 'missing JSDoc summary'],
    [
      'a misleading file header',
      '/** Storage. */\n' + documented(select, param, result),
      'missing JSDoc summary',
    ],
    [
      'a renamed parameter',
      documented(select, summary, '@param key - Record.', result),
      'missing @param id',
    ],
    ['a missing parameter', documented(select, summary, result), 'missing @param id'],
    [
      'a repeated parameter',
      documented(select, summary, param, param, result),
      'duplicate @param id',
    ],
    [
      'an obsolete parameter',
      documented(select, summary, param, '@param key - Key.', result),
      'unknown @param key',
    ],
    [
      'a dash as the parameter description',
      documented(select, summary, '@param id -', result),
      'empty @param id',
    ],
    [
      'a type alone as a return description',
      documented(select, summary, param, '@returns {number}'),
      'missing @returns description',
    ],
    [
      'a nested throw in a branch',
      documented(validate, summary, result),
      'missing @throws description',
    ],
    [
      'an empty exception tag',
      documented(validate, summary, result, '@throws -'),
      'missing @throws description',
    ],
    ['an undocumented assigned helper', 'const read = () => 1;', 'read missing JSDoc summary'],
    [
      'a private getter without a return description',
      'class Book {\n' + documented('private get id() { return 1 }', summary) + '\n}',
      'id missing @returns description',
    ],
    [
      'a nested private method',
      'class Book {\n#read() { throw new Error() }\n}',
      'missing @throws description',
    ],
    [
      'a property tag in place of its object',
      documented('function read({ id }: Row) {}', summary, '@param props.id - Record.', result),
      'missing @param for destructured argument',
    ],
    [
      'an unnamed tag for a destructured argument',
      documented('function read({ id }: Row) {}', summary, '@param - Record.', result),
      'missing @param name',
    ],
  ]) {
    it('rejects ' + reason, () => {
      const issues = inspect(source);
      assert.equal(issues.length, 1);
      assert.ok(issues[0].includes(diagnostic), issues[0]);
    });
  }

  it('reports the exact line of a nested helper in a test module', () => {
    const source = documented('function run() {\nfunction inner() {}\n}', summary, result);
    assert.deepEqual(inspect(source, 'tests'), [
      join('tests', 'stock.ts') + ':6 inner missing JSDoc summary, missing @returns description',
    ]);
  });

  it('checks each named member in source interfaces only', () => {
    const source = 'interface Row {\nreadonly id: number;\nload(id: number): void;\n}';
    assert.deepEqual(inspect(source), [
      join('src', 'stock.ts') + ':2 id missing JSDoc summary',
      join('src', 'stock.ts') +
        ':3 load missing JSDoc summary, missing @param id, missing @returns description',
    ]);
    assert.deepEqual(inspect(source, 'tests'), []);
  });

  it('accepts a component with documented props, rest arguments and a property tag', () => {
    const source = documented(
      'function read({ id }: Row, ...keys: string[]) {}',
      summary,
      '@param keys - Additional filter keys.',
      '@param props - Selected row.',
      '@param props.id - Stable record ID.',
      result,
    );
    assert.deepEqual(inspect(source), []);
  });

  it('keeps a callback exception out of the parent contract', () => {
    const inline = 'function later() { return () => { throw new Error() } }';
    assert.deepEqual(inspect(documented(inline, summary, result)), []);
  });

  it('accepts a documented constructor that rejects an invalid ID', () => {
    const constructor = documented(
      'constructor(private id: number) { if (id < 0) throw new RangeError() }',
      summary,
      param,
      '@throws RangeError for a negative record ID.',
    );
    assert.deepEqual(inspect('class Book {\n' + constructor + '\n}'), []);
  });
});
