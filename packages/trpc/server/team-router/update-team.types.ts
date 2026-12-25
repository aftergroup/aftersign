import { ZNameSchema } from '@documenso/lib/types/name';
import { z } from 'zod';
import { ZSuccessResponseSchema } from '../schema';
import type { TrpcRouteMeta } from '../trpc';
import { ZTeamUrlSchema } from './schema';

export const updateTeamMeta: TrpcRouteMeta = {
  openapi: {
    method: 'POST',
    path: '/team/update',
    summary: 'Update team',
    description: 'Change the name, URL and public profile of a team. Needs a token with team access.',
    tags: ['Team'],
  },
  tokenAccess: {
    scope: 'TEAM',
    target: 'input',
  },
};

export const MAX_PROFILE_BIO_LENGTH = 256;

// If we enable this, consider whether we should move the profile updates to
// a separate endpoint since that's a separate action.
export const ZUpdateTeamRequestSchema = z.object({
  teamId: z.number(),
  data: z.object({
    name: ZNameSchema.optional(),
    url: ZTeamUrlSchema.optional(),
    profileBio: z
      .string()
      .max(MAX_PROFILE_BIO_LENGTH, {
        message: `Bio must be shorter than ${MAX_PROFILE_BIO_LENGTH + 1} characters`,
      })
      .optional(),
    profileEnabled: z.boolean().optional(),
  }),
});

export const ZUpdateTeamResponseSchema = ZSuccessResponseSchema;
