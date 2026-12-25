import { z } from 'zod';
import { zfd } from 'zod-form-data';

import { zfdBrandingImageFile, zodFormData } from '../../utils/zod-form-data';
import { ZSuccessResponseSchema } from '../schema';
import type { TrpcRouteMeta } from '../trpc';

export const updateTeamBrandingLogoMeta: TrpcRouteMeta = {
  openapi: {
    method: 'POST',
    path: '/team/settings/branding-logo/update',
    contentTypes: ['multipart/form-data'],
    summary: 'Update team logo',
    description: 'Set the branding logo. Leave out the file to remove it. Needs a token with team access.',
    tags: ['Team'],
  },
  tokenAccess: {
    scope: 'TEAM',
    target: 'input',
  },
};

export const ZUpdateTeamBrandingLogoRequestSchema = zodFormData({
  payload: zfd.json(
    z.object({
      teamId: z.number(),
    }),
  ),
  brandingLogo: zfdBrandingImageFile().optional(),
});

export const ZUpdateTeamBrandingLogoResponseSchema = ZSuccessResponseSchema;

export type TUpdateTeamBrandingLogoRequest = z.infer<typeof ZUpdateTeamBrandingLogoRequestSchema>;
