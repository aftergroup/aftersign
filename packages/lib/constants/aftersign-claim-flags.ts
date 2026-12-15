import type { MessageDescriptor } from '@lingui/core';
import { msg } from '@lingui/core/macro';

import type { TClaimFlags } from '../types/subscription';

/**
 * Translatable names for the plan feature flags. Upstream keeps plain English strings in
 * SUBSCRIPTION_CLAIM_FEATURE_FLAGS; a flag missing here falls back to that string.
 */
export const AFTERSIGN_CLAIM_FLAG_LABELS: Partial<Record<keyof TClaimFlags, MessageDescriptor>> = {
  unlimitedDocuments: msg`Unlimited documents`,
  allowCustomBranding: msg`Custom branding`,
  hidePoweredBy: msg`Hide the "Powered by" line`,
  emailDomains: msg`Email domains`,
  embedAuthoring: msg`Embedded document editor`,
  embedSigning: msg`Embedded signing`,
  embedAuthoringWhiteLabel: msg`Embedded editor without our brand`,
  embedSigningWhiteLabel: msg`Embedded signing without our brand`,
  cfr21: msg`21 CFR Part 11`,
  hipaa: msg`HIPAA`,
  authenticationPortal: msg`Authentication portal`,
  allowLegacyEnvelopes: msg`Old document format`,
  signingReminders: msg`Signing reminders`,
  cscQesSigning: msg`Signing with a qualified certificate (CSC)`,
  disableEmails: msg`Turn off emails`,
};
