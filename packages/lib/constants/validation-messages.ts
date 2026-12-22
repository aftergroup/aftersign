import type { MessageDescriptor } from '@lingui/core';
import { msg } from '@lingui/core/macro';

/**
 * Translations for the plain English messages of schemas shared with the API.
 *
 * The API answers with these messages as they are, so the schemas can't hold translation IDs. The
 * forms look them up here instead.
 */
const VALIDATION_MESSAGES: Record<string, MessageDescriptor> = {
  // zEmail
  'Invalid email address': msg`Invalid email address`,

  // ZCurrentPasswordSchema and ZPasswordSchema
  'Must be at least 6 characters in length': msg`Must be at least 6 characters in length`,
  'Must be at least 8 characters in length': msg`Must be at least 8 characters in length`,
  'Cannot be more than 72 characters in length': msg`Cannot be more than 72 characters in length`,
  'One uppercase character': msg`One uppercase character`,
  'One lowercase character': msg`One lowercase character`,
  'One number': msg`One number`,
  'One special character is required': msg`One special character is required`,
  'Passwords do not match': msg`Passwords do not match`,

  // ZNameSchema
  'Please enter a valid name.': msg`Please enter a valid name.`,
  'Name cannot be more than 100 characters.': msg`Name cannot be more than 100 characters.`,
  'Name cannot contain URLs.': msg`Name cannot contain URLs.`,
  'Name contains invalid characters.': msg`Name contains invalid characters.`,
};

export const getValidationMessage = (message: string): MessageDescriptor | undefined => VALIDATION_MESSAGES[message];
