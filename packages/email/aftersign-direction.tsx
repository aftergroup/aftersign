import { getLanguageDirection } from '@documenso/lib/constants/locales';
import { LinguiContext } from '@lingui/react';
import { useContext } from 'react';
import { Body as ReactEmailBody, Html as ReactEmailHtml } from 'react-email';

/**
 * Aftersign: react-email marks every email as left-to-right English unless told otherwise. These
 * wrappers pass on the language the email is rendered in, so Arabic emails read right to left.
 */
const useDirectionProps = () => {
  const locale = useContext(LinguiContext)?.i18n.locale ?? 'en';

  return {
    lang: locale,
    dir: getLanguageDirection(locale),
  };
};

type HtmlProps = React.ComponentPropsWithoutRef<typeof ReactEmailHtml>;

export const Html = (props: HtmlProps) => <ReactEmailHtml {...useDirectionProps()} {...props} />;

type BodyProps = React.ComponentPropsWithoutRef<typeof ReactEmailBody>;

export const Body = (props: BodyProps) => <ReactEmailBody {...useDirectionProps()} {...props} />;
