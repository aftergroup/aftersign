import { z } from 'zod';
import { ZSuccessResponseSchema } from '../schema';
import type { TrpcRouteMeta } from '../trpc';

export const deleteOrganisationMeta: TrpcRouteMeta = {
  openapi: {
    method: 'POST',
    path: '/admin/organisation/delete',
    summary: 'Delete organisation',
    description:
      'Permanently delete any organisation. `organisationName` has to match its name. Needs a token with admin access.',
    tags: ['Admin: Organisations'],
  },
  tokenAccess: {
    scope: 'ADMIN',
    target: 'input',
  },
};

export const ZDeleteOrganisationRequestSchema = z.object({
  organisationId: z.string().min(1),
  /**
   * The organisation name as typed by the admin in the confirmation dialog.
   * Must exactly match the persisted organisation's name for the deletion
   * to proceed.
   */
  organisationName: z.string().min(1),
  /**
   * Whether to email the organisation owner notifying them of the deletion.
   */
  sendEmailToOwner: z.boolean(),
});

export const ZDeleteOrganisationResponseSchema = ZSuccessResponseSchema;

export type TDeleteOrganisationRequest = z.infer<typeof ZDeleteOrganisationRequestSchema>;
export type TDeleteOrganisationResponse = z.infer<typeof ZDeleteOrganisationResponseSchema>;
