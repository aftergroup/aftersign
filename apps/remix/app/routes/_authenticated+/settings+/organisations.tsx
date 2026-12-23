import { getSession } from '@documenso/auth/server/lib/utils/get-session';
import { mayCreateOrganisation } from '@documenso/lib/server-only/aftersign/customer-access';
import { msg } from '@lingui/core/macro';
import { useLingui } from '@lingui/react';

import { OrganisationCreateDialog } from '~/components/dialogs/organisation-create-dialog';
import { OrganisationInvitations } from '~/components/general/organisations/organisation-invitations';
import { SettingsHeader } from '~/components/general/settings-header';
import { UserOrganisationsTable } from '~/components/tables/user-organisations-table';

import type { Route } from './+types/organisations';

export async function loader({ request }: Route.LoaderArgs) {
  const { user } = await getSession(request);

  return {
    canCreate: await mayCreateOrganisation(user.id),
  };
}

export default function TeamsSettingsPage({ loaderData }: Route.ComponentProps) {
  const { _ } = useLingui();

  return (
    <div>
      <SettingsHeader
        title={_(msg`Organisations`)}
        subtitle={_(msg`Manage all organisations you are currently associated with.`)}
        hideDivider
      >
        {loaderData.canCreate && <OrganisationCreateDialog />}
      </SettingsHeader>

      <UserOrganisationsTable />

      <div className="mt-8 space-y-8">
        <OrganisationInvitations />
      </div>
    </div>
  );
}
