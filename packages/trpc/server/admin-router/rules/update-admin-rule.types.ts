import AdminRuleSchema from '@documenso/prisma/generated/zod/modelSchema/AdminRuleSchema';
import { z } from 'zod';
import type { TrpcRouteMeta } from '../../trpc';
import { ZAdminRuleDataSchema } from './create-admin-rule.types';

export const updateAdminRuleMeta: TrpcRouteMeta = {
  openapi: {
    method: 'POST',
    path: '/admin/rule/update',
    summary: 'Update rule',
    description: 'Needs a token with admin access.',
    tags: ['Admin: Rules'],
  },
  tokenAccess: {
    scope: 'ADMIN',
    target: 'input',
  },
};

export const ZUpdateAdminRuleRequestSchema = z.object({
  ruleId: z.string(),
  data: ZAdminRuleDataSchema.partial(),
});

export const ZUpdateAdminRuleResponseSchema = AdminRuleSchema;

export type TUpdateAdminRuleRequest = z.infer<typeof ZUpdateAdminRuleRequestSchema>;
export type TUpdateAdminRuleResponse = z.infer<typeof ZUpdateAdminRuleResponseSchema>;
