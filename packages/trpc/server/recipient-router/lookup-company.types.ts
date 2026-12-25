import { ZAftersignCompanyLookupSchema } from '@documenso/lib/server-only/aftersign/company-lookup';
import { z } from 'zod';
import type { TrpcRouteMeta } from '../trpc';

export const lookupCompanyMeta: TrpcRouteMeta = {
  openapi: {
    method: 'GET',
    path: '/company/{eik}',
    summary: 'Look up company',
    description: 'The name and legal representatives of a Bulgarian company by its ЕИК, for filling in a signer.',
    tags: ['Company'],
  },
  tokenAccess: {
    scope: 'DOCUMENTS',
    target: 'token',
  },
};

export const ZLookupCompanyRequestSchema = z.object({
  eik: z.string().trim().min(1).max(32),
});

export const ZLookupCompanyResponseSchema = ZAftersignCompanyLookupSchema;

export type TLookupCompanyRequestSchema = z.infer<typeof ZLookupCompanyRequestSchema>;

export type TLookupCompanyResponseSchema = z.infer<typeof ZLookupCompanyResponseSchema>;
