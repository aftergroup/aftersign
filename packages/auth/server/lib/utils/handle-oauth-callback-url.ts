import { AdminRuleEngine } from '@documenso/ee/server-only/admin-rules/admin-rule-engine';
import { formatPath, NEXT_PUBLIC_WEBAPP_URL } from '@documenso/lib/constants/app';
import {
  IS_OIDC_PUBLIC_CLIENT,
  isDisposableEmail,
  isEmailDomainAllowedForSignup,
  isSignupEnabledForProvider,
} from '@documenso/lib/constants/auth';
import { formatEmbedAuthCompletePageUrl } from '@documenso/lib/constants/embed-auth';
import { AppError, AppErrorCode } from '@documenso/lib/errors/app-error';
import {
  hasStaffAccount,
  isCustomerPerson,
  moveCustomerMemberships,
} from '@documenso/lib/server-only/aftersign/customer-access';
import { joinAftergroupWorkspace } from '@documenso/lib/server-only/aftersign/join-workspace';
import { isAllowedBySigninAccessCheck } from '@documenso/lib/server-only/aftersign/signin-access-check';
import { getEmailBlocklistDomains } from '@documenso/lib/server-only/site-settings/get-email-blocklist-domains';
import { onCreateUserHook } from '@documenso/lib/server-only/user/create-user';
import { findUserByProvidedEmail } from '@documenso/lib/server-only/user/find-user-by-provided-email';
import { deletedServiceAccountEmail } from '@documenso/lib/server-only/user/service-accounts/deleted-account';
import { legacyServiceAccountEmail } from '@documenso/lib/server-only/user/service-accounts/legacy-service-account';
import { isValidReturnTo, normalizeReturnTo } from '@documenso/lib/utils/is-valid-return-to';
import { logger } from '@documenso/lib/utils/logger';
import { OAUTH_PROVIDER_AUTH_METHODS } from '@documenso/lib/utils/user-auth-methods';
import { prisma } from '@documenso/prisma';
import { UserSecurityAuditLogType } from '@prisma/client';
import { decodeIdToken, OAuth2Client } from 'arctic';
import type { Context } from 'hono';
import { deleteCookie } from 'hono/cookie';

import type { OAuthClientOptions } from '../../config';
import { AuthenticationErrorCode } from '../errors/error-codes';
import { failEmbedAuthFlow } from '../handoff/record-embed-auth-failure';
import { onAuthorize } from './authorizer';
import { getOpenIdConfiguration } from './open-id';

type HandleOAuthCallbackUrlOptions = {
  c: Context;
  clientOptions: OAuthClientOptions;
};

const redirectToSignInError = async (c: Context, errorCode: string) => {
  const isEmbedFlow = await failEmbedAuthFlow(c, c.req.query('state'), errorCode);

  if (isEmbedFlow) {
    return c.redirect(formatEmbedAuthCompletePageUrl('error'), 302);
  }

  const errorUrl = new URL(formatPath('/signin'), NEXT_PUBLIC_WEBAPP_URL());

  errorUrl.searchParams.set('error', errorCode);

  return c.redirect(errorUrl.toString(), 302);
};

export const handleOAuthCallbackUrl = async (options: HandleOAuthCallbackUrlOptions) => {
  const { c } = options;

  try {
    return await handleOAuthCallback(options);
  } catch (err) {
    const reason = err instanceof AppError ? err.code : AppErrorCode.UNKNOWN_ERROR;

    const isEmbedFlow = await failEmbedAuthFlow(c, c.req.query('state'), reason);

    if (!isEmbedFlow) {
      throw err;
    }

    logger.error({
      event: 'auth.embed.oauth_callback_failed',
      error: err,
    });

    return c.redirect(formatEmbedAuthCompletePageUrl('error'), 302);
  }
};

