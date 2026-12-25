import type { MetadataRoute } from 'next';

import { DOCS_URL } from '@/lib/site';

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: '*',
      allow: '/',
    },
    host: DOCS_URL,
    sitemap: `${DOCS_URL}/sitemap.xml`,
  };
}
