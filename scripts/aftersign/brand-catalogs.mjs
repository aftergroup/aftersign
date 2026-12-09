// Rewrites upstream brand names in translated strings (msgstr only) so source msgids stay identical
// to upstream and merges never conflict on them. Runs in the build after `lingui extract`.
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const root = join(import.meta.dirname, '../../packages/lib/translations');
const replacements = [
  [/Documenso, Inc\./g, 'Aftergroup'],
  [/https?:\/\/(app\.)?documenso\.com/g, 'https://sign.aftergroup.org'],
  [/(app\.)?documenso\.com/g, 'sign.aftergroup.org'],
  [/Documenso/g, 'AfterSign'],
  [/Документсо|Документо/g, 'AfterSign'],
];

let changed = 0;
for (const locale of readdirSync(root)) {
  const file = join(root, locale, 'web.po');
  let src;
  try {
    src = readFileSync(file, 'utf8');
  } catch {
    continue;
  }
  let inMsgstr = false;
  const out = src.split('\n').map((line) => {
    if (line.startsWith('msgstr')) {
      inMsgstr = true;
    } else if (!line.startsWith('"')) {
      inMsgstr = false;
    }
    if (!inMsgstr) {
      return line;
    }
    let next = line;
    for (const [re, to] of replacements) {
      next = next.replace(re, to);
    }
    if (next !== line) {
      changed++;
    }
    return next;
  });
  writeFileSync(file, out.join('\n'));
}
console.log(`[aftersign] brand-catalogs: ${changed} msgstr lines rebranded`);
