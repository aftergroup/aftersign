import { randomBytes } from 'node:crypto';
import { prisma } from '@documenso/prisma';
import {
  OrganisationGroupType,
  OrganisationMemberInviteStatus,
  OrganisationMemberRole,
  OrganisationType,
  type User,
} from '@prisma/client';
import { z } from 'zod';

import { NEXT_PUBLIC_WEBAPP_URL } from '../../constants/app';
import { AppError, AppErrorCode } from '../../errors/app-error';
import { INTERNAL_CLAIM_ID } from '../../types/subscription';
import { generateDatabaseId } from '../../universal/id';
import { addUserToOrganisation } from '../organisation/accept-organisation-invitation';
import { createOrganisation } from '../organisation/create-organisation';
import { getSubscriptionClaim } from '../subscription/get-subscription-claim';
import { createTeam } from '../team/create-team';
import { seatsOf, withCustomerLock } from './customer-access';

const ZId = z.number().int().positive().max(2_147_483_647);

export const ZCustomerSetupSchema = z.object({
  app: z.literal('aftersign'),
  status: z.enum(['active', 'stopped']),
  customer: z.object({
    id: ZId,
    name: z.string().trim().max(200),
  }),
  venue: z.object({
    id: ZId,
    name: z.string().trim().max(200),
  }),
  admin: z.object({
    email: z.string().trim().toLowerCase(),
    name: z.string().trim().max(200),
  }),
  seats: z.number().int().min(0).max(100_000),
});

export type TCustomerSetup = z.infer<typeof ZCustomerSetupSchema>;

export type CustomerSetupResult = {
  app: boolean;
  signin: boolean;
  tenant?: string;
  url?: string;
};

/**
 * Makes a bought venue be what the customer portal says it is. Safe to repeat: it creates what is
 * missing, and never undoes what the customer changed since, such as a name, a role or a removed person.
 */
export const applyCustomerSetup = async (id: number, wanted: TCustomerSetup): Promise<CustomerSetupResult> => {
  return await withCustomerLock(wanted.customer.id, async () => {
    const setup = await prisma.aftersignSetup.findUnique({
      where: {
        id,
      },
    });

    if (setup && setup.customerId !== wanted.customer.id) {
      throw new AppError(AppErrorCode.ALREADY_EXISTS, {
        message: `Setup ${id} belongs to another customer`,
        statusCode: 409,
      });
    }

    if (wanted.status === 'stopped') {
      if (!setup) {
        return { app: false, signin: false };
      }

      await prisma.aftersignSetup.update({
        where: {
          id,
        },
        data: {
          active: false,
        },
      });

      await syncSeats(wanted.customer.id);

      return await describe(id);
    }

    if (!z.string().email().safeParse(wanted.admin.email).success) {
      throw new AppError(AppErrorCode.INVALID_BODY, {
        message: 'admin.email is not an email address',
        statusCode: 400,
      });
    }

    const organisationId = await findOrCreateOrganisation(wanted);

    if (setup?.adminEmail !== wanted.admin.email) {
      await ensureAdmin(organisationId, id, wanted, setup?.adminEmail);
    }

    const state = {
      active: true,
      seats: wanted.seats,
      adminEmail: wanted.admin.email,
    };

    if (setup) {
      await prisma.aftersignSetup.update({
        where: {
          id,
        },
        data: state,
      });
    } else {
      await prisma.aftersignSetup.create({
        data: {
          id,
          customerId: wanted.customer.id,
          teamId: await findOrCreateTeam(organisationId, wanted),
          ...state,
        },
      });
    }

    await syncSeats(wanted.customer.id);

    return await describe(id);
  });
};

const findOrCreateOrganisation = async ({ customer, admin }: TCustomerSetup) => {
  const existing = await prisma.aftersignCustomer.findUnique({
    where: {
      id: customer.id,
    },
  });

  if (existing) {
    return existing.organisationId;
  }

  const owner = await findOrCreateUser(admin);
  const claim = await getSubscriptionClaim(INTERNAL_CLAIM_ID.FREE);

  const organisation = await createOrganisation({
    aftersignCustomerId: customer.id,
    userId: owner.id,
    name: customer.name || admin.name || admin.email,
    type: OrganisationType.ORGANISATION,
    claim: {
      ...claim,
      teamCount: 0,
      flags: {
        ...claim.flags,
        unlimitedDocuments: true,
      },
    },
  });

  return organisation.id;
};

/** No password and no confirmed email: the account opens only through an After account with this email. */
const findOrCreateUser = async ({ email, name }: TCustomerSetup['admin']) => {
  return (
    (await findUser(email)) ??
    (await prisma.user.create({
      data: {
        email,
        name: name || null,
      },
    }))
  );
};

/** Old accounts can hold capital letters. Prisma's own case-insensitive match reads "_" as "any letter". */
const findUser = async (email: string) => {
  const users = await prisma.user.findMany({
    where: {
      email: {
        equals: email,
        mode: 'insensitive',
      },
    },
    include: {
      _count: {
        select: {
          accounts: true,
        },
      },
    },
  });

  const matches = users.filter((user) => user.email.toLowerCase() === email);

  return matches.find((user) => user._count.accounts > 0) ?? matches.at(0) ?? null;
};

