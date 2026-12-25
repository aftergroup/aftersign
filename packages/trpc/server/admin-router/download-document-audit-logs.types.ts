import { z } from 'zod';
import type { TrpcRouteMeta } from '../trpc';

export const downloadDocumentAuditLogsMeta: TrpcRouteMeta = {
  openapi: {
    method: 'POST',
    path: '/admin/document/audit-log/download',
    summary: 'Download document audit log',
    description: 'The audit log as a base64 PDF. Needs a token with admin access.',
    tags: ['Admin: Documents'],
  },
  tokenAccess: {
    scope: 'ADMIN',
    target: 'input',
  },
};

export const ZAdminDownloadDocumentAuditLogsRequestSchema = z.object({
  envelopeId: z.string(),
});

export const ZAdminDownloadDocumentAuditLogsResponseSchema = z.object({
  data: z.string(),
  envelopeTitle: z.string(),
});

export type TAdminDownloadDocumentAuditLogsRequest = z.infer<typeof ZAdminDownloadDocumentAuditLogsRequestSchema>;
export type TAdminDownloadDocumentAuditLogsResponse = z.infer<typeof ZAdminDownloadDocumentAuditLogsResponseSchema>;
