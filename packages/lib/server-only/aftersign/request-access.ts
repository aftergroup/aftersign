import { mailer } from '@documenso/email/mailer';
import { z } from 'zod';

import { AFTERSIGN_SUPPORT_EMAIL } from '../../constants/aftersign';
import { env } from '../../utils/env';
import { zEmail } from '../../utils/zod';

export const ZAccessRequestSchema = z.object({
  name: z.string().trim().min(2).max(120),
  company: z.string().trim().min(2).max(160),
  email: zEmail(),
  phone: z.string().trim().max(40).optional().default(''),
  message: z.string().trim().max(2000).optional().default(''),
  source: z.enum(['landing', 'signin', 'signin-denied', 'signup', 'signup-denied']).catch('landing'),
  lang: z.enum(['bg', 'en']).catch('bg'),
});

export type TAccessRequest = z.infer<typeof ZAccessRequestSchema>;

const SOURCE_LABELS: Record<TAccessRequest['source'], string> = {
  landing: 'front page',
  signin: 'sign-in page',
  'signin-denied': 'sign-in refused by the access check',
  signup: 'sign-up page',
  'signup-denied': 'sign-up refused (email domain not allowed)',
};

const escapeHtml = (value: string) =>
  value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

/**
 * Aftersign: emails a request for access to the Aftersign team. Access is only for Aftergroup clients,
 * so someone at Aftergroup decides and then ticks Aftersign for the person in the Users table.
 */
export const sendAccessRequest = async (request: TAccessRequest & { ipAddress?: string | null }) => {
  const rows: [string, string][] = [
    ['Name', request.name],
    ['Company', request.company],
    ['Email', request.email],
    ['Phone', request.phone || '–'],
    ['Message', request.message || '–'],
    ['Where', SOURCE_LABELS[request.source]],
    ['Language', request.lang],
    ['IP address', request.ipAddress ?? 'unknown'],
  ];

  const text = rows.map(([label, value]) => `${label}: ${value}`).join('\n');
  const html = `<p>New request for access to Aftersign.</p><table cellpadding="4">${rows
    .map(
      ([label, value]) =>
        `<tr><th align="left" valign="top">${label}</th><td style="white-space:pre-wrap">${escapeHtml(value)}</td></tr>`,
    )
    .join('')}</table>`;

  await mailer.sendMail({
    to: { address: AFTERSIGN_SUPPORT_EMAIL, name: 'Aftersign' },
    from: {
      name: env('NEXT_PRIVATE_SMTP_FROM_NAME') || 'Aftersign',
      address: env('NEXT_PRIVATE_SMTP_FROM_ADDRESS') || 'noreply@documenso.com',
    },
    replyTo: { address: request.email, name: request.name },
    subject: `Aftersign access request: ${request.name} (${request.company})`,
    text,
    html,
  });
};