const ensureAdmin = async (
  organisationId: string,
  setupId: number,
  { admin, customer, seats }: TCustomerSetup,
  previousEmail?: string,
) => {
  const user = await findOrCreateUser(admin);

  await addAsAdmin(organisationId, user);

  const previous = previousEmail ? await findUser(previousEmail) : null;

  if (!previous || previous.id === user.id) {
    return;
  }

  const others = await prisma.aftersignSetup.findMany({
    where: {
      customerId: customer.id,
      id: {
        not: setupId,
      },
      active: true,
    },
  });

  if (others.some((other) => other.adminEmail === previousEmail)) {
    return;
  }

  // An owner cannot be removed, so without this the former admin would stay for good.
  await prisma.organisation.updateMany({
    where: {
      id: organisationId,
      ownerUserId: previous.id,
    },
    data: {
      ownerUserId: user.id,
    },
  });

  const members = await prisma.organisationMember.count({
    where: {
      organisationId,
    },
  });

  // With a free seat the former admin stays, and the customer decides. Without one the new admin takes theirs.
  if (members > seatsOf([...others, { active: true, seats }])) {
    await removeMember(organisationId, previous.id, user.id);
  }
};

/** Their documents belong to the company, so they go to the person who takes over. */
const removeMember = async (organisationId: string, userId: number, successorId: number) => {
  await prisma.$transaction([
    prisma.envelope.updateMany({
      where: {
        userId,
        team: {
          organisationId,
        },
      },
      data: {
        userId: successorId,
      },
    }),
    prisma.organisationMember.deleteMany({
      where: {
        organisationId,
        userId,
        organisation: {
          ownerUserId: {
            not: userId,
          },
        },
      },
    }),
  ]);
};

const addAsAdmin = async (organisationId: string, user: Pick<User, 'id' | 'email'>) => {
  const groups = await prisma.organisationGroup.findMany({
    where: {
      organisationId,
      type: OrganisationGroupType.INTERNAL_ORGANISATION,
    },
  });

  const member = await prisma.organisationMember.findUnique({
    where: {
      userId_organisationId: {
        userId: user.id,
        organisationId,
      },
    },
  });

  if (!member) {
    await addUserToOrganisation({
      userId: user.id,
      organisationId,
      organisationGroups: groups,
      organisationMemberRole: OrganisationMemberRole.ADMIN,
      bypassEmail: true,
    });

    await prisma.organisationMemberInvite.updateMany({
      where: {
        organisationId,
        email: user.email,
        status: OrganisationMemberInviteStatus.PENDING,
      },
      data: {
        status: OrganisationMemberInviteStatus.ACCEPTED,
      },
    });

    return;
  }

  const adminGroup = groups.find((group) => group.organisationRole === OrganisationMemberRole.ADMIN);

  if (!adminGroup) {
    throw new AppError(AppErrorCode.UNKNOWN_ERROR, {
      message: 'Admin group not found',
    });
  }

  await prisma.$transaction([
    prisma.organisationGroupMember.deleteMany({
      where: {
        organisationMemberId: member.id,
        groupId: {
          in: groups.map((group) => group.id),
        },
      },
    }),
    prisma.organisationGroupMember.create({
      data: {
        id: generateDatabaseId('group_member'),
        organisationMemberId: member.id,
        groupId: adminGroup.id,
      },
    }),
  ]);
};

const findOrCreateTeam = async (organisationId: string, { venue, customer }: TCustomerSetup) => {
  const { ownerUserId } = await prisma.organisation.findUniqueOrThrow({
    where: {
      id: organisationId,
    },
    select: {
      ownerUserId: true,
    },
  });

  const url = `place-${venue.id}`;

  const taken = await prisma.team.findUnique({
    where: {
      url,
    },
    include: {
      aftersignSetup: true,
    },
  });

  // Left behind by a call that broke off right after making the team.
  if (taken && taken.organisationId === organisationId && !taken.aftersignSetup) {
    return taken.id;
  }

  // Anyone may give their own team this address, so a taken one is never a reason to use that team.
  const teamUrl = taken ? `${url}-${randomBytes(4).toString('hex')}` : url;

  await createTeam({
    userId: ownerUserId,
    organisationId,
    teamName: venue.name || customer.name || url,
    teamUrl,
    inheritMembers: true,
    bypassAdminRules: true,
  });

  const team = await prisma.team.findUniqueOrThrow({
    where: {
      url: teamUrl,
    },
    select: {
      id: true,
    },
  });

  return team.id;
};

const syncSeats = async (customerId: number) => {
  const { organisationId, setups } = await prisma.aftersignCustomer.findUniqueOrThrow({
    where: {
      id: customerId,
    },
    include: {
      setups: true,
    },
  });

  await prisma.organisationClaim.updateMany({
    where: {
      organisation: {
        id: organisationId,
      },
    },
    data: {
      memberCount: seatsOf(setups),
    },
  });
};

const describe = async (id: number): Promise<CustomerSetupResult> => {
  const setup = await prisma.aftersignSetup.findUniqueOrThrow({
    where: {
      id,
    },
    include: {
      team: true,
      customer: {
        include: {
          organisation: true,
        },
      },
    },
  });

  // Not necessarily the admin the portal named: the customer may have put someone else in charge since.
  const admins = await prisma.organisationMember.count({
    where: {
      organisationId: setup.customer.organisationId,
      user: {
        disabled: false,
      },
      organisationGroupMembers: {
        some: {
          group: {
            type: OrganisationGroupType.INTERNAL_ORGANISATION,
            organisationRole: OrganisationMemberRole.ADMIN,
          },
        },
      },
    },
  });

  const path = setup.team ? `/t/${setup.team.url}/documents` : `/o/${setup.customer.organisation.url}`;

  return {
    app: true,
    signin: admins > 0,
    tenant: setup.customer.organisationId,
    url: `${NEXT_PUBLIC_WEBAPP_URL()}${path}`,
  };
};
