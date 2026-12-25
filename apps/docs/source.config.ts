import { remarkMdxMermaid } from 'fumadocs-core/mdx-plugins';
import { defineConfig, defineDocs, frontmatterSchema, metaSchema } from 'fumadocs-mdx/config';

import { brandText, META_FILES, PAGE_FILES, remarkBrand } from './src/lib/brand';

// You can customise Zod schemas for frontmatter and `meta.json` here
// see https://fumadocs.dev/docs/mdx/collections
export const docs = defineDocs({
  dir: 'content/docs',
  docs: {
    files: PAGE_FILES,
    schema: frontmatterSchema.transform((page) => ({
      ...page,
      title: brandText(page.title),
      description: page.description && brandText(page.description),
    })),
    postprocess: {
      includeProcessedMarkdown: true,
    },
  },
  meta: {
    files: META_FILES,
    schema: metaSchema,
  },
});

export default defineConfig({
  mdxOptions: {
    // First, so that headings, search and the Markdown version are made from the changed text.
    remarkPlugins: (plugins) => [remarkBrand, ...plugins, remarkMdxMermaid],
  },
});
