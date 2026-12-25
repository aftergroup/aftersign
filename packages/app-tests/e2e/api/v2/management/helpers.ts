import { NEXT_PUBLIC_WEBAPP_URL } from '@documenso/lib/constants/app';
import { createApiToken } from '@documenso/lib/server-only/public-api/create-api-token';
import type { APIRequestContext, APIResponse } from '@playwright/test';
import { expect } from '@playwright/test';
import type { ApiTokenScope } from '@prisma/client';

export const API_URL = `${NEXT_PUBLIC_WEBAPP_URL()}/api/v2`;

type CreateTokenOptions = {
  userId: number;
  teamId: number;
  scope?: ApiTokenScope;
  expiresIn?: string | null;
};

export const createToken = async ({ userId, teamId, scope, expiresIn = null }: CreateTokenOptions) => {
  const { token } = await createApiToken({
    userId,
    teamId,
    tokenName: 'management-test',
    expiresIn,
    scope,
  });

  return token;
};

type Query = Record<string, string | number | boolean>;

/** The API as one token sees it. */
export const apiAs = (request: APIRequestContext, token: string) => {
  const headers = { Authorization: `Bearer ${token}` };

  return {
    get: async (path: string, params?: Query) => await request.get(`${API_URL}${path}`, { headers, params }),
    post: async (path: string, data: unknown) => await request.post(`${API_URL}${path}`, { headers, data }),
    postForm: async (path: string, multipart: Record<string, string>) =>
      await request.post(`${API_URL}${path}`, { headers, multipart }),
  };
};

/** Fails with the body of the response, because a bare status says little about a rejected request. */
export const expectOk = async (response: APIResponse) => {
  expect(response.status(), `${response.url()}: ${await response.text()}`).toBe(200);

  return await response.json();
};
