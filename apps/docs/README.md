# @documenso/docs

The Aftersign documentation site, built with [Next.js](https://nextjs.org/) and [Fumadocs](https://fumadocs.dev/). It is not hosted yet.

The pages come from the upstream project and keep its name in the source, so that updates merge cleanly. `src/lib/brand.ts` replaces the name while the site is built, drops the upstream screenshots and leaves out the pages that only apply to that company.

Content lives under `content/docs/` as MDX. See [WRITING_STYLE.md](../../WRITING_STYLE.md) for the documentation writing conventions.

```bash
# From the monorepo root
npm run dev --filter=@documenso/docs
```

## Structure

- `content/docs/`: Documentation pages (MDX).
- `lib/source.ts`: Content source adapter.
- `lib/layout.shared.tsx`: Shared layout options.
