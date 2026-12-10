import { APP_I18N_OPTIONS, type SupportedLanguageCodes } from '@documenso/lib/constants/i18n';
import { prisma } from '@documenso/prisma';

// AfterSign: a recipient's signing page follows the document's language
// (set by the sender), not the signer's browser, so a Bulgarian contract
// opens in Bulgarian even on a phone set to English. Not stored in the
// lang cookie, so the rest of the app keeps the visitor's own choice.
const SIGNING_PATH = /^\/sign\/([A-Za-z0-9_-]{8,64})(?:\/|$)/;

export const getSigningPageLanguage = async (
  request: Request,
): Promise<SupportedLanguageCodes | null> => {
  // A language the visitor picked with the БГ / EN toggle wins.
  if (/(?:^|;\s*)lang_chosen=/.test(request.headers.get('cookie') ?? '')) {
    return null;
  }

  const match = SIGNING_PATH.exec(new URL(request.url).pathname);

  if (!match) {
    return null;
  }

  try {
    const recipient = await prisma.recipient.findFirst({
      where: { token: match[1] },
      select: { envelope: { select: { documentMeta: { select: { language: true } } } } },
    });

    const language = recipient?.envelope?.documentMeta?.language;

    if (language && APP_I18N_OPTIONS.supportedLangs.includes(language as SupportedLanguageCodes)) {
      return language as SupportedLanguageCodes;
    }
  } catch {
    // Fall back to the visitor's own language.
  }

  return null;
};
