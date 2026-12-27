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

  // Schemas of individual forms and dialogs
  'Emails must be unique': msg`Emails must be unique`,
  'Title is required': msg`Title is required`,
  'Description is required': msg`Description is required`,
  'Token is required': msg`Token is required`,
  'Token must be 6 characters long': msg`Token must be 6 characters long`,
  'Token must at least 4 characters long': msg`Token must at least 4 characters long`,
  'Token must be at most 10 characters long': msg`Token must be at most 10 characters long`,
  'Password is required': msg`Password is required`,
  'Password must be at most 72 characters long': msg`Password must be at most 72 characters long`,
  'Name is required': msg`Name is required`,
  'Label is required': msg`Label is required`,
  'A reason is required': msg`A reason is required`,
  'At least one signer is required': msg`At least one signer is required`,
  'Timezone is required': msg`Timezone is required`,
  'Subject is required': msg`Subject is required`,
  'Message must be at least 10 characters': msg`Message must be at least 10 characters`,
  'There cannot be more than one checked option': msg`There cannot be more than one checked option`,
  'Minimum value cannot be greater than maximum value': msg`Minimum value cannot be greater than maximum value`,
  'A read-only field must have a value greater than 0': msg`A read-only field must have a value greater than 0`,
  'A read-only field must have text': msg`A read-only field must have text`,
  'You need to specify both the validation rule and the number of options': msg`You need to specify both the validation rule and the number of options`,
  'Signers must have unique names': msg`Signers must have unique names`,
  'Please enter a valid URL, make sure you include http:// or https:// part of the url.': msg`Please enter a valid URL, make sure you include http:// or https:// part of the url.`,
  'Invalid domain name': msg`Invalid domain name`,
  "Title can't be empty": msg`Title can't be empty`,
  "Passwords don't match": msg`Passwords don't match`,

  'Title cannot be longer than 50 characters': msg`Title cannot be longer than 50 characters`,
  'Description cannot be longer than 256 characters': msg`Description cannot be longer than 256 characters`,

  // zod defaults
  Required: msg`Required`,
  'Invalid email': msg`Invalid email`,
  'Invalid url': msg`Invalid URL`,
};

export const getValidationMessage = (message: string): MessageDescriptor | undefined => VALIDATION_MESSAGES[message];
