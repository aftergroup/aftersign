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
      'Изпратете договор, оферта или трудов договор за подпис по имейл. Всеки подписва от телефона си, а подписаният PDF идва с пълен дневник на действията.',
  },
  nav: {
    main: 'Основно меню',
    how: 'Как работи',
    security: 'Сигурност',
    product: 'За Aftersign',
    login: 'Вход',
    signup: 'Регистрация',
    menu: 'Меню',
    close: 'Затвори',
    home: 'Начало',
    skip: 'Към съдържанието',
  },
  hero: {
    eyebrow: 'Електронен подпис от Aftergroup',
    title: ['Подписан', 'договор'],
    accent: ['още', 'днес.'],
    lead: 'Изпратете договор, оферта или протокол за подпис по имейл. Всеки подписва от телефона или компютъра си, а вие получавате подписания PDF с пълен дневник на действията.',
    facts: ['Получателите не им трябва профил', 'Подписват от телефона', 'Дневник към всеки PDF'],
    stageAlt: 'Списъкът с документи в Aftersign – кой е подписал и кой предстои',
    phoneAlt: 'Подписване на трудов договор от телефон',
    scroll: 'Вижте как работи',
  },
  signin: {
    title: 'Влезте в Aftersign',
    body: 'С After акаунта си – същия, с който влизате в останалите продукти на Aftergroup.',
    noAccount: 'Нямате профил?',
    signup: 'Регистрация',
    note: 'Достъп имат само одобрени акаунти.',
  },
  steps: {
    eyebrow: 'Как работи',
    title: 'От PDF до подписан договор',
    items: [
      {
        title: 'Качете документа',
        body: 'Качете PDF и посочете кой подписва. Сложете подпис, име, дата или отметка точно там, където трябва – с влачене.',
        shot: 'editor',
        alt: 'Редакторът на Aftersign – полета за подпис върху анекс към договор',
      },
      {
        title: 'Подписват от телефона',
        body: 'Всеки получава имейл с личен линк. Отваря го, преглежда документа и се подписва с пръст, с мишка или като напише името си. Без профил и без приложение.',
        shot: 'sign-filled',
        phone: 'm-sign-dialog',
        alt: 'Подписан трудов договор в Aftersign',
      },
      {
        title: 'Подписаният PDF е при всички',
        body: 'Когато подпише и последният, всеки получава копие. Към документа са приложени сертификат и дневник с имената, имейлите, IP адресите и часа на всяка стъпка.',
        shot: 'logs',
        alt: 'Дневникът на документа – кой какво е направил и кога',
      },
    ],
  },
  trust: {
    eyebrow: 'Сигурност',
    title: 'Подпис, който остава доказуем',
    body: 'Подписите в Aftersign са обикновени електронни подписи по Регламент (ЕС) № 910/2014 (eIDAS). Според член 25 подписът не може да бъде отхвърлен като доказателство само защото е електронен. За документи, за които законът изисква квалифициран подпис, ползвайте квалифициран.',
    points: [
      [
        'Запечатан PDF',
        'Подписаният документ се запечатва с цифров сертификат на платформата, така че промяна след подписването личи.',
      ],
      ['Дневник на всяко действие', 'Кой е отворил, кой е подписал – с име, имейл, IP адрес, браузър и час.'],
      ['Сървъри на Aftergroup', 'Aftersign работи на сървъри, които Aftergroup управлява, с нощни резервни копия.'],
      ['Отворен код', 'Изграден върху отворения код на Documenso, публичен под лиценз AGPL-3.0.'],
    ] as [string, string][],
    more: 'Повече за сигурността',
  },
  cta: {
    title: 'Следващият договор – подписан още днес',
    body: 'Влезте с After акаунта си и изпратете първия документ за пет минути.',
    login: 'Влезте',
    demo: 'Заявете демо',
  },
  footer: {
    tagline: 'Електронен подпис за договори, оферти и протоколи. Продукт на Aftergroup.',
    marquee: 'Подписано още днес.',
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
      'Send a contract, proposal or employment contract for signature by email. Everyone signs from their phone, and the signed PDF comes with a full audit log.',
  },
  nav: {
    main: 'Main menu',
    how: 'How it works',
    security: 'Security',
    product: 'About Aftersign',
    login: 'Sign in',
    signup: 'Sign up',
    menu: 'Menu',
    close: 'Close',
    home: 'Home',
    skip: 'Skip to content',
  },
  hero: {
    eyebrow: 'E-signatures by Aftergroup',
    title: ['Contract', 'signed,'],
    accent: ['today.'],
    lead: 'Send a contract, proposal or minutes for signature by email. Everyone signs from their phone or computer, and you get the signed PDF with a full audit log.',
    facts: ['Recipients need no account', 'They sign on their phone', 'An audit log in every PDF'],
    stageAlt: 'The Aftersign document list – who has signed and who is next',
    phoneAlt: 'Signing an employment contract on a phone',
    scroll: 'See how it works',
  },
  signin: {
    title: 'Sign in to Aftersign',
    body: 'With your After account – the same one you use for every Aftergroup product.',
    noAccount: 'No account yet?',
    signup: 'Sign up',
    note: 'Only approved accounts have access.',
  },
  steps: {
    eyebrow: 'How it works',
    title: 'From PDF to signed contract',
    items: [
      {
        title: 'Upload the document',
        body: 'Upload a PDF and say who signs. Drag a signature, name, date or checkbox exactly where it belongs.',
        shot: 'editor',
        alt: 'The Aftersign editor – signature fields on a lease addendum',
      },
      {
        title: 'They sign on their phone',
        body: 'Each recipient gets an email with a personal link. They open it, read the document and sign with a finger, a mouse or by typing their name. No account, no app.',
        shot: 'sign-filled',
        phone: 'm-sign-dialog',
        alt: 'A signed employment contract in Aftersign',
      },
      {
        title: 'Everyone gets the signed PDF',
        body: 'When the last person signs, everyone receives a copy, with a certificate and an audit log of names, emails, IP addresses and the time of every step.',
        shot: 'logs',
        alt: 'The document log – who did what, and when',
      },
    ],
  },
  trust: {
    eyebrow: 'Security',
    title: 'A signature that stays provable',
    body: 'Aftersign signatures are simple electronic signatures under Regulation (EU) No 910/2014 (eIDAS). Under Article 25, a signature cannot be refused as evidence just because it is electronic. Where the law requires a qualified signature, use a qualified one.',
    points: [
      [
        'Sealed PDF',
        'The signed document is sealed with the platform’s digital certificate, so any later change shows.',
      ],
      ['Every action logged', 'Who opened it and who signed – with name, email, IP address, browser and time.'],
      ['Aftergroup servers', 'Aftersign runs on servers Aftergroup manages, with nightly backups.'],
      ['Open source', 'Built on the open-source Documenso, published under the AGPL-3.0 licence.'],
    ],
    more: 'More about security',
  },
  cta: {
    title: 'Your next contract, signed today',
    body: 'Sign in with your After account and send your first document in five minutes.',
    login: 'Sign in',
    demo: 'Book a demo',
  },
  footer: {
    tagline: 'E-signatures for contracts, proposals and minutes. An Aftergroup product.',
    marquee: 'Signed today.',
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
