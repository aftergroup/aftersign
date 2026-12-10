import { shouldUseSecureCookies } from '@documenso/lib/constants/auth';
import { createCookie } from 'react-router';

export const langCookie = createCookie('lang', {
  path: '/',
  maxAge: 60 * 60 * 24 * 365 * 2,
  httpOnly: true,
  secure: shouldUseSecureCookies(),
});

// Aftersign: set when the visitor picks a language with the БГ / EN toggle.
export const langChosenCookie = createCookie('lang_chosen', {
  path: '/',
  maxAge: 60 * 60 * 24 * 365 * 2,
  httpOnly: true,
  secure: shouldUseSecureCookies(),
});
