import { lookupCompanyByEik } from '@documenso/lib/server-only/aftersign/company-lookup';
import { companyLookupRateLimit } from '@documenso/lib/server-only/rate-limit/rate-limits';

import { authenticatedProcedure } from '../trpc';
import { lookupCompanyMeta, ZLookupCompanyRequestSchema, ZLookupCompanyResponseSchema } from './lookup-company.types';

/**
 * Aftersign: company and legal representatives for a Bulgarian ЕИК, for filling in a signer.
 *
 * @private
 */
export const lookupCompanyRoute = authenticatedProcedure
  .meta(lookupCompanyMeta)
  .input(ZLookupCompanyRequestSchema)
  .output(ZLookupCompanyResponseSchema)
  .query(async ({ input, ctx }) => {
    const { eik } = input;

    const rateLimit = await companyLookupRateLimit.check({
      ip: ctx.metadata.requestMetadata.ipAddress ?? 'unknown',
      identifier: String(ctx.user.id),
    });

    // Answered as "unavailable" rather than an error: the sender can always type the signer by hand.
    if (rateLimit.isLimited) {
      ctx.logger.info({
        event: 'aftersign.company_lookup',
        status: 'rate_limited',
      });

      return {
        status: 'unavailable' as const,
      };
    }

    const result = await lookupCompanyByEik(eik);

    ctx.logger.info({
      event: 'aftersign.company_lookup',
      status: result.status,
    });

    return result;
  });
