import { prisma } from '@documenso/prisma';
import { type AftersignSetup, OrganisationMemberInviteStatus, Role } from '@prisma/client';

import { isEmailDomainAllowedForSignup } from '../../constants/auth';
import { AppError, AppErrorCode } from '../../errors/app-error';
import { env } from '../../utils/env';

const LOCK_NAMESPACE = 7212;

let lastLocked: Promise<unknown> = Promise.resolve();

/**
 * One change at a time per customer. The work runs on its own connections: the lock lives in a
 * transaction that is open only to hold it, so a crash frees it.
 *
 * Each holder and each waiter keeps a connection, so within one server they queue here first.
 * Otherwise a burst of calls takes the whole pool and the holder has none left to finish with.
 */
export const withCustomerLock = async <T>(customerId: number, work: () => Promise<T>): Promise<T> => {
  const turn = lastLocked.then(async () => withDatabaseLock(customerId, work));

  lastLocked = turn.catch(() => undefined);

  return await turn;
};

const withDatabaseLock = async <T>(customerId: number, work: () => Promise<T>): Promise<T> => {
  return await prisma.$transaction(
    async (tx) => {
      await tx.$executeRaw`SELECT pg_advisory_xact_lock(${LOCK_NAMESPACE}::int, ${customerId}::int)`;

      return await work();
    },
    {
      maxWait: 20_000,
      timeout: 45_000,
    },
  );
};

/**
 * A venue follows its own subscription. A team the customer made themselves, and the organisation as
 * a whole, stay open while any of the customer's venues is paid for.
 */
export const isStopped = (setups: Pick<AftersignSetup, 'active' | 'teamId'>[], teamId?: number) => {
  const own = teamId === undefined ? undefined : setups.find((setup) => setup.teamId === teamId);

  return own ? !own.active : !setups.some((setup) => setup.active);
};

/** Always at least one, so a sum of zero never reads as "unlimited" where a member limit is shown. */
export const seatsOf = (setups: Pick<AftersignSetup, 'active' | 'seats'>[]) => {
  return Math.max(
    1,
    setups.filter((setup) => setup.active).reduce((sum, setup) => sum + setup.seats, 0),
  );
};

type ReadOnlyScope = {
  teamIds?: number[];
  organisationIds?: string[];
};

/**
 * After a customer stops paying they can open and download everything, but change nothing. People
 * who already got a document can still sign it: they are not part of the subscription.
 */
export const assertNotStopped = async ({ teamIds = [], organisationIds = [] }: ReadOnlyScope) => {
  if (teamIds.length === 0 && organisationIds.length === 0) {
    return;
  }

  const customers = await prisma.aftersignCustomer.findMany({
    where: {
      OR: [
        {
          organisationId: {
            in: organisationIds,
          },
        },
        {
          organisation: {
            teams: {
              some: {
                id: {
                  in: teamIds,
                },
              },
            },
          },
        },
      ],
    },
    select: {
      organisationId: true,
      setups: true,
      organisation: {
        select: {
          teams: {
            where: {
              id: {
                in: teamIds,
              },
            },
            select: {
              id: true,
            },
          },
        },
      },
    },
  });

  const stopped = customers.some(
    ({ organisationId, setups, organisation }) =>
      (organisationIds.includes(organisationId) && isStopped(setups)) ||
      organisation.teams.some((team) => isStopped(setups, team.id)),
  );

  if (stopped) {
    throw new AppError(AppErrorCode.SETUP_STOPPED, {
      message: 'The subscription is stopped. You can open and download documents, but not change anything.',
    });
  }
};

/** Runs the work while no one else can take a seat. For organisations without a subscription it just runs it. */
export const withSeats = async <T>(
  organisationId: string,
  { adding, countInvites }: { adding: number; countInvites: boolean },
  work: () => Promise<T>,
): Promise<T> => {
  const customer = await prisma.aftersignCustomer.findUnique({
    where: {
      organisationId,
    },
    select: {
      id: true,
    },
  });

  if (!customer) {
    return await work();
  }

  return await withCustomerLock(customer.id, async () => {
    const [setups, members, invites] = await Promise.all([
      prisma.aftersignSetup.findMany({
        where: {
          customerId: customer.id,
        },
      }),
      prisma.organisationMember.count({
        where: {
          organisationId,
        },
      }),
      prisma.organisationMemberInvite.count({
        where: {
          organisationId,
          status: OrganisationMemberInviteStatus.PENDING,
        },
      }),
    ]);

    if (adding > 0 && members + (countInvites ? invites : 0) + adding > seatsOf(setups)) {
      throw new AppError(AppErrorCode.LIMIT_EXCEEDED, {
        message: 'All seats are taken. Buy more seats or remove someone first.',
      });
    }

    return await work();
  });
};

