import { z } from 'zod';
import { ZSuccessResponseSchema } from '../../schema';
import type { TrpcRouteMeta } from '../../trpc';

export const deleteAdminTagMeta: TrpcRouteMeta = {
  openapi: {
    method: 'POST',
    path: '/admin/tag/delete',
    summary: 'Delete tag',
    description: 'Needs a token with admin access.',
    tags: ['Admin: Tags'],
  },
  tokenAccess: {
    scope: 'ADMIN',
    target: 'input',
  },
};

export const ZDeleteAdminTagRequestSchema = z.object({
  tagId: z.string(),
});

export const ZDeleteAdminTagResponseSchema = ZSuccessResponseSchema;

export type TDeleteAdminTagRequest = z.infer<typeof ZDeleteAdminTagRequestSchema>;
export type TDeleteAdminTagResponse = z.infer<typeof ZDeleteAdminTagResponseSchema>;
