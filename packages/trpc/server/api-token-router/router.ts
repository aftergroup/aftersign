import { router } from '../trpc';
import { createApiTokenRoute } from './create-api-token';
import { deleteApiTokenRoute } from './delete-api-token';
import { getApiTokensRoute } from './get-api-tokens';
import { getCurrentApiTokenRoute } from './get-current-api-token';

export const apiTokenRouter = router({
  create: createApiTokenRoute,
  getMany: getApiTokensRoute,
  getCurrent: getCurrentApiTokenRoute,
  delete: deleteApiTokenRoute,
});
