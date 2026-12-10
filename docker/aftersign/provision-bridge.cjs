// Aftersign: registers the aftersign-bridge service (aftersign-mcp.aftergroup.org) with this instance.
// Run inside the aftersign container so the values come straight from OpenBao and are never printed:
//
//   docker exec <aftersign container> node /app/aftersign/bao-env.mjs --exec node /app/aftersign/provision-bridge.cjs
//
// It stores the SHA-512 hash of BRIDGE_API_TOKEN as an API token (same hashing as upstream create-api-token)
// and points one webhook at the bridge with BRIDGE_WEBHOOK_SECRET. Safe to run again: both are upserts.
const crypto = require('node:crypto');
const { PrismaClient } = require('@prisma/client');

const E = process.env;
const OWNER_EMAIL = E.BRIDGE_OWNER_EMAIL || 'sign@aftergroup.org';
const WEBHOOK_URL = E.BRIDGE_WEBHOOK_URL || 'https://aftersign-mcp.aftergroup.org/webhooks/aftersign';
const TOKEN_NAME = 'aftersign-bridge';
const EVENTS = [
  'DOCUMENT_CREATED',
  'DOCUMENT_SENT',
  'DOCUMENT_OPENED',
  'DOCUMENT_SIGNED',
  'DOCUMENT_RECIPIENT_COMPLETED',
  'DOCUMENT_COMPLETED',
  'DOCUMENT_REJECTED',
  'DOCUMENT_CANCELLED',
  'RECIPIENT_EXPIRED',
];

const main = async () => {
  if (!E.BRIDGE_API_TOKEN || !E.BRIDGE_WEBHOOK_SECRET) {
    throw new Error('BRIDGE_API_TOKEN and BRIDGE_WEBHOOK_SECRET must be loaded (BAO_ENV_MAP)');
  }
  const prisma = new PrismaClient({ datasourceUrl: E.NEXT_PRIVATE_DATABASE_URL });
  try {
    const user = await prisma.user.findUniqueOrThrow({ where: { email: OWNER_EMAIL } });
    const member = await prisma.organisationMember.findFirstOrThrow({ where: { userId: user.id } });
    const team = await prisma.team.findFirstOrThrow({ where: { organisationId: member.organisationId } });

    const hash = crypto.createHash('sha512').update(E.BRIDGE_API_TOKEN).digest('hex');
    // One bridge token per team: drop older ones with the same name, keep this one.
    await prisma.apiToken.deleteMany({ where: { teamId: team.id, name: TOKEN_NAME, NOT: { token: hash } } });
    const existing = await prisma.apiToken.findUnique({ where: { token: hash } });
    if (!existing) {
      await prisma.apiToken.create({ data: { name: TOKEN_NAME, token: hash, userId: user.id, teamId: team.id } });
    }

    const hook = await prisma.webhook.findFirst({ where: { teamId: team.id, webhookUrl: WEBHOOK_URL } });
    const data = { eventTriggers: EVENTS, secret: E.BRIDGE_WEBHOOK_SECRET, enabled: true, version: 1 };
    if (hook) {
      await prisma.webhook.update({ where: { id: hook.id }, data });
    } else {
      await prisma.webhook.create({ data: { ...data, webhookUrl: WEBHOOK_URL, userId: user.id, teamId: team.id } });
    }

    console.log(
      `bridge registered: team ${team.id} (${team.url}), api token ${existing ? 'kept' : 'created'}, webhook ${hook ? 'updated' : 'created'} → ${WEBHOOK_URL}`,
    );
  } finally {
    await prisma.$disconnect();
  }
};

main().catch((err) => {
  console.error('provision-bridge failed:', err.message);
  process.exit(1);
});