/** Someone who may sign in because a customer added or invited them, not because they work with us. */
export const isCustomerPerson = async ({ email, userId }: { email: string; userId?: number }) => {
  const [member, invite] = await Promise.all([
    prisma.organisationMember.findFirst({
      where: {
        OR: [
          {
            userId: userId ?? -1,
          },
          {
            user: {
              email: {
                in: [email, email.toLowerCase()],
              },
            },
          },
        ],
        organisation: {
          aftersignCustomer: {
            isNot: null,
          },
        },
      },
      select: {
        id: true,
      },
    }),
    prisma.organisationMemberInvite.findFirst({
      where: {
        email: {
          in: [email, email.toLowerCase()],
        },
        status: OrganisationMemberInviteStatus.PENDING,
        organisation: {
          aftersignCustomer: {
            isNot: null,
          },
        },
      },
      select: {
        id: true,
      },
    }),
  ]);

  return Boolean(member || invite);
};

const getWorkspaceUrl = () => env('NEXT_PRIVATE_WORKSPACE_ORG_URL') || 'aftergroup';

/**
 * People who left our team keep their place in our workspace, and only the access check holds them
 * back. An invitation from a customer must not open that account again.
 */
export const hasStaffAccount = async (userId: number) => {
  const user = await prisma.user.findFirst({
    where: {
      id: userId,
      OR: [
        {
          roles: {
            has: Role.ADMIN,
          },
        },
        {
          organisationMember: {
            some: {
              organisation: {
                url: getWorkspaceUrl(),
              },
            },
          },
        },
      ],
    },
    select: {
      id: true,
    },
  });

  return user !== null;
};

/**
 * A sign-in finds the account by its permanent id, the portal knows only the email. After someone
 * changed their email the two differ, and what was bought would sit in an account nobody can open.
 */
export const moveCustomerMemberships = async ({ email, toUserId }: { email: string; toUserId: number }) => {
  const unopened = await prisma.user.findFirst({
    where: {
      email: email.toLowerCase(),
      id: {
        not: toUserId,
      },
      password: null,
      accounts: {
        none: {},
      },
    },
    include: {
      organisationMember: {
        where: {
          organisation: {
            aftersignCustomer: {
              isNot: null,
            },
          },
        },
      },
    },
  });

  for (const { id, organisationId } of unopened?.organisationMember ?? []) {
    await prisma.$transaction([
      prisma.organisationMember.deleteMany({
        where: {
          organisationId,
          userId: toUserId,
        },
      }),
      prisma.organisationMember.update({
        where: {
          id,
        },
        data: {
          userId: toUserId,
        },
      }),
      prisma.organisation.updateMany({
        where: {
          id: organisationId,
          ownerUserId: unopened?.id,
        },
        data: {
          ownerUserId: toUserId,
        },
      }),
    ]);
  }
};

/**
 * An organisation made by hand has no seat limit and no subscription, so customers cannot make one.
 * That includes people who were only invited or already left. Everyone else follows the sign-up domains.
 */
export const mayCreateOrganisation = async (userId: number) => {
  const user = await prisma.user.findUniqueOrThrow({
    where: {
      id: userId,
    },
    select: {
      email: true,
      roles: true,
      organisationMember: {
        select: {
          organisation: {
            select: {
              url: true,
              aftersignCustomer: {
                select: {
                  id: true,
                },
              },
            },
          },
        },
      },
    },
  });

  const organisations = user.organisationMember.map((member) => member.organisation);

  if (user.roles.includes(Role.ADMIN) || organisations.some((organisation) => organisation.url === getWorkspaceUrl())) {
    return true;
  }

  if (organisations.some((organisation) => organisation.aftersignCustomer)) {
    return false;
  }

  const emails = [user.email, user.email.toLowerCase()];

  const [invites, setups] = await Promise.all([
    prisma.organisationMemberInvite.count({
      where: {
        email: {
          in: emails,
        },
        organisation: {
          aftersignCustomer: {
            isNot: null,
          },
        },
      },
    }),
    prisma.aftersignSetup.count({
      where: {
        adminEmail: {
          in: emails,
        },
      },
    }),
  ]);

  if (organisations.length === 0 && invites + setups > 0) {
    return false;
  }

  return isEmailDomainAllowedForSignup(user.email);
};

/**
 * Deleting an account deletes the organisations it owns. A customer's organisation belongs to the
 * company, so it goes to another admin first, and stays put when there is none.
 */
export const handOverCustomerOrganisations = async (userId: number) => {
  const owned = await prisma.organisation.findMany({
    where: {
      ownerUserId: userId,
      aftersignCustomer: {
        isNot: null,
      },
    },
    select: {
      id: true,
      members: {
        where: {
          userId: {
            not: userId,
          },
          user: {
            disabled: false,
          },
          organisationGroupMembers: {
            some: {
              group: {
                type: 'INTERNAL_ORGANISATION',
                organisationRole: 'ADMIN',
              },
            },
          },
        },
        orderBy: {
          createdAt: 'asc',
        },
        select: {
          userId: true,
        },
      },
    },
  });

  if (owned.some((organisation) => organisation.members.length === 0)) {
    throw new AppError(AppErrorCode.INVALID_REQUEST, {
      message: 'You are the only admin of a company with a subscription. Make someone else an admin first.',
    });
  }

  for (const organisation of owned) {
    await prisma.organisation.update({
      where: {
        id: organisation.id,
      },
      data: {
        ownerUserId: organisation.members[0].userId,
      },
    });
  }
};
