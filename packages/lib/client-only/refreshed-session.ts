import type { AppSession } from './providers/session';

type RefreshedSessionOptions = {
  previous: AppSession | null;
  session: AppSession['session'];
  user: AppSession['user'];

  /** `null` when the organisations could not be loaded. */
  organisations: AppSession['organisations'] | null;
};

/**
 * Works out the session to show after a background refresh.
 *
 * A failed organisation request (rate limit, server error, lost connection) says nothing about
 * which teams the user has, so the known ones are kept until a later refresh succeeds. Replacing
 * them with an empty list would turn every team page into "Team not found".
 */
export const getRefreshedSession = ({
  previous,
  session,
  user,
  organisations,
}: RefreshedSessionOptions): AppSession => {
  if (organisations) {
    return { session, user, organisations };
  }

  const isSameUser = previous?.user.id === user.id;

  return { session, user, organisations: isSameUser ? previous.organisations : [] };
};
