import { assertNotStopped } from '@documenso/lib/server-only/aftersign/customer-access';
import { z } from 'zod';

/**
 * Mutations a stopped customer may still run: they only read, only touch the person's own account,
 * or only take access away.
 */
const ALLOWED_WHEN_STOPPED = new Set([
  'document.getMany',
  'document.downloadCertificate',
  'document.auditLog.download',
  'envelope.getMany',
  'template.getMany',
  'organisation.create',
  'organisation.leave',
  'organisation.member.delete',
  'organisation.member.deleteMany',
  'organisation.member.invite.deleteMany',
  'team.member.delete',
  'apiToken.delete',
]);

const isOwnAccount = (path: string) => {
  // The picture may also be the one of a team or an organisation.
  return path.startsWith('auth.') || (path.startsWith('profile.') && path !== 'profile.setProfileImage');
};

const ZScopeSchema = z.object({
  teamId: z.number().optional().catch(undefined),
  organisationId: z.string().optional().catch(undefined),
});

const parseScope = (input: unknown) => ZScopeSchema.catch({}).parse(input);

const parseJson = (value: unknown): unknown => {
  try {
    return JSON.parse(String(value));
  } catch {
    return null;
  }
};

type AssertMutationAllowedOptions = {
  path: string;
  teamId?: number;
  getRawInput: () => Promise<unknown>;
};

/**
 * Routes find their team in the request context or in `teamId`, and their organisation in
 * `organisationId`. A route that takes neither has to call `assertNotStopped` itself.
 */
export const assertMutationAllowed = async ({ path, teamId, getRawInput }: AssertMutationAllowedOptions) => {
  if (ALLOWED_WHEN_STOPPED.has(path) || isOwnAccount(path)) {
    return;
  }

  const rawInput = await getRawInput();
  const input = parseScope(rawInput instanceof FormData ? parseJson(rawInput.get('payload')) : rawInput);

  await assertNotStopped({
    teamIds: [teamId, input.teamId].filter((id): id is number => id !== undefined && id > 0),
    organisationIds: input.organisationId ? [input.organisationId] : [],
  });
};