const handleOAuthCallback = async (options: HandleOAuthCallbackUrlOptions) => {
  const { c, clientOptions } = options;

  const requestMeta = c.get('requestMetadata');

  const { email, name, sub, accessToken, accessTokenExpiresAt, idToken, redirectPath } = await validateOauth({
    c,
    clientOptions,
  });

  if (email.toLowerCase() === legacyServiceAccountEmail() || email.toLowerCase() === deletedServiceAccountEmail()) {
    const isEmbedFlow = await failEmbedAuthFlow(c, c.req.query('state'), 'service_account');

    if (isEmbedFlow) {
      return c.redirect(formatEmbedAuthCompletePageUrl('error'), 302);
    }

    return c.text('FORBIDDEN', 403);
  }

  // Find the account if possible.
  const existingAccount = await prisma.account.findFirst({
    where: {
      provider: clientOptions.id,
      providerAccountId: sub,
    },
    include: {
      user: {
        select: {
          id: true,
        },
      },
    },
  });

  const userWithSameEmail = await findUserByProvidedEmail({ email });

  // Aftersign: every "After account" sign-in must pass the Baserow access check, also for existing users.
  // A customer's people come in through their own organisation, and never join ours.
  const isStaff = clientOptions.id === 'oidc' && (await isAllowedBySigninAccessCheck(email));
  const isCustomer =
    clientOptions.id === 'oidc' && !isStaff && (await isCustomerPerson({ email, userId: existingAccount?.user.id }));

  if (clientOptions.id === 'oidc' && !isStaff) {
    const userId = existingAccount?.user.id ?? userWithSameEmail?.id;

    if (!isCustomer || (userId && (await hasStaffAccount(userId)))) {
      return redirectToSignInError(c, 'SIGNIN_NOT_ALLOWED');
    }
  }

  // Directly log in user if account already exists.
  if (existingAccount) {
    if (isStaff) {
      await joinAftergroupWorkspace(existingAccount.user.id);
    }

    if (clientOptions.id === 'oidc') {
      await moveCustomerMemberships({ email, toUserId: existingAccount.user.id });
    }

    await onAuthorize({ userId: existingAccount.user.id }, c);

    return c.redirect(redirectPath, 302);
  }

  // Handle existing user but no account.
  if (userWithSameEmail) {
    await prisma.$transaction(async (tx) => {
      await tx.account.create({
        data: {
          type: 'oauth',
          provider: clientOptions.id,
          providerAccountId: sub,
          access_token: accessToken,
          expires_at: Math.floor(accessTokenExpiresAt.getTime() / 1000),
          token_type: 'Bearer',
          id_token: idToken,
          userId: userWithSameEmail.id,
        },
      });

      // Log link event.
      await tx.userSecurityAuditLog.create({
        data: {
          userId: userWithSameEmail.id,
          ipAddress: requestMeta.ipAddress,
          userAgent: requestMeta.userAgent,
          type: UserSecurityAuditLogType.ACCOUNT_SSO_LINK,
        },
      });

      // If account already exists in an unverified state, remove the password to ensure
      // they cannot sign in since we cannot confirm the password was set by the user.
      if (!userWithSameEmail.emailVerified) {
        await tx.user.update({
          where: {
            id: userWithSameEmail.id,
          },
          data: {
            emailVerified: new Date(),
            password: null,
            // Todo: (RR7) Will need to update the "password" account after the migration.
          },
        });
      }
    });

    if (isStaff) {
      await joinAftergroupWorkspace(userWithSameEmail.id);
    }

    await onAuthorize({ userId: userWithSameEmail.id }, c);

    return c.redirect(redirectPath, 302);
  }

  // Check if signups are disabled for this provider.
  if (!isCustomer && !isSignupEnabledForProvider(clientOptions.id as 'google' | 'microsoft' | 'oidc')) {
    return redirectToSignInError(c, AuthenticationErrorCode.SignupDisabled);
  }

  // Check domain restriction for new SSO users.
  if (!isCustomer && !isEmailDomainAllowedForSignup(email)) {
    return redirectToSignInError(c, AuthenticationErrorCode.SignupDisabled);
  }

  // Reject disposable / throwaway email providers for new SSO users.
  const additionalBlockedDomains = await getEmailBlocklistDomains();

  if (isDisposableEmail(email, additionalBlockedDomains)) {
    return redirectToSignInError(c, AuthenticationErrorCode.SignupDisposableEmail);
  }

  // Handle new user.
  const createdUser = await prisma.$transaction(async (tx) => {
    const user = await tx.user.create({
      data: {
        email: email.toLowerCase(),
        name: name,
        emailVerified: new Date(),
      },
    });

    await tx.account.create({
      data: {
        type: 'oauth',
        provider: clientOptions.id,
        providerAccountId: sub,
        access_token: accessToken,
        expires_at: Math.floor(accessTokenExpiresAt.getTime() / 1000),
        token_type: 'Bearer',
        id_token: idToken,
        userId: user.id,
      },
    });

    return user;
  });

  await onCreateUserHook(createdUser, { skipPersonalOrganisation: isCustomer }).catch((err) => {
    // Todo: (RR7) Add logging.
    console.error(err);
  });

  const adminRuleEngine = new AdminRuleEngine({ requestMetadata: requestMeta });

  await adminRuleEngine.run({
    trigger: 'USER_SIGNED_UP',
    user: createdUser,
    signupMethod: OAUTH_PROVIDER_AUTH_METHODS[clientOptions.id],
  });

  if (isStaff) {
    await joinAftergroupWorkspace(createdUser.id);
  }

  await onAuthorize({ userId: createdUser.id }, c);

  return c.redirect(redirectPath, 302);
};

