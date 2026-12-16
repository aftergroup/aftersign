// Aftersign: copy for the signed-out front page of sign.aftergroup.org, Bulgarian first.
// Wording follows the marketing site (aftergroup/aftersign-website, src/copy) so both read alike.
// Legal wording: a simple electronic signature under eIDAS, never "qualified" (see SIGNING.md).

export type LandingLang = 'bg' | 'en';

export const SITE_URL = 'https://aftersign.aftergroup.org';
export const sitePath = (lang: LandingLang, page = '') =>
  `${SITE_URL}${lang === 'en' ? '/en' : ''}${page ? `/${page}` : lang === 'en' ? '' : '/'}`;

const bg = {
  meta: {
    title: 'Aftersign – електронен подпис от Aftergroup',
    description:
      'Изпращате документи за подпис по имейл. Хората подписват от телефона или компютъра си, а вие получавате подписания PDF.',
  },
  nav: {
    main: 'Основно меню',
    how: 'Как работи',
    security: 'Сигурност',
    product: 'За Aftersign',
    login: 'Вход',
    signup: 'Заявете достъп',
    menu: 'Меню',
    close: 'Затвори',
    home: 'Начало',
    skip: 'Към съдържанието',
  },
  hero: {
    eyebrow: 'Електронен подпис',
    title: ['Подписани', 'документи'],
    accent: ['за', 'минути.'],
    lead: 'Aftersign е мястото, от което изпращате документи за подпис. Качвате PDF, избирате кой трябва да го подпише, а хората подписват от телефона или компютъра си. Не им трябва профил.',
    stageAlt: 'Списъкът с документи в Aftersign – кой е подписал и кой предстои',
    phoneAlt: 'Подписване на трудов договор от телефон',
  },
  signin: {
    title: 'Влезте в Aftersign',
    body: 'Влезте с имейла и паролата си.',
    noAccount: 'Нямате достъп?',
    signup: 'Заявете достъп',
  },
  steps: {
    eyebrow: 'Как работи',
    title: 'Как се подписва документ',
    items: [
      {
        title: 'Качвате документа',
        body: 'Качвате PDF и избирате кой трябва да го подпише. После слагате полетата за подпис, име или дата там, където трябват.',
        shot: 'editor',
        alt: 'Редакторът на Aftersign – полета за подпис върху анекс към договор',
      },
      {
        title: 'Хората подписват',
        body: 'Всеки получава имейл с линк. Отваря документа и подписва с пръст, с мишката или като напише името си. Не е нужен профил, нито приложение.',
        shot: 'sign-filled',
        phone: 'm-sign-dialog',
        alt: 'Подписан трудов договор в Aftersign',
      },
      {
        title: 'Всички получават подписания PDF',
        body: 'Когато подпише и последният човек, всеки получава копие по имейл. Към него има дневник – кой кога е отворил и подписал документа.',
        shot: 'logs',
        alt: 'Дневникът на документа – кой какво е направил и кога',
      },
    ],
  },
  trust: {
    eyebrow: 'Сигурност',
    title: 'Подписът може да се докаже',
    body: 'Aftersign дава обикновен електронен подпис по европейския регламент eIDAS (ЕС) № 910/2014. Такъв подпис не може да бъде отхвърлен като доказателство само защото е електронен. Ако законът изисква квалифициран подпис за даден документ, използвайте квалифициран.',
    points: [
      ['Промяната личи', 'След подписване PDF файлът се заключва с цифров печат. Ако някой го промени, това се вижда.'],
      ['Всяка стъпка се записва', 'Виждате кой е отворил и подписал документа, кога и от какво устройство.'],
      ['Данните са при нас', 'Aftersign работи на сървъри на Aftergroup. Всяка нощ правим резервно копие.'],
      ['Отворен код', 'Aftersign е изграден върху Documenso и кодът му е публичен (AGPL-3.0).'],
    ] as [string, string][],
    more: 'Повече за сигурността',
  },
  cta: {
    title: 'Следващият документ – подписан за минути',
    body: 'Влезте и изпратете първия си документ още сега.',
    login: 'Влезте',
    demo: 'Заявете демо',
  },
  footer: {
    tagline: 'Електронен подпис за договори, оферти и протоколи. Продукт на Aftergroup.',
    marquee: 'Подписано за минути.',
    product: 'Продукт',
    features: 'Възможности',
    integrations: 'Свързване',
    security: 'Сигурност',
    demo: 'Демо',
    solutions: 'За кого',
    sales: 'Оферти и договори',
    hr: 'Служители',
    board: 'Протоколи и решения',
    company: 'Компания',
    about: 'За Aftergroup',
    help: 'Помощ',
    contact: 'Контакт',
    source: 'Изходен код (AGPL-3.0)',
    family: 'Aftergroup',
    poweredBy: 'Част от',
    companyName: 'Афтъргруп ЕООД',
    rights: 'Всички права запазени.',
  },
  lang: { label: 'Език', choose: 'Изберете език' },
};

