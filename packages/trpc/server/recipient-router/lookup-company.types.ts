import { ZAftersignCompanyLookupSchema } from '@documenso/lib/server-only/aftersign/company-lookup';
import { z } from 'zod';

export const ZLookupCompanyRequestSchema = z.object({
  eik: z.string().trim().min(1).max(32),
});

export const ZLookupCompanyResponseSchema = ZAftersignCompanyLookupSchema;

export type TLookupCompanyRequestSchema = z.infer<typeof ZLookupCompanyRequestSchema>;

export type TLookupCompanyResponseSchema = z.infer<typeof ZLookupCompanyResponseSchema>;
