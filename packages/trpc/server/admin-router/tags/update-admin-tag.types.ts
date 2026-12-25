import AdminTagSchema from '@documenso/prisma/generated/zod/modelSchema/AdminTagSchema';
import { z } from 'zod';
import type { TrpcRouteMeta } from '../../trpc';
import { ZAdminTagDataSchema } from './create-admin-tag.types';

export const updateAdminTagMeta: TrpcRouteMeta = {
  openapi: {
    method: 'POST',
    path: '/admin/tag/update',
    summary: 'Update tag',
    description: 'Needs a token with admin access.',
    tags: ['Admin: Tags'],
  },
  tokenAccess: {
    scope: 'ADMIN',
    target: 'input',
  },
};

export const ZUpdateAdminTagRequestSchema = z.object({
  tagId: z.string(),
  data: ZAdminTagDataSchema.partial(),
});

export const ZUpdateAdminTagResponseSchema = AdminTagSchema;

export type TUpdateAdminTagRequest = z.infer<typeof ZUpdateAdminTagRequestSchema>;
export type TUpdateAdminTagResponse = z.infer<typeof ZUpdateAdminTagResponseSchema>;
