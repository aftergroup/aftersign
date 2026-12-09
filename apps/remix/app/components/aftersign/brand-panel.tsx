import { Trans } from '@lingui/react/macro';

import { BrandingLogo } from '~/components/general/branding-logo';

export const AfterSignBrandPanel = () => {
  return (
    <div className="flex max-w-md flex-col items-center gap-6 text-center text-white">
      <BrandingLogo className="h-12 w-auto text-white [&_path]:fill-white" />
      <p className="font-medium text-lg">
        <Trans>Send offers and contracts for electronic signature, with a full audit log on every signed PDF.</Trans>
      </p>
    </div>
  );
};
