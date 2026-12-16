import { ArrowRightIcon, MenuIcon, XIcon } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';

import type { LandingCopy, LandingLang } from './copy';
import { sitePath } from './copy';
import { LandingLangSwitch } from './landing-lang-switch';

type LandingHeaderProps = {
  copy: LandingCopy;
  lang: LandingLang;
  onRequestAccess: () => void;
};

// The family header: logo left, menu, sign-in and language right; a drawer on phones.
export const LandingHeader = ({ copy, lang, onRequestAccess }: LandingHeaderProps) => {
  const [isOpen, setIsOpen] = useState(false);
  const [isScrolled, setIsScrolled] = useState(false);
  const panel = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onScroll = () => setIsScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });

    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    if (!isOpen) {
      return;
    }

    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setIsOpen(false);
      }
    };
    window.addEventListener('keydown', onKey);

    return () => {
      document.body.style.overflow = previous;
      window.removeEventListener('keydown', onKey);
    };
  }, [isOpen]);

  const close = () => setIsOpen(false);

  // Any link in the drawer, in-page or not, closes it.
  useEffect(() => {
    const el = panel.current;

    if (!el) {
      return;
    }

    const onClick = (e: MouseEvent) => {
      if ((e.target as Element).closest('a')) {
        setIsOpen(false);
      }
    };
    el.addEventListener('click', onClick);

    return () => el.removeEventListener('click', onClick);
  }, []);

  const links: [string, string, boolean][] = [
    ['#how', copy.nav.how, false],
    ['#security', copy.nav.security, false],
    [sitePath(lang), copy.nav.product, true],
  ];

  return (
    <>
      <a href="#main" className="al-skip">
        {copy.nav.skip}
      </a>
      <header className={`al-header ${isScrolled ? 'is-scrolled' : ''}`}>
        <div className="al-container relative flex h-14 items-center justify-between lg:h-16">
          <div className="flex items-center gap-8">
            <button
              type="button"
              className="al-press -ms-1 p-1 text-white lg:hidden"
              aria-label={copy.nav.menu}
              aria-expanded={isOpen}
              aria-controls="al-drawer"
              onClick={() => setIsOpen(true)}
            >
              <MenuIcon className="size-6" strokeWidth={1.5} />
            </button>
            <LandingLogo copy={copy} className="absolute left-1/2 -translate-x-1/2 lg:static lg:translate-x-0" />
          </div>

          <div className="flex items-center gap-8">
            <nav className="hidden items-center gap-8 lg:flex" aria-label={copy.nav.main}>
              {links.map(([href, label, isExternal]) => (
                <a key={href} href={href} className="al-navlink" {...(isExternal ? { rel: 'noopener' } : {})}>
                  {label}
                </a>
              ))}
            </nav>
            <div className="flex items-center gap-5">
              <a href="#signin" className="al-navlink hidden sm:inline-flex">
                {copy.nav.login}
              </a>
              <button
                type="button"
                onClick={onRequestAccess}
                className="al-btn al-btn-solid al-btn-s hidden sm:inline-flex"
              >
                {copy.nav.signup}
              </button>
            </div>
            <LandingLangSwitch />
          </div>
        </div>
      </header>

      {/* Outside the header: its backdrop blur would trap a fixed drawer inside it. */}
      <div className="al-drawer lg:hidden" hidden={!isOpen}>
        <button type="button" tabIndex={-1} aria-label={copy.nav.close} className="al-drawer-scrim" onClick={close} />
        <div
          ref={panel}
          id="al-drawer"
          className="al-drawer-panel"
          role="dialog"
          aria-modal="true"
          aria-label={copy.nav.menu}
        >
          <div className="flex h-14 items-center justify-between">
            <LandingLogo copy={copy} />
            <button type="button" className="al-press -me-1 p-1 text-white" aria-label={copy.nav.close} onClick={close}>
              <XIcon className="size-6" strokeWidth={1.5} />
            </button>
          </div>
          <nav aria-label={copy.nav.main} className="mt-4 flex flex-col">
            {links.map(([href, label]) => (
              <a key={href} href={href} className="al-menulink">
                {label}
                <ArrowRightIcon className="size-4 opacity-50" aria-hidden="true" />
              </a>
            ))}
          </nav>
          <div className="mt-auto pt-8">
            <a href="#signin" className="al-btn al-btn-outline al-btn-l mb-3 w-full">
              {copy.nav.login}
            </a>
            <button
              type="button"
              onClick={() => {
                close();
                onRequestAccess();
              }}
              className="al-btn al-btn-solid al-btn-l w-full"
            >
              {copy.nav.signup}
            </button>
            <div className="mt-6 flex items-center justify-end border-white border-t pt-6">
              <LandingLangSwitch up />
            </div>
          </div>
        </div>
      </div>
    </>
  );
};

export const LandingLogo = ({ copy, className = '' }: { copy: LandingCopy; className?: string }) => (
  <a href="#top" className={`flex items-center gap-2.5 ${className}`} aria-label={`Aftersign – ${copy.nav.home}`}>
    <img src="/landing/aftergroup-mark.png" alt="" width={28} height={28} className="al-mark" />
    <span className="al-wordmark">Aftersign</span>
  </a>
);
