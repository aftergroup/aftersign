import { z } from 'zod';
import { zfd } from 'zod-form-data';

import { zfdBrandingImageFile, zodFormData } from '../../utils/zod-form-data';
import { ZSuccessResponseSchema } from '../schema';
import type { TrpcRouteMeta } from '../trpc';

export const updateOrganisationBrandingLogoMeta: TrpcRouteMeta = {
  openapi: {
    method: 'POST',
    path: '/organisation/settings/branding-logo/update',
    contentTypes: ['multipart/form-data'],
    summary: 'Update organisation logo',
    description: 'Set the branding logo. Leave out the file to remove it. Needs a token with organisation access.',
    tags: ['Organisation'],
  },
  tokenAccess: {
    scope: 'ORGANISATION',
    target: 'input',
  },
};

export const ZUpdateOrganisationBrandingLogoRequestSchema = zodFormData({
  payload: zfd.json(
    z.object({
      organisationId: z.string(),
    }),
  ),
  brandingLogo: zfdBrandingImageFile().optional(),
});

export const ZUpdateOrganisationBrandingLogoResponseSchema = ZSuccessResponseSchema;

export type TUpdateOrganisationBrandingLogoRequest = z.infer<typeof ZUpdateOrganisationBrandingLogoRequestSchema>;
