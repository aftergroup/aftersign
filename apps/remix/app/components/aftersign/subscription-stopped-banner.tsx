import { Trans } from '@lingui/react/macro';
import { LockIcon } from 'lucide-react';

type SubscriptionStoppedBannerProps = {
  isStopped: boolean;
};

export const SubscriptionStoppedBanner = ({ isStopped }: SubscriptionStoppedBannerProps) => {
  if (!isStopped) {
    return null;
  }

  return (
    <div className="bg-yellow-200 text-yellow-900 dark:bg-yellow-400" role="status">
      <div className="mx-auto flex max-w-screen-xl items-center justify-center gap-x-2.5 px-4 py-2 font-medium text-sm">
        <LockIcon className="h-4 w-4 flex-none" />

        <Trans>The subscription is stopped. You can open and download your documents, but not change anything.</Trans>
      </div>
    </div>
  );
};
