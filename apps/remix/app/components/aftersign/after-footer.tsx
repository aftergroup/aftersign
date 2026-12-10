import { AFTERSIGN_COMPANY, AFTERSIGN_COMPANY_URL, AFTERSIGN_NAME } from '@documenso/lib/constants/aftersign';
import { Trans } from '@lingui/react/macro';

import { BrandingLogoIcon } from '~/components/general/branding-logo-icon';

import { AfterLanguageToggle } from './language-toggle';

export const AfterFooter = () => {
  const year = new Date().getFullYear();

  return (
    <footer className="mx-auto w-full max-w-screen-xl px-4 py-6 text-muted-foreground text-xs md:px-8">
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2 border-border border-t pt-4">
        <span className="inline-flex flex-wrap items-center gap-x-1.5">
          <span>© {year}</span>
          <a
            href={AFTERSIGN_COMPANY_URL}
            target="_blank"
            rel="noopener"
            className="inline-flex items-center gap-1.5 hover:text-foreground"
          >
            <BrandingLogoIcon className="h-3.5 w-3.5" aria-hidden="true" />
            {AFTERSIGN_COMPANY}
          </a>
          <span>
            · {AFTERSIGN_NAME}. <Trans>All rights reserved.</Trans>
          </span>
        </span>

        <AfterLanguageToggle className="ml-auto" />
      </div>
    </footer>
  );
};
