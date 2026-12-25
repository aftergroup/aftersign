import { ZEmailTransportConfigSchema } from '@documenso/lib/server-only/email/email-transport-config';
import { ZNameSchema } from '@documenso/lib/types/name';
import { z } from 'zod';
import type { TrpcRouteMeta } from '../../trpc';

export const createEmailTransportMeta: TrpcRouteMeta = {
  openapi: {
    method: 'POST',
    path: '/admin/email-transport/create',
    summary: 'Create email transport',
    description: 'Needs a token with admin access.',
    tags: ['Admin: Email'],
  },
  tokenAccess: {
    scope: 'ADMIN',
    target: 'input',
  },
};

export const ZCreateEmailTransportRequestSchema = z.object({
  name: ZNameSchema,
  fromName: ZNameSchema,
  fromAddress: z.string().email(),
  config: ZEmailTransportConfigSchema,
});

export const ZCreateEmailTransportResponseSchema = z.object({
  id: z.string(),
});

export type TCreateEmailTransportRequest = z.infer<typeof ZCreateEmailTransportRequestSchema>;
