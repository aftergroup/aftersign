import { getLanguageDirection } from '@documenso/lib/constants/locales';
import { LinguiContext } from '@lingui/react';
import { useContext } from 'react';
import { Html as ReactEmailHtml } from 'react-email';

type HtmlProps = React.ComponentPropsWithoutRef<typeof ReactEmailHtml>;

/** Aftersign: sets the email's language and reading direction, so Arabic emails read right to left. */
export const Html = (props: HtmlProps) => {
  const locale = useContext(LinguiContext)?.i18n.locale ?? 'en';

  return <ReactEmailHtml lang={locale} dir={getLanguageDirection(locale)} {...props} />;
};
