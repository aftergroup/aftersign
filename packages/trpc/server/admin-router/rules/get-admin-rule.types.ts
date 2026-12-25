import { z } from 'zod';
import type { TrpcRouteMeta } from '../../trpc';
import { ZAdminRuleListItemSchema } from './get-admin-rules.types';

export const getAdminRuleMeta: TrpcRouteMeta = {
  openapi: {
    method: 'GET',
    path: '/admin/rule/{ruleId}',
    summary: 'Get rule',
    description: 'Needs a token with admin access.',
    tags: ['Admin: Rules'],
  },
  tokenAccess: {
    scope: 'ADMIN',
    target: 'input',
  },
};

export const ZGetAdminRuleRequestSchema = z.object({
  ruleId: z.string(),
});

export const ZGetAdminRuleResponseSchema = ZAdminRuleListItemSchema;

export type TGetAdminRuleRequest = z.infer<typeof ZGetAdminRuleRequestSchema>;
export type TGetAdminRuleResponse = z.infer<typeof ZGetAdminRuleResponseSchema>;
