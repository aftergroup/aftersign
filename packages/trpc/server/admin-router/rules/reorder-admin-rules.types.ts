import { z } from 'zod';
import { ZSuccessResponseSchema } from '../../schema';
import type { TrpcRouteMeta } from '../../trpc';

export const reorderAdminRulesMeta: TrpcRouteMeta = {
  openapi: {
    method: 'POST',
    path: '/admin/rule/reorder',
    summary: 'Reorder rules',
    description: 'Needs a token with admin access.',
    tags: ['Admin: Rules'],
  },
  tokenAccess: {
    scope: 'ADMIN',
    target: 'input',
  },
};

export const ZReorderAdminRulesRequestSchema = z.object({
  ruleIds: z.array(z.string()).min(1),
});

export const ZReorderAdminRulesResponseSchema = ZSuccessResponseSchema;

export type TReorderAdminRulesRequest = z.infer<typeof ZReorderAdminRulesRequestSchema>;
export type TReorderAdminRulesResponse = z.infer<typeof ZReorderAdminRulesResponseSchema>;
