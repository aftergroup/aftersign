import { ReadStatus, RecipientRole, SigningStatus } from '@prisma/client';
import { describe, expect, it } from 'vitest';

import {
  isAssistantLastSigner,
  isRecipientEmailUndelivered,
  normalizeRecipientSigningOrders,
  sortRecipientsForSigningOrder,
} from './recipients';

describe('recipient signing order helpers', () => {
  it('sorts CC recipients after ordered active recipients', () => {
    const recipients = [
      { id: 1, role: RecipientRole.CC, signingOrder: 1 },
      { id: 2, role: RecipientRole.SIGNER, signingOrder: 2 },
      { id: 3, role: RecipientRole.APPROVER, signingOrder: 1 },
    ];

    expect(sortRecipientsForSigningOrder(recipients).map((recipient) => recipient.id)).toEqual([3, 2, 1]);
  });

  it('keeps original order when recipients have the same signing order', () => {
    const recipients = [
      { id: 2, role: RecipientRole.SIGNER, signingOrder: 1 },
      { id: 1, role: RecipientRole.APPROVER, signingOrder: 1 },
    ];

    expect(sortRecipientsForSigningOrder(recipients).map((recipient) => recipient.id)).toEqual([2, 1]);
  });

  it('sorts recipients without a signing order after numbered ones, by id', () => {
    const recipients = [
      { id: 3, role: RecipientRole.SIGNER, signingOrder: null },
      { id: 4, role: RecipientRole.CC, signingOrder: null },
      { id: 2, role: RecipientRole.SIGNER, signingOrder: null },
      { id: 5, role: RecipientRole.SIGNER, signingOrder: 9 },
    ];

    expect(sortRecipientsForSigningOrder(recipients).map((recipient) => recipient.id)).toEqual([5, 2, 3, 4]);
  });

  it('treats an unordered assistant as last only when no unordered recipient has a higher id', () => {
    expect(
      isAssistantLastSigner([
        { id: 2, role: RecipientRole.ASSISTANT, signingOrder: null },
        { id: 1, role: RecipientRole.SIGNER, signingOrder: null },
        { id: 3, role: RecipientRole.SIGNER, signingOrder: 1 },
      ]),
    ).toBe(true);

    expect(
      isAssistantLastSigner([
        { id: 1, role: RecipientRole.ASSISTANT, signingOrder: null },
        { id: 2, role: RecipientRole.SIGNER, signingOrder: null },
      ]),
    ).toBe(false);
  });

  it('sorts and normalizes active recipient signing order and removes it from CC recipients', () => {
    const recipients = [
      { id: 1, role: RecipientRole.CC, signingOrder: 1 },
      { id: 2, role: RecipientRole.SIGNER, signingOrder: 4 },
      { id: 3, role: RecipientRole.APPROVER, signingOrder: 2 },
    ];

    expect(normalizeRecipientSigningOrders(sortRecipientsForSigningOrder(recipients))).toEqual([
      { id: 3, role: RecipientRole.APPROVER, signingOrder: 1 },
      { id: 2, role: RecipientRole.SIGNER, signingOrder: 2 },
      { id: 1, role: RecipientRole.CC, signingOrder: undefined },
    ]);
  });

  it('preserves caller order while normalizing signing order', () => {
    const recipients = [
      { id: 2, role: RecipientRole.ASSISTANT, signingOrder: 2 },
      { id: 1, role: RecipientRole.SIGNER, signingOrder: 1 },
      { id: 3, role: RecipientRole.CC, signingOrder: 1 },
    ];

    expect(normalizeRecipientSigningOrders(recipients)).toEqual([
      { id: 2, role: RecipientRole.ASSISTANT, signingOrder: 1 },
      { id: 1, role: RecipientRole.SIGNER, signingOrder: 2 },
      { id: 3, role: RecipientRole.CC, signingOrder: undefined },
    ]);
  });

  it('detects an assistant anywhere in the last signing step (groups)', () => {
    expect(
      isAssistantLastSigner([
        { role: RecipientRole.SIGNER, signingOrder: 1 },
        { role: RecipientRole.ASSISTANT, signingOrder: 2 },
        { role: RecipientRole.SIGNER, signingOrder: 2 },
      ]),
    ).toBe(true);

    expect(
      isAssistantLastSigner([
        { role: RecipientRole.ASSISTANT, signingOrder: 1 },
        { role: RecipientRole.SIGNER, signingOrder: 1 },
        { role: RecipientRole.SIGNER, signingOrder: 2 },
      ]),
    ).toBe(false);
  });

  it('checks whether the last non-CC recipient is an assistant', () => {
    expect(
      isAssistantLastSigner([
        { role: RecipientRole.SIGNER },
        { role: RecipientRole.ASSISTANT },
        { role: RecipientRole.CC },
      ]),
    ).toBe(true);

    expect(
      isAssistantLastSigner([
        { role: RecipientRole.ASSISTANT },
        { role: RecipientRole.SIGNER },
        { role: RecipientRole.CC },
      ]),
    ).toBe(false);
  });
});

describe('isRecipientEmailUndelivered', () => {
  const recipient = {
    emailFailedAt: new Date(),
    signingStatus: SigningStatus.NOT_SIGNED,
    readStatus: ReadStatus.NOT_OPENED,
  };

  it('is true after a refused email', () => {
    expect(isRecipientEmailUndelivered(recipient)).toBe(true);
  });

  it('is false when no email was refused', () => {
    expect(isRecipientEmailUndelivered({ ...recipient, emailFailedAt: null })).toBe(false);
  });

  it('is false once the recipient opened or signed the document anyway', () => {
    expect(isRecipientEmailUndelivered({ ...recipient, readStatus: ReadStatus.OPENED })).toBe(false);
    expect(isRecipientEmailUndelivered({ ...recipient, signingStatus: SigningStatus.SIGNED })).toBe(false);
  });
});
