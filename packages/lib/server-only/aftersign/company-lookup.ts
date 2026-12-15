import { z } from 'zod';

import { isValidEik, normalizeEik } from '../../utils/aftersign-eik';
import { env } from '../../utils/env';
import { logger } from '../../utils/logger';

const TIMEOUT_MS = 8_000;

export const ZAftersignCompanySchema = z.object({
  eik: z.string(),
  legalName: z.string(),
  legalForm: z.string().optional(),
  /** People the register lists as able to sign for the company. */
  managers: z
    .array(
      z.object({
        name: z.string(),
        role: z.string(),
      }),
    )
    .default([]),
  /** False when the register shows the company as closed or in liquidation. */
  active: z.boolean().optional(),
});

export type TAftersignCompany = z.infer<typeof ZAftersignCompanySchema>;

export const ZAftersignCompanyLookupSchema = z.discriminatedUnion('status', [
  z.object({
    status: z.literal('found'),
    company: ZAftersignCompanySchema,
  }),
  z.object({
    status: z.literal('not_found'),
  }),
  z.object({
    status: z.literal('invalid'),
  }),
  z.object({
    status: z.literal('unavailable'),
  }),
]);

export type TAftersignCompanyLookup = z.infer<typeof ZAftersignCompanyLookupSchema>;

/**
 * Aftersign: company name and legal representatives for a Bulgarian ЕИК, read from the Commercial Register
 * through aftersign-bridge (GET /lookup/bg/:eik). The bridge also answers the sign-in check, so its address
 * is the origin of NEXT_PRIVATE_SIGNIN_ACCESS_URL (the bridge is served at the root) and the same key is sent. Never throws: any failure is "unavailable",
 * and the sender types the signer by hand.
 */
export const lookupCompanyByEik = async (input: string): Promise<TAftersignCompanyLookup> => {
  const eik = normalizeEik(input);

  if (!eik || !isValidEik(eik)) {
    return { status: 'invalid' };
  }

  const accessUrl = env('NEXT_PRIVATE_SIGNIN_ACCESS_URL');

  if (!accessUrl) {
    return { status: 'unavailable' };
  }

  try {
    const response = await fetch(new URL(`/lookup/bg/${eik}`, accessUrl), {
      headers: {
        Accept: 'application/json',
        'X-Aftersign-Key': env('NEXT_PRIVATE_SIGNIN_ACCESS_KEY') ?? '',
      },
      // The key must not follow a redirect to another host.
      redirect: 'error',
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });

    if (!response.ok) {
      logger.warn({ event: 'aftersign.company_lookup.http_error', status: response.status });

      return { status: 'unavailable' };
    }

    const parsed = ZAftersignCompanyLookupSchema.safeParse(await response.json());

    if (!parsed.success) {
      logger.warn({ event: 'aftersign.company_lookup.unexpected_body' });

      return { status: 'unavailable' };
    }

    return parsed.data;
  } catch (err) {
    logger.error({ event: 'aftersign.company_lookup.failed', error: err });

    return { status: 'unavailable' };
  }
};
