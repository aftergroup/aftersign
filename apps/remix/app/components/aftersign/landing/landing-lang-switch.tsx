import { useLingui } from '@lingui/react';
import { useEffect, useId, useRef, useState } from 'react';

import { setAftersignLanguage } from '~/components/aftersign/language-toggle';

import { LANDING_COPY, type LandingLang, landingLang } from './copy';

const NAMES: Record<LandingLang, string> = { bg: 'Български', en: 'English' };
const LANGS: LandingLang[] = ['bg', 'en'];

// The family language switcher (aftergroup.org, afterbot.io, aftersign.aftergroup.org): a round
// flag that opens a short list. Here it switches the app locale in place, like the БГ/EN toggle.
export const LandingLangSwitch = ({ up = false }: { up?: boolean }) => {
  const { i18n } = useLingui();
  const lang = landingLang(i18n.locale);
  const copy = LANDING_COPY[lang];
  const [isOpen, setIsOpen] = useState(false);
  const wrap = useRef<HTMLDivElement>(null);
  const menuId = useId();

  useEffect(() => {
    if (!isOpen) {
      return;
    }

    const onDown = (e: PointerEvent) => {
      if (!wrap.current?.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') {
        return;
      }
      setIsOpen(false);
      wrap.current?.querySelector<HTMLButtonElement>('.al-ls-trigger')?.focus();
    };

    document.addEventListener('pointerdown', onDown);
    document.addEventListener('keydown', onKey);
    wrap.current?.querySelector<HTMLButtonElement>('[aria-selected="true"]')?.focus();

    return () => {
      document.removeEventListener('pointerdown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [isOpen]);

  return (
    <div className="al-ls" ref={wrap}>
      <button
        type="button"
        className="al-ls-trigger"
        aria-label={`${copy.lang.label}: ${NAMES[lang]}`}
        aria-haspopup="listbox"
        aria-expanded={isOpen}
        aria-controls={isOpen ? menuId : undefined}
        onClick={() => setIsOpen((o) => !o)}
      >
        <Flag lang={lang} />
        <svg className="al-ls-caret" viewBox="0 0 24 24" aria-hidden="true">
          <path d="M6 9l6 6 6-6" />
        </svg>
      </button>
      {isOpen && (
        // biome-ignore lint/a11y/noNoninteractiveElementToInteractiveRole: the family language switcher is a listbox on every Aftergroup site.
        <ul id={menuId} className={`al-ls-menu ${up ? 'is-up' : ''}`} role="listbox" aria-label={copy.lang.choose}>
          {LANGS.map((l) => (
            <li key={l}>
              <button
                type="button"
                role="option"
                aria-selected={l === lang}
                lang={l}
                className="al-ls-option"
                onClick={() => {
                  setIsOpen(false);
                  if (l !== lang) {
                    void setAftersignLanguage(l);
                  }
                }}
              >
                <Flag lang={l} />
                {NAMES[l]}
                {l === lang && (
                  <svg className="al-ls-check" viewBox="0 0 24 24" aria-hidden="true">
                    <path d="M20 6 9 17l-5-5" />
                  </svg>
                )}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
};

const Flag = ({ lang }: { lang: LandingLang }) => {
  const box = {
    width: 20,
    height: 20,
    viewBox: '0 0 60 30',
    preserveAspectRatio: 'xMidYMid slice',
    style: { borderRadius: '50%', display: 'block', flex: 'none' },
    'aria-hidden': true,
  } as const;

  if (lang === 'bg') {
    return (
      <svg {...box}>
        <rect width="60" height="10" fill="#fff" />
        <rect y="10" width="60" height="10" fill="#00966e" />
        <rect y="20" width="60" height="10" fill="#d62612" />
      </svg>
    );
  }

  const stripes = [0, 4.62, 9.23, 13.85, 18.46, 23.08, 27.69];
  const stars = [2.25, 6.15, 10.05, 13.95].flatMap((cy) => [16.65, 19.2, 21.75, 24.3, 26.85].map((cx) => [cx, cy]));

  return (
    <svg {...box}>
      <rect width="60" height="30" fill="#ffffff" />
      {stripes.map((y) => (
        <rect key={y} y={y} width="60" height="2.31" fill="#b22234" />
      ))}
      <rect width="28.5" height="16.15" fill="#3c3b6e" />
      {stars.map(([cx, cy]) => (
        <circle key={`${cx}-${cy}`} cx={cx} cy={cy} r="0.93" fill="#ffffff" />
      ))}
    </svg>
  );
};
