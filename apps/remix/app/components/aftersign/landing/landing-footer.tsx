import { AFTERSIGN_SOURCE_URL } from '@documenso/lib/constants/aftersign';

import type { LandingCopy, LandingLang } from './copy';
import { sitePath } from './copy';
import { useFamilyProducts } from './family-products';
import { LandingLogo } from './landing-header';
import { LandingLangSwitch } from './landing-lang-switch';

const HELP_CENTER = 'https://help.aftergroup.org';

const SOCIAL = [
  ['https://bg.linkedin.com/company/aftergroup', 'LinkedIn (Aftergroup)', 'linkedin'],
  ['https://www.facebook.com/AfterteamPro/', 'Facebook (Afterteam)', 'facebook'],
] as const;

type LandingFooterProps = {
  copy: LandingCopy;
  lang: LandingLang;
  onRequestAccess: () => void;
};

// The family footer, as on aftersign.aftergroup.org: slogan ribbon, logo and CTA, link columns,
// "part of Aftergroup", then the company line.
export const LandingFooter = ({ copy, lang, onRequestAccess }: LandingFooterProps) => {
  const f = copy.footer;
  const family = useFamilyProducts('family', ['aftersign']);

  const columns: [string, [string, string][]][] = [
    [
      f.product,
      [
        [sitePath(lang, 'features'), f.features],
        [sitePath(lang, 'integrations'), f.integrations],
        [sitePath(lang, 'security'), f.security],
        [sitePath(lang, 'demo'), f.demo],
      ],
    ],
    [
      f.solutions,
      [
        [sitePath(lang, 'sales'), f.sales],
        [sitePath(lang, 'hr'), f.hr],
        [sitePath(lang, 'board'), f.board],
      ],
    ],
    [
      f.company,
      [
        ['https://aftergroup.org', f.about],
        [HELP_CENTER, f.help],
        ['mailto:support@afterteam.com', f.contact],
        [AFTERSIGN_SOURCE_URL, f.source],
      ],
    ],
  ];
  const products = family.flatMap((x): [string, string][] => (x.url ? [[x.url, x.name]] : []));

  return (
    <>
      <Marquee text={f.marquee} />
      <footer className="bg-black text-white">
        <div className="al-container pt-4 pb-8">
          <div className="flex flex-wrap items-end justify-between gap-6 border-white border-b pb-8">
            <div>
              <LandingLogo copy={copy} className="w-fit" />
              <p className="mt-3 max-w-[38ch] text-sm text-white/70">{f.tagline}</p>
            </div>
            <button type="button" onClick={onRequestAccess} className="al-btn al-btn-outline al-btn-s">
              {copy.nav.signup}
            </button>
          </div>

          <div className="grid gap-10 py-10 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)] lg:gap-16">
            <div className="grid grid-cols-2 gap-x-6 gap-y-10 sm:grid-cols-3">
              {columns.map(([title, links]) => (
                <FooterColumn key={title} title={title} links={links} />
              ))}
            </div>
            <div className="border-white/15 border-t pt-10 lg:border-t-0 lg:border-l lg:pt-0 lg:pl-16">
              <FooterColumn title={f.family} links={products} isSplit />
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4 border-white border-y py-6">
            <span className="text-white/70 text-xs">
              {f.poweredBy}{' '}
              <a
                href="https://aftergroup.org"
                target="_blank"
                rel="noreferrer"
                className="text-white underline underline-offset-4"
              >
                Aftergroup
              </a>
            </span>
            <div className="flex items-center gap-4">
              <ul className="flex items-center gap-2">
                {SOCIAL.map(([to, label, icon]) => (
                  <li key={to}>
                    <a
                      href={to}
                      target="_blank"
                      rel="noreferrer"
                      aria-label={label}
                      title={label}
                      className="grid size-9 place-items-center rounded-full border border-white/30 text-white/80 transition-colors hover:border-white hover:text-white"
                    >
                      <SocialIcon name={icon} />
                    </a>
                  </li>
                ))}
              </ul>
              <LandingLangSwitch up />
            </div>
          </div>

          <p
            className="flex flex-wrap items-center gap-x-1.5 gap-y-1 pt-6 text-white/70 text-xs"
            data-testid="landing-copyright"
          >
            <span>© {new Date().getFullYear()}</span>
            <img
              src="/landing/aftergroup-mark.png"
              alt=""
              width={14}
              height={14}
              className="size-3.5 rounded-[28%] bg-white"
            />
            <span>{f.companyName}</span>
            <span>{f.rights}</span>
          </p>
        </div>
      </footer>
    </>
  );
};

const FooterColumn = ({
  title,
  links,
  isSplit = false,
}: {
  title: string;
  links: [string, string][];
  isSplit?: boolean;
}) => (
  <div>
    <h2 className="mb-4 font-semibold text-sm" style={{ fontFamily: 'inherit', letterSpacing: 0 }}>
      {title}
    </h2>
    {/* The product family is long: two balanced columns keep the footer short. */}
    <ul className={isSplit ? 'columns-2 gap-x-6 [&>li]:mb-2 [&>li]:break-inside-avoid' : 'grid gap-2'}>
      {links.map(([to, label]) => (
        <li key={to + label}>
          <a
            href={to}
            className="al-footlink"
            {...(to.startsWith('http') ? { target: '_blank', rel: 'noreferrer' } : {})}
          >
            {label}
          </a>
        </li>
      ))}
    </ul>
  </div>
);

const Marquee = ({ text }: { text: string }) => {
  const line = Array.from({ length: 6 }, (_, i) => (
    <span key={i} className="al-gradient-text px-4">
      {text}
    </span>
  ));

  return (
    <div aria-hidden="true" className="al-marquee overflow-hidden py-16 lg:py-24">
      <div className="al-marquee-track flex w-max whitespace-nowrap">
        <div className="flex">{line}</div>
        <div className="flex">{line}</div>
      </div>
    </div>
  );
};

const SocialIcon = ({ name }: { name: 'linkedin' | 'facebook' }) =>
  name === 'linkedin' ? (
    <svg viewBox="0 0 24 24" className="size-4" fill="currentColor" aria-hidden="true">
      <path d="M4.98 3.5a2.5 2.5 0 1 1 0 5 2.5 2.5 0 0 1 0-5ZM3 9.75h4V21H3V9.75Zm7 0h3.8v1.6h.06c.53-.95 1.83-1.95 3.77-1.95 4.03 0 4.77 2.5 4.77 5.76V21h-4v-5.13c0-1.22-.02-2.8-1.75-2.8-1.75 0-2.02 1.33-2.02 2.71V21h-4V9.75Z" />
    </svg>
  ) : (
    <svg viewBox="0 0 24 24" className="size-4" fill="currentColor" aria-hidden="true">
      <path d="M13.5 21v-7.5h2.53l.38-2.94H13.5V8.69c0-.85.24-1.43 1.46-1.43h1.55V4.63A20.6 20.6 0 0 0 14.24 4.5c-2.24 0-3.78 1.37-3.78 3.89v2.17H7.94v2.94h2.52V21h3.04Z" />
    </svg>
  );
