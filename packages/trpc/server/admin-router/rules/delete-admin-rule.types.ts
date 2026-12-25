import { z } from 'zod';
import { ZSuccessResponseSchema } from '../../schema';
import type { TrpcRouteMeta } from '../../trpc';

export const deleteAdminRuleMeta: TrpcRouteMeta = {
  openapi: {
    method: 'POST',
    path: '/admin/rule/delete',
    summary: 'Delete rule',
    description: 'Needs a token with admin access.',
    tags: ['Admin: Rules'],
  },
  tokenAccess: {
    scope: 'ADMIN',
    target: 'input',
  },
};

export const ZDeleteAdminRuleRequestSchema = z.object({
  ruleId: z.string(),
});

export const ZDeleteAdminRuleResponseSchema = ZSuccessResponseSchema;

export type TDeleteAdminRuleRequest = z.infer<typeof ZDeleteAdminRuleRequestSchema>;
export type TDeleteAdminRuleResponse = z.infer<typeof ZDeleteAdminRuleResponseSchema>;