export const validateOauth = async (options: HandleOAuthCallbackUrlOptions) => {
  const { c, clientOptions } = options;

  // Aftersign: the OIDC client may be public (PKCE without a secret), see IS_OIDC_PUBLIC_CLIENT
  const isPublicClient = clientOptions.id === 'oidc' && IS_OIDC_PUBLIC_CLIENT;

  if (!clientOptions.clientId || (!clientOptions.clientSecret && !isPublicClient)) {
    throw new AppError(AppErrorCode.NOT_SETUP);
  }

  const { token_endpoint } = await getOpenIdConfiguration(clientOptions.wellKnownUrl, {
    requiredScopes: clientOptions.scope,
  });

  const oAuthClient = new OAuth2Client(
    clientOptions.clientId,
    clientOptions.clientSecret || null,
    clientOptions.redirectUrl,
  );

  const code = c.req.query('code');
  const state = c.req.query('state');

  const storedState = deleteCookie(c, `${clientOptions.id}_oauth_state`);
  const storedCodeVerifier = deleteCookie(c, `${clientOptions.id}_code_verifier`);
  const storedRedirectPath = deleteCookie(c, `${clientOptions.id}_redirect_path`) ?? '';

  if (!code || !storedState || state !== storedState || !storedCodeVerifier) {
    throw new AppError(AppErrorCode.INVALID_REQUEST, {
      message: 'Invalid or missing state',
    });
  }

  // eslint-disable-next-line prefer-const
  let [redirectState, redirectPath] = storedRedirectPath.split(' ');

  // The sub-path aware root, e.g. "/" or "/ESign/".
  const defaultRedirectPath = formatPath('/');

  if (redirectState !== storedState || !redirectPath) {
    redirectPath = defaultRedirectPath;
  }

  if (!isValidReturnTo(redirectPath)) {
    redirectPath = defaultRedirectPath;
  }

  redirectPath = normalizeReturnTo(redirectPath) || defaultRedirectPath;

  const tokens = await oAuthClient.validateAuthorizationCode(token_endpoint, code, storedCodeVerifier);

  const accessToken = tokens.accessToken();
  const accessTokenExpiresAt = tokens.accessTokenExpiresAt();
  const idToken = tokens.idToken();

  // eslint-disable-next-line @typescript-eslint/consistent-type-assertions
  const claims = decodeIdToken(tokens.idToken()) as Record<string, unknown>;

  const email = claims.email;
  const name = claims.name;
  const sub = claims.sub;

  if (typeof email !== 'string') {
    throw new AppError(AuthenticationErrorCode.InvalidRequest, {
      message: 'Missing email',
    });
  }

  if (typeof name !== 'string') {
    throw new AppError(AuthenticationErrorCode.InvalidRequest, {
      message: 'Missing name',
    });
  }

  if (typeof sub !== 'string') {
    throw new AppError(AuthenticationErrorCode.InvalidRequest, {
      message: 'Missing sub claim',
    });
  }

  if (claims.email_verified !== true && !clientOptions.bypassEmailVerification) {
    throw new AppError(AuthenticationErrorCode.UnverifiedEmail, {
      message: 'Account email is not verified',
    });
  }

  return {
    email,
    name,
    sub,
    accessToken,
    accessTokenExpiresAt,
    idToken,
    redirectPath,
  };
};
