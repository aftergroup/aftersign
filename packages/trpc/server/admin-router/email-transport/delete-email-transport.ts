import { prisma } from '@documenso/prisma';

import { ZGenericSuccessResponse } from '../../schema';
import { adminProcedure } from '../../trpc';
import {
  deleteEmailTransportMeta,
  ZDeleteEmailTransportRequestSchema,
  ZDeleteEmailTransportResponseSchema,
} from './delete-email-transport.types';

export const deleteEmailTransportRoute = adminProcedure
  .meta(deleteEmailTransportMeta)
  .input(ZDeleteEmailTransportRequestSchema)
  .output(ZDeleteEmailTransportResponseSchema)
  .mutation(async ({ input, ctx }) => {
    ctx.logger.info({
      input: {
        id: input.id,
      },
    });

    await prisma.emailTransport.delete({
      where: {
        id: input.id,
      },
    });

    return ZGenericSuccessResponse;
  });
