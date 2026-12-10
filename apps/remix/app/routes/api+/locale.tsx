import { APP_I18N_OPTIONS } from '@documenso/lib/constants/i18n';
import type { ActionFunctionArgs } from 'react-router';

import { langChosenCookie, langCookie } from '~/storage/lang-cookie.server';

export const action = async ({ request }: ActionFunctionArgs) => {
  const formData = await request.formData();
  const lang = formData.get('lang') || '';

  if (!APP_I18N_OPTIONS.supportedLangs.find((l) => l === lang)) {
    throw new Response('Unsupported language', { status: 400 });
  }

  const headers = new Headers();
  headers.append('Set-Cookie', await langCookie.serialize(lang));

  // Aftersign: a language picked by hand also wins over a document's language on signing pages.
  if (formData.get('explicit') === '1') {
    headers.append('Set-Cookie', await langChosenCookie.serialize('1'));
  }

  return new Response('OK', { status: 200, headers });
};
