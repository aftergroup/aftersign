import { globSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import ts from 'typescript';
import { describe, expect, it } from 'vitest';

/**
 * The upstream name must not be shown anywhere. Texts in the translation macros may have it, because the build
 * replaces it there (`apps/remix/.bin/aftersign-brand-catalogs.mjs`), and so may API descriptions
 * (`aftersign-openapi.ts`). Any other text goes to people as it is.
 */
const ROOT = join(import.meta.dirname, '../../..');
const NAME = /documen(so|\.so)/i;

const SOURCES = [
  'apps/remix/app/**/*.{ts,tsx}',
  'apps/remix/server/**/*.ts',
  'packages/{api,auth,ee,email,lib,signing,trpc,ui}/**/*.{ts,tsx}',
];

// Telemetry only writes to the server log, and is switched off for us.
const NOT_SHOWN_FILES =
  /node_modules|telemetry-client\.ts|\/(build|dist)\/|\.(test|spec|d)\.tsx?$|packages\/email\/preview\//;

/** Package names, Tailwind color names and environment variables. */
const NOT_SHOWN_TEXTS = /@documenso\/[\w./-]*|[\w:[\]-]+-documenso(-\d+)?(\/\d+)?|\b[A-Z_]*DOCUMENSO_[A-Z_]+/g;

/** Names that things depend on, and that nobody reads in the app. */
const ALLOWED: Record<string, string[]> = {
  // Receivers of webhooks may still check the former header.
  'packages/lib/server-only/webhooks/execute-webhook-call.ts': ['X-Documenso-Secret'],
  // Nobody may take the name as a team address.
  'packages/lib/constants/teams.ts': ['documenso'],
  // The addresses that the system accounts had, to find and rename them.
  'packages/lib/server-only/user/service-accounts/deleted-account.ts': ['deleted-account@documenso.com'],
  'packages/lib/server-only/user/service-accounts/legacy-service-account.ts': ['serviceaccount@documenso.com'],
  // Queue, storage and licence keys of a running instance.
  'packages/lib/jobs/client/bullmq.ts': ['documenso-jobs', 'documenso'],
  'packages/lib/jobs/client/inngest.ts': ['documenso-app'],
  'packages/lib/types/license.ts': ['.documenso-license.json'],
  'packages/lib/server-only/license/license-client.ts': ['https://license.documenso.com'],
};

const isMacroText = (node: ts.Node): boolean => {
  for (let current = node; current.parent; current = current.parent) {
    // An attribute inside <Trans>, such as a link, is not translated.
    if (ts.isJsxAttribute(current)) {
      return false;
    }

    if (ts.isTaggedTemplateExpression(current) && /^(msg|t|_)$/.test(current.tag.getText())) {
      return true;
    }

    if (ts.isCallExpression(current) && /^(plural|select|msg)$/.test(current.expression.getText())) {
      return true;
    }

    if (ts.isJsxElement(current) && current.openingElement.tagName.getText() === 'Trans') {
      return true;
    }
  }

  return false;
};

const isApiDescription = (file: string, node: ts.Node) => {
  let current: ts.Node = node;

  while (ts.isBinaryExpression(current.parent) || ts.isTemplateExpression(current.parent)) {
    current = current.parent;
  }

  const { parent } = current;

  if (/^packages\/(api|trpc)\//.test(file) && ts.isPropertyAssignment(parent)) {
    return parent.name.getText() === 'description';
  }

  return ts.isCallExpression(parent) && /\.describe$/.test(parent.expression.getText());
};

const findNames = (file: string, source: string) => {
  const found: string[] = [];
  const tree = ts.createSourceFile(file, source, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);

  const visit = (node: ts.Node) => {
    if (ts.isImportDeclaration(node) || ts.isExportDeclaration(node) || ts.isModuleDeclaration(node)) {
      return;
    }

    if (ts.isStringLiteralLike(node) || ts.isTemplateLiteralToken(node) || ts.isJsxText(node)) {
      const text = node.text.replace(NOT_SHOWN_TEXTS, '');
      const isAllowed = ALLOWED[file]?.includes(node.text);

      if (NAME.test(text) && !isAllowed && !isMacroText(node) && !isApiDescription(file, node)) {
        const { line } = tree.getLineAndCharacterOfPosition(node.getStart());

        found.push(`${file}:${line + 1} ${node.text.trim().slice(0, 80)}`);
      }
    }

    ts.forEachChild(node, visit);
  };

  visit(tree);

  return found;
};

describe('the upstream name', () => {
  it('is in no text that the build leaves as it is', () => {
    const files = globSync(SOURCES, { cwd: ROOT }).filter((file) => !NOT_SHOWN_FILES.test(file));

    expect(files.length).toBeGreaterThan(1000);

    const found = files.flatMap((file) => {
      const source = readFileSync(join(ROOT, file), 'utf8');

      return NAME.test(source) ? findNames(file, source) : [];
    });

    expect(found).toEqual([]);
  });

  it('is found in plain texts and links, but not in translated texts', () => {
    const find = (source: string) => findNames('example.tsx', source);

    expect(find('const name = "Documenso";')).toHaveLength(1);
    expect(find('const a = <p>Documenso</p>;')).toHaveLength(1);
    expect(find('const a = <Trans>Write to <a href="mailto:hi@documenso.com">us</a></Trans>;')).toHaveLength(1);
    expect(find('const a = <Trans>Welcome to Documenso</Trans>;')).toEqual([]);
    expect(find('const a = msg`Welcome to Documenso`;')).toEqual([]);
    expect(find('import { a } from "@documenso/lib"; const b = "bg-documenso-200";')).toEqual([]);
  });
});
