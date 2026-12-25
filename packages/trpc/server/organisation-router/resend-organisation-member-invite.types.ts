import { z } from 'zod';
import { ZSuccessResponseSchema } from '../schema';
import type { TrpcRouteMeta } from '../trpc';

export const resendOrganisationMemberInviteMeta: TrpcRouteMeta = {
  openapi: {
    method: 'POST',
    path: '/organisation/member/invite/resend',
    summary: 'Resend invitation',
    description: 'Send the invitation email again. Needs a token with organisation access.',
    tags: ['Organisation Member'],
  },
  tokenAccess: {
    scope: 'ORGANISATION',
    target: 'input',
  },
};

export const ZResendOrganisationMemberInviteRequestSchema = z.object({
  organisationId: z.string(),
  invitationId: z.string(),
});

export const ZResendOrganisationMemberInviteResponseSchema = ZSuccessResponseSchema;
