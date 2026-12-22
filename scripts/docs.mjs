import { relative, resolve, sep } from 'node:path';
import ts from 'typescript';
import { Application } from 'typedoc';
import { checkComments, isApplicationModule } from './doc-comments.mjs';

// Use the compiler's exact project files. Both the JSDoc checks and TypeDoc
// see the same sources, without a second directory walk or shell glob rules.
const app = await Application.bootstrap({ options: resolve('typedoc.json') });
const program = ts.createProgram(
  app.options.getFileNames(),
  app.options.getCompilerOptions(app.logger),
);
const diagnostics = ts.getPreEmitDiagnostics(program);
if (diagnostics.length) {
  process.stderr.write(
    ts.formatDiagnostics(diagnostics, {
      getCanonicalFileName: (path) => path,
      getCurrentDirectory: ts.sys.getCurrentDirectory,
      getNewLine: () => ts.sys.newLine,
    }),
  );
  throw new Error('Resolve TypeScript diagnostics before generating documentation');
}
const sources = program.getRootFileNames().map((file) => {
  const source = program.getSourceFile(file);
  if (!source) throw new Error('Missing TypeScript source ' + file);
  return source;
});
const issues = sources.flatMap(checkComments);
if (issues.length) throw new Error(issues.join('\n'));
const entries = sources.filter(isApplicationModule).map((sourceFile) => ({
  displayName: relative('src', sourceFile.fileName)
    .split(sep)
    .join('/')
    .replace(/\.tsx?$/, ''),
  sourceFile,
  program,
}));
if (!entries.length) throw new Error('No application modules found');
const project = app.converter.convert(entries);
app.validate(project);
if (app.logger.hasErrors() || app.logger.hasWarnings())
  throw new Error('Review TypeDoc diagnostics');
await app.generateDocs(project, app.options.getValue('out'));
if (app.logger.hasErrors()) throw new Error('Failed to write documentation');
const count = entries.length;
process.stdout.write(
  `Generated API reference from ${count} source module${count === 1 ? '' : 's'}.\n`,
);
