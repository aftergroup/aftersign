import {
  AFTERSIGN_COMPANY,
  AFTERSIGN_COMPANY_URL,
  AFTERSIGN_NAME,
  AFTERSIGN_SOURCE_URL,
} from '@documenso/lib/constants/aftersign';
import { Trans } from '@lingui/react/macro';

import { BrandingLogoIcon } from '~/components/general/branding-logo-icon';

import { AfterLanguageToggle } from './language-toggle';

// The source link satisfies AGPL-3.0 §13 for users interacting with Aftersign over the network.
export const AfterFooter = () => {
  return (
    <footer className="mx-auto w-full max-w-screen-xl px-4 py-6 text-muted-foreground text-xs md:px-8">
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2 border-border border-t pt-4">
        <span>
          {AFTERSIGN_NAME} ·{' '}
          <a href={AFTERSIGN_COMPANY_URL} target="_blank" rel="noopener" className="inline-flex items-center gap-1.5 hover:text-foreground">
            <BrandingLogoIcon className="h-3.5 w-3.5" aria-hidden="true" />
            {AFTERSIGN_COMPANY}
          </a>
        </span>

        <a href={AFTERSIGN_SOURCE_URL} target="_blank" rel="noopener" className="hover:text-foreground">
          <Trans>Source code (AGPL-3.0)</Trans>
        </a>

        <AfterLanguageToggle className="ml-auto" />
      </div>
    </footer>
  );
};
