// Rewrites upstream brand names in translated strings (msgstr only) so source msgids stay identical
// to upstream and merges never conflict on them. Runs in the build after `lingui extract`.
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const root = join(import.meta.dirname, '../../../packages/lib/translations');
const replacements = [
  [/Documenso, Inc\./g, 'Aftergroup'],
  [/[\w.-]+@documenso\.com/g, 'support@aftergroup.org'],
  [/https?:\/\/(app\.|stg-app\.)?documenso\.com/g, 'https://sign.aftergroup.org'],
  [/(stg-app\.|app\.)?documenso\.com/g, 'sign.aftergroup.org'],
  [/Documenso/g, 'Aftersign'],
  [/Документсо|Документо/g, 'Aftersign'],
];

// Upstream wording that claims equivalence with a handwritten signature or cites US law. Aftersign offers
// simple electronic signatures under eIDAS, so every locale gets this English text unless it has its
// own reviewed Aftersign translation (those locales are listed in keepTranslated).
const overrides = {
  'An electronic signature provided by you on our platform, achieved through clicking through to a document and entering your name, or any other electronic signing method we provide, is legally binding. It carries the same weight and enforceability as a manual signature written with ink on paper.':
    'An electronic signature you provide on our platform, by opening a document and entering your name or by any other signing method we offer, is a simple electronic signature under Regulation (EU) No 910/2014 (eIDAS). Under Article 25 of that Regulation, an electronic signature cannot be denied legal effect solely because it is in electronic form. An audit log of every signing step is attached to the signed document.',
  'By proceeding with your electronic signature, you acknowledge and consent that it will be used to sign the given document and holds the same legal validity as a handwritten signature. By completing the electronic signing process, you affirm your understanding and acceptance of these conditions.':
    'By continuing, you agree to sign this document with an electronic signature. We record your name, email address, IP address and the time of each step in an audit log that is attached to the signed PDF. By completing the signing process, you confirm that you understand and accept these conditions.',
  'By using the electronic signature feature, you are consenting to conduct transactions and receive disclosures electronically. You acknowledge that your electronic signature on documents is binding and that you accept the terms outlined in the documents you are signing.':
    'By using the electronic signature feature, you agree to carry out transactions and receive information electronically. You confirm that your electronic signature expresses your intent to sign and that you accept the terms of the documents you sign.',
  'When you use our platform to affix your electronic signature to documents, you are consenting to do so under the Electronic Signatures in Global and National Commerce Act (E-Sign Act) and other applicable laws. This action indicates your agreement to use electronic means to sign documents and receive notifications.':
    'When you use our platform to sign documents electronically, you do so under Regulation (EU) No 910/2014 (eIDAS), the Bulgarian Electronic Document and Electronic Trust Services Act and other applicable law. This indicates your agreement to use electronic means to sign documents and receive notifications.',
};
const keepTranslated = new Set(['bg', 'el', 'ro', 'sr-Latn', 'ar', 'es', 'zh']);
const poString = (s) => JSON.stringify(s);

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
  let lastMsgid = null;
  let skipContinuation = false;
  const out = src.split('\n').map((line) => {
    if (line.startsWith('msgid ')) {
      try {
        lastMsgid = JSON.parse(line.slice(6));
      } catch {
        lastMsgid = null;
      }
    } else if (line.startsWith('msgstr ') && lastMsgid in overrides && !keepTranslated.has(locale)) {
      changed++;
      skipContinuation = true;
      return `msgstr ${poString(overrides[lastMsgid])}`;
    }
    if (skipContinuation) {
      if (line.startsWith('"')) {
        return null;
      }
      skipContinuation = false;
    }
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
  writeFileSync(file, out.filter((l) => l !== null).join('\n'));
}
console.log(`[aftersign] brand-catalogs: ${changed} msgstr lines rebranded`);
