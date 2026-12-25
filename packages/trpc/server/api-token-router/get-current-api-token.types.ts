import ApiTokenSchema from '@documenso/prisma/generated/zod/modelSchema/ApiTokenSchema';
import OrganisationSchema from '@documenso/prisma/generated/zod/modelSchema/OrganisationSchema';
import TeamSchema from '@documenso/prisma/generated/zod/modelSchema/TeamSchema';
import UserSchema from '@documenso/prisma/generated/zod/modelSchema/UserSchema';
import { z } from 'zod';

import type { TrpcRouteMeta } from '../trpc';

export const getCurrentApiTokenMeta: TrpcRouteMeta = {
  openapi: {
    method: 'GET',
    path: '/token/current',
    summary: 'Get current API token',
    description: 'What the token of this request can reach, with the team, organisation and user it belongs to.',
    tags: ['API Token'],
  },
  tokenAccess: {
    scope: 'DOCUMENTS',
    target: 'token',
  },
};

export const ZGetCurrentApiTokenRequestSchema = z.void();

export const ZGetCurrentApiTokenResponseSchema = ApiTokenSchema.pick({
  id: true,
  name: true,
  scope: true,
  createdAt: true,
  expires: true,
}).extend({
  team: TeamSchema.pick({
    id: true,
    name: true,
    url: true,
  }),
  organisation: OrganisationSchema.pick({
    id: true,
    name: true,
    url: true,
  }),
  user: UserSchema.pick({
    id: true,
    name: true,
    email: true,
  }),
});

export type TGetCurrentApiTokenResponse = z.infer<typeof ZGetCurrentApiTokenResponseSchema>;
