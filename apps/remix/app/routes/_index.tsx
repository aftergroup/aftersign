import { extractCookieFromHeaders } from '@documenso/auth/server/lib/utils/cookies';
import { getOptionalSession } from '@documenso/auth/server/lib/utils/get-session';
import {
  IS_GOOGLE_SSO_ENABLED,
  IS_MICROSOFT_SSO_ENABLED,
  isSigninEnabledForProvider,
  OIDC_PROVIDER_LABEL,
} from '@documenso/lib/constants/auth';
import { PREFERRED_TEAM_URL_COOKIE } from '@documenso/lib/constants/cookies';
import { getTeams } from '@documenso/lib/server-only/team/get-teams';
import { formatDocumentsPath } from '@documenso/lib/utils/teams';
import { ZTeamUrlSchema } from '@documenso/trpc/server/team-router/schema';
import { useLingui } from '@lingui/react';
import { redirect } from 'react-router';

import { LANDING_COPY, landingLang } from '~/components/aftersign/landing/copy';
import landingStylesheet from '~/components/aftersign/landing/landing.css?url';
import { LandingPage } from '~/components/aftersign/landing/landing-page';
import { SignInForm } from '~/components/forms/signin';

import type { Route } from './+types/_index';

export const links: Route.LinksFunction = () => [
  { rel: 'stylesheet', href: landingStylesheet },
  { rel: 'preload', as: 'image', href: '/landing/aftergroup-mark.png' },
];

// Aftersign: the signed-out root is the product's front door, with the sign-in form in the hero.
export function meta({ matches }: Route.MetaArgs) {
  const lang =
    matches[0]?.data && typeof matches[0].data === 'object' && 'lang' in matches[0].data ? matches[0].data.lang : 'bg';
  const copy = LANDING_COPY[landingLang(typeof lang === 'string' ? lang : 'bg')];

  return [
    { title: copy.meta.title },
    { name: 'description', content: copy.meta.description },
    { property: 'og:title', content: copy.meta.title },
    { property: 'og:description', content: copy.meta.description },
  ];
}

export async function loader({ request }: Route.LoaderArgs) {
  const session = await getOptionalSession(request);

  // Embed sessions are rejected by the authenticated tree, so treat them as signed out here.
  if (session.isAuthenticated && !session.session.isEmbed) {
    const teamUrlCookie = extractCookieFromHeaders(PREFERRED_TEAM_URL_COOKIE, request.headers);

    // const referrer = request.headers.get('referer');
    // let isReferrerFromTeamUrl = false;

    // if (referrer) {
    //   const referrerUrl = new URL(referrer);

    //   if (referrerUrl.pathname.startsWith('/t/')) {
    //     isReferrerFromTeamUrl = true;
    //   }
    // }

    const preferredTeamUrl =
      teamUrlCookie && ZTeamUrlSchema.safeParse(teamUrlCookie).success ? teamUrlCookie : undefined;

    // // Early return for no preferred team.
    // if (!preferredTeamUrl || isReferrerFromTeamUrl) {
    //   throw redirect('/inbox');
    // }

    const teams = await getTeams({ userId: session.user.id });

    let currentTeam = teams.find((team) => team.url === preferredTeamUrl);

    if (!currentTeam && teams.length === 1) {
      currentTeam = teams[0];
    }

    if (!currentTeam) {
      throw redirect('/inbox');
    }

    throw redirect(formatDocumentsPath(currentTeam.url));
  }

  // The landing never auto-redirects to the identity provider, unlike /signin, so visitors can read it first.
  return {
    isEmailPasswordSigninEnabled: isSigninEnabledForProvider('email'),
    isGoogleSSOEnabled: IS_GOOGLE_SSO_ENABLED && isSigninEnabledForProvider('google'),
    isMicrosoftSSOEnabled: IS_MICROSOFT_SSO_ENABLED && isSigninEnabledForProvider('microsoft'),
    // People sign in here with their email and password; other providers stay on /signin.
    isOIDCSSOEnabled: false,
    oidcProviderLabel: OIDC_PROVIDER_LABEL,
  };
}

export default function Landing({ loaderData }: Route.ComponentProps) {
  const { i18n } = useLingui();
  const lang = landingLang(i18n.locale);

  return <LandingPage copy={LANDING_COPY[lang]} lang={lang} signIn={<SignInForm {...loaderData} />} />;
}
