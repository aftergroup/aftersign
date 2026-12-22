import { describe, expect, it } from 'vitest';

import type { AppSession } from './providers/session';
import { getRefreshedSession } from './refreshed-session';

const buildSession = (userId: number, organisationIds: string[]) =>
  // eslint-disable-next-line @typescript-eslint/consistent-type-assertions
  ({
    session: { id: `session-${userId}` },
    user: { id: userId },
    organisations: organisationIds.map((id) => ({ id })),
  }) as unknown as AppSession;

describe('getRefreshedSession', () => {
  it('keeps the known organisations when the request for them failed', () => {
    const previous = buildSession(1, ['org-a']);
    const { session, user } = buildSession(1, []);

    expect(getRefreshedSession({ previous, session, user, organisations: null }).organisations).toEqual(
      previous.organisations,
    );
  });

  it('uses the new organisations when the request succeeded, even when there are none left', () => {
    const previous = buildSession(1, ['org-a']);
    const { session, user } = buildSession(1, []);

    expect(getRefreshedSession({ previous, session, user, organisations: [] }).organisations).toEqual([]);
  });

  it("never shows another user's organisations", () => {
    const previous = buildSession(1, ['org-a']);
    const { session, user } = buildSession(2, []);

    expect(getRefreshedSession({ previous, session, user, organisations: null }).organisations).toEqual([]);
  });
});
