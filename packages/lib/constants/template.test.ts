import { describe, expect, it } from 'vitest';

import { generateRecipientPlaceholder } from '../utils/templates';
import { isTemplateRecipientEmailPlaceholder } from './template';

describe('isTemplateRecipientEmailPlaceholder', () => {
  it('knows the placeholders we make', () => {
    expect(isTemplateRecipientEmailPlaceholder(generateRecipientPlaceholder(1).email)).toBe(true);
  });

  it('knows the placeholders of older templates', () => {
    expect(isTemplateRecipientEmailPlaceholder('recipient.2@documenso.com')).toBe(true);
  });

  it('does not take a real person for a placeholder', () => {
    expect(isTemplateRecipientEmailPlaceholder('maria@sign.aftergroup.org')).toBe(false);
  });
});
