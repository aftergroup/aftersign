import { NEXT_PUBLIC_WEBAPP_URL } from '@documenso/lib/constants/app';
import { brandOpenApiDocument } from '@documenso/lib/utils/aftersign-openapi';
import { generateOpenApi } from '@ts-rest/open-api';

import { ApiContractV1 } from './contract';

const document = Object.assign(
  generateOpenApi(
    ApiContractV1,
    {
      info: {
        title: 'Aftersign API',
        version: '1.0.0',
        description:
          'API V1 has been deprecated. For more details, see https://docs.documenso.com/docs/developers/api/migrate-to-envelopes. \n\nThe Documenso API for retrieving, creating, updating and deleting documents.\n\nEach token can send 180 requests a minute; above that the answer is 429, and `Retry-After` says how many seconds to wait.',
      },
      servers: [
        {
          url: NEXT_PUBLIC_WEBAPP_URL(),
        },
      ],
    },
    {
      setOperationId: true,
    },
  ),
  {
    components: {
      securitySchemes: {
        authorization: {
          type: 'apiKey',
          in: 'header',
          name: 'Authorization',
        },
      },
    },
    security: [
      {
        authorization: [],
      },
    ],
  },
);

export const OpenAPIV1 = brandOpenApiDocument(document);
