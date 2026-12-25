import { RootProvider } from 'fumadocs-ui/provider/next';
import type { Metadata } from 'next';
import { Inter } from 'next/font/google';

import { DOCS_URL } from '@/lib/site';
import './global.css';

const inter = Inter({
  subsets: ['latin'],
});

export const metadata: Metadata = {
  metadataBase: new URL(DOCS_URL),
  title: {
    template: '%s | Aftersign Docs',
    default: 'Aftersign Docs',
  },
  description: 'The official documentation for Aftersign, electronic signatures by Aftergroup.',
  openGraph: {
    siteName: 'Aftersign Docs',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
  },
};

export default function Layout({ children }: LayoutProps<'/'>) {
  return (
    <html lang="en" className={inter.className} suppressHydrationWarning>
      <body className="flex min-h-screen flex-col">
        <RootProvider>{children}</RootProvider>
      </body>
    </html>
  );
}
