import type { BaseLayoutProps } from 'fumadocs-ui/layouts/shared';
import Image from 'next/image';

import { SOURCE_URL } from '@/lib/site';

export function baseOptions(): BaseLayoutProps {
  return {
    nav: {
      title: (
        <span className="flex items-center gap-2 font-semibold">
          <Image src="/favicon-32x32.png" alt="" width={24} height={24} className="rounded" />
          Aftersign
        </span>
      ),
    },
    githubUrl: SOURCE_URL,
  };
}
