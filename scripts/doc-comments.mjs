import { relative, resolve, sep } from 'node:path';
import ts from 'typescript';

/**
 * Share the application boundary with TypeDoc. Tests and build configuration
 * contribute helpers to the comment check but have no published interfaces.
 * @param {ts.SourceFile} file - A source from the current TypeScript project.
 * @returns {boolean} True for files under the project's src directory.
 */
export function isApplicationModule(file) {
  return resolve(file.fileName).startsWith(resolve('src') + sep);
}

/**
 * TypeScript preserves a leading dash in parameter descriptions and can split
 * inline links into multiple nodes. Require some text beyond the punctuation.
 * @param {ts.JSDoc | ts.JSDocTag} part - A summary or individual tag.
 * @returns {boolean} Whether the rendered text contains a letter or digit.
 */
function hasText(part) {
  return /[\p{L}\p{N}]/u.test(ts.getTextOfJSDocComment(part.comment) ?? '');
}

/**
 * Attribute an explicit throw to the innermost function that owns it. A
 * callback may run much later and a nested method has its own contract.
 * @param {ts.Node} node - Body or statement being inspected for a throw.
 * @returns {boolean} True on the first throw outside child function scopes.
 */
function hasDirectThrow(node) {
  if (ts.isFunctionLike(node) || ts.isClassLike(node)) return false;
  return ts.isThrowStatement(node) || Boolean(ts.forEachChild(node, hasDirectThrow));
}

/**
 * Match names regardless of tag order. Each destructured argument takes one
 * otherwise unused name, such as props. Extra tags for properties (props.id)
 * cannot stand in for the description of their parent argument.
 * @param {ts.NodeArray<ts.ParameterDeclaration>} parameters - Declared inputs.
 * @param {readonly ts.JSDocParameterTag[]} tags - All parameter documentation.
 * @returns {string[]} Missing, empty, duplicate or unrecognized root tags.
 */
function checkParameters(parameters, tags) {
  const issues = [];
  const documented = new Set();
  for (const tag of tags) {
    if (!ts.isIdentifier(tag.name)) continue;
    const name = tag.name.text;
    if (!name) {
      issues.push('missing @param name');
      continue;
    }
    if (documented.has(name)) issues.push('duplicate @param ' + name);
    if (!hasText(tag)) issues.push('empty @param ' + name);
    documented.add(name);
  }
  let destructured = 0;
  for (const { name } of parameters) {
    if (!ts.isIdentifier(name)) destructured++;
    else if (!documented.delete(name.text)) issues.push('missing @param ' + name.text);
  }
  if (documented.size < destructured) issues.push('missing @param for destructured argument');
  for (const name of [...documented].slice(destructured)) issues.push('unknown @param ' + name);
  return issues;
}

/**
 * Include assigned helpers as well as declarations. Inline callbacks passed
 * to other functions and type annotations for deferred values have no API.
 * @param {ts.Node} node - Node from a project file with parent links.
 * @returns {node is ts.FunctionLikeDeclaration} Whether the node owns a callable contract to check.
 */
function isHelper(node) {
  if (ts.isArrowFunction(node) || ts.isFunctionExpression(node)) {
    return (
      Boolean(node.name) ||
      ts.isVariableDeclaration(node.parent) ||
      ts.isPropertyDeclaration(node.parent)
    );
  }
  return (
    ts.isFunctionDeclaration(node) ||
    ts.isMethodDeclaration(node) ||
    ts.isConstructorDeclaration(node) ||
    ts.isGetAccessor(node) ||
    ts.isSetAccessor(node)
  );
}

/**
 * Check the nearest JSDoc block so a file header cannot supply a missing
 * method introduction. Constructors and setters have no return contract.
 * @param {ts.Node} node - Callable or named interface member.
 * @returns {string[]} All problems for this declaration, in reading order.
 */
function checkDeclaration(node) {
  const doc = ts.getJSDocCommentsAndTags(node).find(ts.isJSDoc);
  const issues = [];
  if (!doc || !hasText(doc)) issues.push('missing JSDoc summary');
  if (!ts.isFunctionLike(node)) return issues;

  const tags = [...(doc?.tags ?? [])];
  issues.push(...checkParameters(node.parameters, tags.filter(ts.isJSDocParameterTag)));
  if (!ts.isConstructorDeclaration(node) && !ts.isSetAccessor(node)) {
    if (!tags.some((tag) => ts.isJSDocReturnTag(tag) && hasText(tag))) {
      issues.push('missing @returns description');
    }
  }
  if ('body' in node && node.body && hasDirectThrow(node.body)) {
    if (!tags.some((tag) => ts.isJSDocThrowsTag(tag) && hasText(tag))) {
      issues.push('missing @throws description');
    }
  }
  return issues;
}

/**
 * Audit named helpers, including private and nested implementations. Source
 * interfaces also describe each named property or method at its declaration.
 * @param {ts.SourceFile} file - A root module with compiler parent links.
 * @returns {string[]} One diagnostic per affected declaration with path and line.
 * @example
 * const issues = checkComments(program.getSourceFile('src/model/World.ts'));
 */
export function checkComments(file) {
  /** @type {string[]} */
  const issues = [];
  const application = isApplicationModule(file);

  /**
   * Retain nested declarations even if their enclosing function failed.
   * @param {ts.Node} node - Current syntax node.
   * @returns {void} Appends diagnostics for this node and its descendants.
   */
  function visit(node) {
    const member =
      application &&
      (ts.isPropertySignature(node) || ts.isMethodSignature(node)) &&
      ts.isInterfaceDeclaration(node.parent);
    if (member || isHelper(node)) {
      const problems = checkDeclaration(node);
      if (problems.length) {
        const { line } = file.getLineAndCharacterOfPosition(node.getStart(file));
        const owner = node.parent;
        const name =
          node.name ??
          (ts.isVariableDeclaration(owner) || ts.isPropertyDeclaration(owner)
            ? owner.name
            : undefined);
        const label = ts.isConstructorDeclaration(node)
          ? 'constructor'
          : (name?.getText(file) ?? 'function');
        issues.push(`${relative('.', file.fileName)}:${line + 1} ${label} ${problems.join(', ')}`);
      }
    }
    ts.forEachChild(node, visit);
  }
  visit(file);
  return issues;
}
