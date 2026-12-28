import { API_V1_URL, NEXT_PUBLIC_WEBAPP_URL } from '@documenso/lib/constants/app';
import { ZAdminRuleConditionGroupSchema } from '@documenso/lib/types/admin-rules';
import { brandOpenApiDocument, withoutAdminEndpoints } from '@documenso/lib/utils/aftersign-openapi';
import { generateOpenApiDocument } from 'trpc-to-openapi';

import { appRouter } from './router';

/**
 * Rule conditions nest in themselves, which the document can only describe by name. Set here rather than on
 * the schema, because the app also uses it where the OpenAPI extension of Zod is not loaded.
 */
Object.assign(ZAdminRuleConditionGroupSchema._def, {
  zodOpenApi: {
    openapi: {
      ref: 'AdminRuleConditionGroup',
    },
  },
});

/** Every endpoint, those of instance admins included. */
export const openApiAdminDocument = brandOpenApiDocument({
  ...generateOpenApiDocument(appRouter, {
    title: 'Aftersign API',
    description:
      'Manage documents, templates, teams, organisations and the Aftersign instance itself.\n\nCreate a token under Team settings, API Tokens, and send it in the `Authorization` header. A token starts with access to the documents of its team. Endpoints that manage more say which access they need, and answer 403 to a token without it.\n\nEach token can send 180 requests a minute; above that the answer is 429, and `Retry-After` says how many seconds to wait.',
    version: '1.0.0',
    baseUrl: `${NEXT_PUBLIC_WEBAPP_URL()}${API_V1_URL}`,
    securitySchemes: {
      apiKey: {
        type: 'apiKey',
        in: 'header',
        name: 'Authorization',
      },
    },
  }),

  /**
   * Dirty way to pass through the security field.
   */
  security: [
    {
      apiKey: [],
    },
  ],
});

export const openApiDocument = withoutAdminEndpoints({
  ...openApiAdminDocument,
  info: {
    ...openApiAdminDocument.info,
    description: openApiAdminDocument.info.description?.replace(
      'teams, organisations and the Aftersign instance itself',
      'teams and organisations',
    ),
  },
});

/** The same reference for one of the other addresses the API answers under. */
export const withApiUrl = <T extends object>(document: T, url: string) => ({
  ...document,
  servers: [
    {
      url: `${NEXT_PUBLIC_WEBAPP_URL()}${url}`,
    },
  ],
});
