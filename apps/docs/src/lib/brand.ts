/**
 * The guides come from the open-source project Aftersign is built on. They are turned into
 * Aftersign guides while the site is built, like the translations in `apps/remix/.bin/aftersign-brand-catalogs.mjs`,
 * so that updates from the project keep merging without conflicts.
 */
import { APP_URL, SOURCE_URL } from './site';

/**
 * Sections that speak for the upstream company: its plans, licences, certificates, legal position and
 * hosting. Under another name they would be untrue, so they are left out. So are its embed packages and the
 * embedded editor, which needs its enterprise licence.
 */
const HIDDEN_PAGES = [
  'index',
  'policies',
  'compliance',
  'self-hosting',
  'developers/contributing',
  'developers/demo-environment',
  'developers/local-development',
  'developers/embedding/sdks',
  'developers/embedding/editor',
  'developers/api/migrate-to-envelopes',
  'users/getting-started/create-account',
  'users/organisations/billing',
];

export const PAGE_FILES = ['**/*.mdx', ...HIDDEN_PAGES.flatMap((page) => [`!${page}.mdx`, `!${page}/**`])];
export const META_FILES = ['**/meta.json', ...HIDDEN_PAGES.map((page) => `!${page}/**`)];

/** The other pictures are screenshots with the upstream name and logo in them. */
const KEPT_IMAGES = ['/organisations/organisations-basic-diagram.webp'];

/** Packages and repositories of the upstream project. Renamed they would not exist, so a guide can't use them. */
const UPSTREAM_CODE = /@documenso\/|github\.com\/documenso\/(?!documenso\b)|import \{ Documenso \}|new Documenso\(/;

const REPLACEMENTS: [RegExp, string][] = [
  // Upstream calls it V2, for us it is the only version there is.
  [/https:\/\/openapi\.documenso\.com\/?/g, `${APP_URL}/api/v1/openapi.json`],
  // `/api/v2` alone is how our own page about versions names the old address.
  [/\/api\/v2\b(?!-)(?<!(?:^|`)\/api\/v2(?=$|`))/g, '/api/v1'],
  [/\bThe V2 API\b/g, 'The API'],
  [/\bthrough API v2\b/g, 'through the API'],
  [
    / Accepted by the v2 create schema but rejected by the v1 API and unsupported/g,
    ' Accepted by the API but unsupported',
  ],
  [/\bnumeric v1 /g, 'numeric '],
  [/\b(canonical) v2 identifier/gi, '$1 identifier'],
  [/https:\/\/docs\.documenso\.com/g, ''],
  [/https:\/\/github\.com\/documenso\/documenso/g, SOURCE_URL],
  [/[\w.]+@documenso\.com/g, 'support@aftergroup.org'],
  [/(?:(?:stg-)?app\.)?documenso\.com/g, 'sign.aftergroup.org'],
  [/Documenso Cloud/g, 'Aftersign'],
  [/\b(a) (?=Documenso)/gi, '$1n '],
  [/DOCUMENSO/g, 'AFTERSIGN'],
  [/Documenso/g, 'Aftersign'],
  [/documenso/g, 'aftersign'],
];

export const brandText = (text: string) => {
  const upstreamCode = text.match(UPSTREAM_CODE);

  if (upstreamCode) {
    throw new Error(`A guide uses upstream code that has no Aftersign version: "${upstreamCode[0]}"`);
  }

  return REPLACEMENTS.reduce((result, [pattern, replacement]) => result.replace(pattern, replacement), text);
};

const isHiddenPage = (url: string) => {
  return HIDDEN_PAGES.some((page) => url === `/docs/${page}` || url.startsWith(`/docs/${page}/`));
};

/** Links to pages that are left out, and the short links of the company. */
const isDeadLink = (url: string) => isHiddenPage(url) || url.includes('documen.so');

type Node = {
  type: string;
  name?: string | null;
  url?: string;
  children?: Node[];
  attributes?: {
    name?: string;
    value?: unknown;
  }[];
};

const getUrl = (node: Node) => {
  const value = node.url ?? node.attributes?.find(({ name }) => name === 'href' || name === 'src')?.value;

  return typeof value === 'string' ? value : '';
};

const isImage = (node: Node) => node.type === 'image' || node.name === 'img';

/** A list entry or a card that is only there to point somewhere. */
const isPointer = (node: Node): boolean => {
  if (node.type === 'listItem' || node.type === 'paragraph' || node.name === 'li') {
    const [first] = node.children ?? [];

    return first !== undefined && isPointer(first);
  }

  return getUrl(node) !== '' && isDeadLink(getUrl(node));
};

const shouldRemove = (node: Node) => {
  if (isImage(node)) {
    return !KEPT_IMAGES.includes(getUrl(node));
  }

  if (node.type === 'listItem' || node.name === 'li') {
    return isPointer(node);
  }

  return node.type.startsWith('mdxJsx') && isDeadLink(getUrl(node));
};

const TEXT_KEYS = ['value', 'raw', 'url', 'alt', 'title', 'cooked'];

/** Replaces the name in every text of a node, also in the expressions of components. */
const brandNode = (value: unknown) => {
  if (Array.isArray(value)) {
    value.forEach(brandNode);
    return;
  }

  if (typeof value !== 'object' || value === null) {
    return;
  }

  for (const [key, child] of Object.entries(value)) {
    if (typeof child === 'string' && TEXT_KEYS.includes(key)) {
      Object.assign(value, { [key]: brandText(child) });
    } else if (key !== 'position') {
      brandNode(child);
    }
  }
};

const changeChildren = (node: Node): Node => {
  if (!node.children) {
    return node;
  }

  const children = node.children
    .filter((child) => !shouldRemove(child))
    // Inside a sentence the words stay and only the link goes.
    .flatMap((child) => (child.type === 'link' && isDeadLink(getUrl(child)) ? (child.children ?? []) : [child]))
    .map(changeChildren);

  return Object.assign(node, { children });
};

export const remarkBrand = () => (tree: Node) => {
  changeChildren(tree);

  tree.children?.filter(({ type }) => type !== 'mdxjsEsm').forEach(brandNode);
  const leftover = JSON.stringify(tree).match(/.{0,40}documen(?:so|\.so).{0,40}/i);

  if (leftover) {
    throw new Error(`A guide still shows the upstream name: "${leftover[0]}"`);
  }
};
