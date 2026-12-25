import { z } from 'zod';
import { ZSuccessResponseSchema } from '../schema';
import type { TrpcRouteMeta } from '../trpc';

export const deleteOrganisationMemberInvitesMeta: TrpcRouteMeta = {
  openapi: {
    method: 'POST',
    path: '/organisation/member/invite/delete-many',
    summary: 'Delete invitations',
    description: 'Withdraw invitations. Their links stop working. Needs a token with organisation access.',
    tags: ['Organisation Member'],
  },
  tokenAccess: {
    scope: 'ORGANISATION',
    target: 'input',
  },
};

export const ZDeleteOrganisationMemberInvitesRequestSchema = z.object({
  organisationId: z.string(),
  invitationIds: z.array(z.string()).refine((items) => new Set(items).size === items.length, {
    message: 'Invitation IDs must be unique, no duplicate values allowed',
  }),
});

export const ZDeleteOrganisationMemberInvitesResponseSchema = ZSuccessResponseSchema;
