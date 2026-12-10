import { prisma } from '@documenso/prisma';
import { OrganisationMemberRole } from '@prisma/client';

import { env } from '../../utils/env';
import { logger } from '../../utils/logger';
import { addUserToOrganisation } from '../organisation/accept-organisation-invitation';

/**
 * Aftersign: every After-account user (already cleared by the Baserow access check) joins the shared
 * company organisation as a member, so documents and templates live in one place like DocuSign/PandaDoc.
 * The organisation is found by URL (NEXT_PRIVATE_WORKSPACE_ORG_URL, default "aftergroup"); if it does not
 * exist nothing happens. Never blocks sign-in.
 */
export const joinAftergroupWorkspace = async (userId: number) => {
  const url = env('NEXT_PRIVATE_WORKSPACE_ORG_URL') || 'aftergroup';

  try {
    const organisation = await prisma.organisation.findUnique({
      where: { url },
      include: { groups: true, members: { where: { userId }, select: { id: true } } },
    });

    if (!organisation || organisation.members.length > 0) {
      return;
    }

    await addUserToOrganisation({
      userId,
      organisationId: organisation.id,
      organisationGroups: organisation.groups,
      organisationMemberRole: OrganisationMemberRole.MEMBER,
      bypassEmail: true,
    });

    logger.info({ event: 'aftersign.workspace.joined', userId, organisationId: organisation.id });
  } catch (err) {
    logger.error({ event: 'aftersign.workspace.join_failed', userId, error: err });
  }
};
