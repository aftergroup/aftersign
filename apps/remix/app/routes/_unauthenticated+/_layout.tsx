import { Outlet } from 'react-router';

import { AfterLanguageToggle } from '~/components/aftersign/language-toggle';
import { PublicLegalLinks } from '~/components/general/public-legal-links';

// AfterSign: the Aftergroup black page with one soft rose to purple glow behind the card.
export default function Layout() {
  return (
    <main className="relative flex min-h-screen flex-col items-center justify-between overflow-hidden px-4 py-12 md:p-12 lg:p-24">
      <div className="absolute top-4 right-4 z-10 md:top-6 md:right-6">
        <AfterLanguageToggle />
      </div>

      <div className="flex w-full flex-1 flex-col items-center justify-center">
        <div aria-hidden="true" className="after-glow pointer-events-none absolute inset-0 -z-[1]" />

        <div className="relative flex w-full items-center justify-center">
          <Outlet />
        </div>
      </div>

      <footer className="z-10 mt-8 w-full">
        <PublicLegalLinks />
      </footer>
    </main>
  );
}
