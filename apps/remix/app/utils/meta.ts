import { AFTERSIGN_COMPANY, AFTERSIGN_DESCRIPTION, AFTERSIGN_NAME } from '@documenso/lib/constants/aftersign';
import { NEXT_PUBLIC_WEBAPP_URL } from '@documenso/lib/constants/app';
import { i18n, type MessageDescriptor } from '@lingui/core';

export const appMetaTags = (title?: MessageDescriptor) => {
  const description = AFTERSIGN_DESCRIPTION;

  return [
    {
      title: title ? `${i18n._(title)} - ${AFTERSIGN_NAME}` : AFTERSIGN_NAME,
    },
    {
      name: 'description',
      content: description,
    },
    {
      name: 'author',
      content: AFTERSIGN_COMPANY,
    },
    {
      name: 'robots',
      content: 'noindex, nofollow',
    },
    {
      property: 'og:title',
      content: `${AFTERSIGN_NAME} · ${AFTERSIGN_COMPANY}`,
    },
    {
      property: 'og:description',
      content: description,
    },
    {
      property: 'og:image',
      content: `${NEXT_PUBLIC_WEBAPP_URL()}/opengraph-image.jpg`,
    },
    {
      property: 'og:type',
      content: 'website',
    },
    {
      name: 'twitter:card',
      content: 'summary_large_image',
    },
    {
      name: 'twitter:description',
      content: description,
    },
    {
      name: 'twitter:image',
      content: `${NEXT_PUBLIC_WEBAPP_URL()}/opengraph-image.jpg`,
    },
  ];
};
