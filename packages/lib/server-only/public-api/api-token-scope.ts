import { ApiTokenScope } from '@prisma/client';

const SCOPE_ORDER: ApiTokenScope[] = [
  ApiTokenScope.DOCUMENTS,
  ApiTokenScope.TEAM,
  ApiTokenScope.ORGANISATION,
  ApiTokenScope.ADMIN,
];

/** Whether everything `scope` allows is also allowed by `limit`. */
export const isScopeWithin = (scope: ApiTokenScope, limit: ApiTokenScope) => {
  return SCOPE_ORDER.indexOf(scope) <= SCOPE_ORDER.indexOf(limit);
};
