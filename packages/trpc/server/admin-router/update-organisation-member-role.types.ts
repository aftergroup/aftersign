import { OrganisationMemberRole } from '@prisma/client';
import { z } from 'zod';
import { ZSuccessResponseSchema } from '../schema';
import type { TrpcRouteMeta } from '../trpc';

export const updateOrganisationMemberRoleMeta: TrpcRouteMeta = {
  openapi: {
    method: 'POST',
    path: '/admin/organisation/member/update-role',
    summary: 'Update member role',
    description: 'Needs a token with admin access.',
    tags: ['Admin: Organisations'],
  },
  tokenAccess: {
    scope: 'ADMIN',
    target: 'input',
  },
};

/**
 * Admin-only role selection that includes OWNER as a special case.
 * OWNER is not a database role but triggers ownership transfer.
 */
export const ZAdminRoleSelection = z.enum([
  'OWNER',
  OrganisationMemberRole.ADMIN,
  OrganisationMemberRole.MANAGER,
  OrganisationMemberRole.MEMBER,
]);

export type TAdminRoleSelection = z.infer<typeof ZAdminRoleSelection>;

export const ZUpdateOrganisationMemberRoleRequestSchema = z.object({
  organisationId: z.string().min(1),
  userId: z.number().min(1),
  role: ZAdminRoleSelection,
});

export const ZUpdateOrganisationMemberRoleResponseSchema = ZSuccessResponseSchema;

export type TUpdateOrganisationMemberRoleRequest = z.infer<typeof ZUpdateOrganisationMemberRoleRequestSchema>;
export type TUpdateOrganisationMemberRoleResponse = z.infer<typeof ZUpdateOrganisationMemberRoleResponseSchema>;
