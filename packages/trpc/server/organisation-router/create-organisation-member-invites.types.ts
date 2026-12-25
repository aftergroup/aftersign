import { zEmail } from '@documenso/lib/utils/zod';
import { OrganisationMemberRole } from '@prisma/client';
import { z } from 'zod';
import { ZSuccessResponseSchema } from '../schema';
import type { TrpcRouteMeta } from '../trpc';

export const createOrganisationMemberInvitesMeta: TrpcRouteMeta = {
  openapi: {
    method: 'POST',
    path: '/organisation/member/invite/create-many',
    summary: 'Invite members',
    description:
      'Invite people by email. Each of them gets an email with a link. Needs a token with organisation access.',
    tags: ['Organisation Member'],
  },
  tokenAccess: {
    scope: 'ORGANISATION',
    target: 'input',
  },
};

export const ZCreateOrganisationMemberInvitesRequestSchema = z.object({
  organisationId: z.string().describe('The organisation to invite the user to'),
  invitations: z
    .array(
      z.object({
        email: zEmail().trim().toLowerCase(),
        organisationRole: z.nativeEnum(OrganisationMemberRole),
      }),
    )
    .min(1)
    .refine(
      (invitations) => {
        const emails = invitations
          .filter((invitation) => invitation.email !== undefined)
          .map((invitation) => invitation.email);

        return new Set(emails).size === emails.length;
      },
      {
        message: 'Emails must be unique, no duplicate values allowed',
      },
    ),
});

export const ZCreateOrganisationMemberInvitesResponseSchema = ZSuccessResponseSchema;

export type TCreateOrganisationMemberInvitesRequestSchema = z.infer<
  typeof ZCreateOrganisationMemberInvitesRequestSchema
>;