export type LandingCopy = typeof bg;

const en: LandingCopy = {
  meta: {
    title: 'Aftersign – e-signatures by Aftergroup',
    description:
      'Send documents for signature by email. People sign on their phone or computer, and you get the signed PDF.',
  },
  nav: {
    main: 'Main menu',
    how: 'How it works',
    security: 'Security',
    product: 'About Aftersign',
    login: 'Sign in',
    signup: 'Request access',
    menu: 'Menu',
    close: 'Close',
    home: 'Home',
    skip: 'Skip to content',
  },
  hero: {
    eyebrow: 'Electronic signatures',
    title: ['Documents', 'signed'],
    accent: ['in', 'minutes.'],
    lead: 'Aftersign is where you send documents for signature. Upload a PDF, choose who needs to sign, and people sign on their phone or computer. They don’t need an account.',
    stageAlt: 'The Aftersign document list – who has signed and who is next',
    phoneAlt: 'Signing an employment contract on a phone',
  },
  signin: {
    title: 'Sign in to Aftersign',
    body: 'Sign in with your email and password.',
    noAccount: 'No access yet?',
    signup: 'Request access',
  },
  steps: {
    eyebrow: 'How it works',
    title: 'How a document gets signed',
    items: [
      {
        title: 'You upload the document',
        body: 'Upload a PDF and choose who needs to sign it. Then place the signature, name or date fields where they belong.',
        shot: 'editor',
        alt: 'The Aftersign editor – signature fields on a lease addendum',
      },
      {
        title: 'People sign',
        body: 'Everyone gets an email with a link. They open the document and sign with a finger, a mouse or by typing their name. No account, no app.',
        shot: 'sign-filled',
        phone: 'm-sign-dialog',
        alt: 'A signed employment contract in Aftersign',
      },
      {
        title: 'Everyone gets the signed PDF',
        body: 'When the last person signs, everyone gets a copy by email, with a log of who opened and signed the document, and when.',
        shot: 'logs',
        alt: 'The document log – who did what, and when',
      },
    ],
  },
  trust: {
    eyebrow: 'Security',
    title: 'A signature you can prove',
    body: 'Aftersign gives a simple electronic signature under the EU eIDAS regulation (No 910/2014). Such a signature can’t be refused as evidence just because it is electronic. If the law requires a qualified signature for a document, use a qualified one.',
    points: [
      ['Changes show', 'After signing, the PDF is locked with a digital seal. If anyone changes it, it shows.'],
      ['Every step is logged', 'You see who opened and signed the document, when, and from which device.'],
      ['Your data stays with us', 'Aftersign runs on Aftergroup servers, backed up every night.'],
      ['Open source', 'Aftersign is built on Documenso and its code is public (AGPL-3.0).'],
    ],
    more: 'More about security',
  },
  cta: {
    title: 'Your next document, signed in minutes',
    body: 'Sign in and send your first document now.',
    login: 'Sign in',
    demo: 'Book a demo',
  },
  footer: {
    tagline: 'E-signatures for contracts, proposals and minutes. An Aftergroup product.',
    marquee: 'Signed in minutes.',
    product: 'Product',
    features: 'Features',
    integrations: 'Integrations',
    security: 'Security',
    demo: 'Demo',
    solutions: 'Use cases',
    sales: 'Proposals and contracts',
    hr: 'Employees',
    board: 'Minutes and resolutions',
    company: 'Company',
    about: 'About Aftergroup',
    help: 'Help',
    contact: 'Contact',
    source: 'Source code (AGPL-3.0)',
    family: 'Aftergroup',
    poweredBy: 'Part of',
    companyName: 'Aftergroup Ltd.',
    rights: 'All rights reserved.',
  },
  lang: { label: 'Language', choose: 'Choose a language' },
};

export const LANDING_COPY: Record<LandingLang, LandingCopy> = { bg, en };

export const landingLang = (locale: string | undefined): LandingLang => (locale === 'bg' ? 'bg' : 'en');

/** Screenshots in public/landing are real captures of the app with an invented company ("Студио Ведра"). */
export const shotSrc = (key: string, lang: LandingLang) => `/landing/${lang}-${key}.webp`;
