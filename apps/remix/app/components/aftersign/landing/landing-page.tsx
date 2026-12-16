import {
  AnimatePresence,
  MotionConfig,
  motion,
  useMotionValue,
  useScroll,
  useSpring,
  useTransform,
} from 'framer-motion';
import { ArrowDownIcon, ArrowRightIcon, CheckIcon } from 'lucide-react';
import { type ReactNode, useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { Link } from 'react-router';

import type { LandingCopy, LandingLang } from './copy';
import { shotSrc, sitePath } from './copy';
import { LandingFooter } from './landing-footer';
import { LandingHeader } from './landing-header';

type LandingPageProps = {
  copy: LandingCopy;
  lang: LandingLang;
  signIn: ReactNode;
};

const EASE_OUT = [0.22, 1, 0.36, 1] as const;

// Motion: one spring for UI, transforms only. Under reduced motion Motion drops transforms and keeps
// the opacity fades, and the scroll-linked parts below are switched off by hand.
export const LandingPage = ({ copy, lang, signIn }: LandingPageProps) => {
  useEffect(() => {
    document.documentElement.dataset.alHydrated = '1';

    return () => {
      delete document.documentElement.dataset.alHydrated;
    };
  }, []);

  return (
    <MotionConfig reducedMotion="user" transition={{ type: 'spring', visualDuration: 0.6, bounce: 0 }}>
      <div className="al" id="top">
        {/* Without JavaScript nothing waits for an animation: every reveal shows in its final state. */}
        <noscript>
          <style>{'[data-al-reveal]{opacity:1!important;transform:none!important}'}</style>
        </noscript>
        <LandingHeader copy={copy} lang={lang} />
        <main id="main">
          <Hero copy={copy} signIn={signIn} />
          <Stage copy={copy} lang={lang} />
          <Steps copy={copy} lang={lang} />
          <Trust copy={copy} lang={lang} />
          <Closing copy={copy} lang={lang} />
        </main>
        <LandingFooter copy={copy} lang={lang} />
      </div>
    </MotionConfig>
  );
};

const Hero = ({ copy, signIn }: { copy: LandingCopy; signIn: ReactNode }) => {
  const h = copy.hero;
  const words = [...h.title.map((w) => ({ w, accent: false })), ...h.accent.map((w) => ({ w, accent: true }))];
  const glow = useGlowFollow();

  return (
    <section className="relative isolate pt-10 pb-12 sm:pt-16 lg:pt-20 lg:pb-16" onPointerMove={glow.onPointerMove}>
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10 overflow-hidden">
        <motion.div
          className="al-stage-light absolute -inset-x-1/4 -top-1/4 bottom-0"
          style={{ x: glow.x, y: glow.y }}
        />
        <div className="al-stage-grid absolute inset-0" />
      </div>

      <div className="al-container grid items-center gap-12 lg:grid-cols-[minmax(0,1fr)_25rem] lg:gap-16">
        <div className="text-center lg:text-left">
          <motion.p
            data-al-reveal
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, ease: EASE_OUT }}
          >
            <span className="al-eyebrow">{h.eyebrow}</span>
          </motion.p>

          <h1 className="al-display mt-6" aria-label={words.map((x) => x.w).join(' ')}>
            <motion.span
              aria-hidden="true"
              initial="hidden"
              animate="shown"
              variants={{ shown: { transition: { staggerChildren: 0.08, delayChildren: 0.12 } } }}
            >
              {words.map(({ w, accent }, i) => (
                <span key={`${w}-${i}`} className="al-word">
                  <motion.span
                    data-al-reveal
                    className={accent ? 'al-gradient-text' : undefined}
                    variants={{ hidden: { y: '105%', opacity: 0 }, shown: { y: '0%', opacity: 1 } }}
                    transition={{ duration: 0.9, ease: EASE_OUT }}
                  >
                    {w}
                  </motion.span>
                  {i < words.length - 1 ? ' ' : null}
                </span>
              ))}
            </motion.span>
          </h1>

          <motion.p
            data-al-reveal
            className="al-lead mx-auto mt-6 max-w-[38rem] lg:mx-0"
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, ease: EASE_OUT, delay: 0.45 }}
          >
            {h.lead}
          </motion.p>

          <motion.ul
            className="mx-auto mt-8 grid w-fit gap-3 text-left text-sm text-white/80 sm:flex sm:w-auto sm:flex-wrap sm:justify-center sm:gap-x-6 lg:mx-0 lg:justify-start"
            initial="hidden"
            animate="shown"
            variants={{ shown: { transition: { staggerChildren: 0.07, delayChildren: 0.6 } } }}
          >
            {h.facts.map((fact) => (
              <motion.li
                key={fact}
                data-al-reveal
                className="flex items-center gap-2"
                variants={{ hidden: { opacity: 0, y: 8 }, shown: { opacity: 1, y: 0 } }}
              >
                <span className="grid size-5 place-items-center rounded-full bg-white/10 text-[#e79ec0]">
                  <CheckIcon className="size-3" strokeWidth={2.5} aria-hidden="true" />
                </span>
                {fact}
              </motion.li>
            ))}
          </motion.ul>

          <motion.a
            href="#how"
            data-al-reveal
            className="al-navlink mt-10 hidden items-center gap-2 lg:inline-flex"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.6, delay: 0.9 }}
          >
            <ArrowDownIcon className="size-4" aria-hidden="true" />
            {h.scroll}
          </motion.a>
        </div>

        <motion.div
          id="signin"
          data-al-reveal
          className="al-card mx-auto w-full max-w-md scroll-mt-24 lg:max-w-none"
          initial={{ opacity: 0, y: 32, scale: 0.97 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ type: 'spring', visualDuration: 0.7, bounce: 0, delay: 0.25 }}
        >
          <h2 className="font-semibold text-2xl" style={{ fontFamily: 'inherit' }}>
            {copy.signin.title}
          </h2>
          <p className="mt-2 text-sm text-white/65">{copy.signin.body}</p>
          <hr className="-mx-7 my-5 border-white/10" />
          {signIn}
          <p className="mt-6 text-center text-sm text-white/60">
            {copy.signin.noAccount}{' '}
            <Link to="/signup" className="text-[#e79ec0] underline-offset-4 hover:underline">
              {copy.signin.signup}
            </Link>
          </p>
          <p className="mt-2 text-center text-white/40 text-xs">{copy.signin.note}</p>
        </motion.div>
      </div>
    </section>
  );
};

// The real app, tilted back and rising flat as it scrolls into view, with the phone drifting ahead.
const Stage = ({ copy, lang }: { copy: LandingCopy; lang: LandingLang }) => {
  const ref = useRef<HTMLDivElement>(null);
  const isStill = usePrefersReducedMotion();
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start end', 'start 0.25'] });
  const progress = useSpring(scrollYProgress, { stiffness: 120, damping: 30, restDelta: 0.001 });
  const rotateX = useTransform(progress, [0, 1], [22, 0]);
  const scale = useTransform(progress, [0, 1], [0.88, 1]);
  const phoneY = useTransform(progress, [0, 1], [90, 0]);

  return (
    <section aria-label={copy.hero.stageAlt} className="relative pb-24 lg:pb-32">
      <div ref={ref} className="al-container" style={{ perspective: '1600px' }}>
        <motion.div
          data-testid="landing-stage"
          className="relative mx-auto max-w-[1040px]"
          style={{
            rotateX: isStill ? 0 : rotateX,
            scale: isStill ? 1 : scale,
            transformOrigin: '50% 100%',
          }}
        >
          <div className="al-browser">
            <div className="al-browser-bar" aria-hidden="true">
              <div className="al-browser-dots">
                <i />
                <i />
                <i />
              </div>
              <div className="al-browser-title">sign.aftergroup.org</div>
            </div>
            <img
              src={shotSrc('documents', lang)}
              alt={copy.hero.stageAlt}
              width={1800}
              height={1125}
              className="block h-auto w-full"
              decoding="async"
            />
          </div>
          <motion.div
            className="al-phone absolute -right-2 -bottom-10 w-[30%] max-w-[220px] sm:-right-6 lg:-right-14"
            style={{ y: isStill ? 0 : phoneY }}
          >
            <div className="al-phone-screen">
              <img
                src={shotSrc('m-sign', lang)}
                alt={copy.hero.phoneAlt}
                width={780}
                height={1688}
                loading="lazy"
                decoding="async"
              />
            </div>
          </motion.div>
        </motion.div>
      </div>
    </section>
  );
};

// Pinned frame on wide screens: the screenshot follows whichever step is in the middle of the view.
const Steps = ({ copy, lang }: { copy: LandingCopy; lang: LandingLang }) => {
  const s = copy.steps;
  const [active, setActive] = useState(0);
  const item = s.items[active];

  return (
    <section id="how" className="al-section scroll-mt-16">
      <div className="al-container">
        <Reveal>
          <span className="al-eyebrow">{s.eyebrow}</span>
          <h2 className="al-h2 mt-5 max-w-[18ch]">{s.title}</h2>
        </Reveal>

        <div className="mt-12 grid gap-10 lg:mt-16 lg:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)] lg:gap-16">
          <div className="hidden lg:block">
            <div className="sticky top-28">
              <div className="al-browser">
                <div className="al-browser-bar" aria-hidden="true">
                  <div className="al-browser-dots">
                    <i />
                    <i />
                    <i />
                  </div>
                  <div className="al-browser-title">Aftersign · {item.title}</div>
                </div>
                <div className="relative bg-black" style={{ aspectRatio: '16 / 10' }}>
                  <AnimatePresence initial={false}>
                    <motion.img
                      key={item.shot}
                      src={shotSrc(item.shot, lang)}
                      alt={item.alt}
                      width={1800}
                      height={1125}
                      className="absolute inset-0 h-full w-full object-cover object-top"
                      initial={{ opacity: 0, scale: 1.02 }}
                      animate={{ opacity: 1, scale: 1 }}
                      exit={{ opacity: 0 }}
                      transition={{ duration: 0.5, ease: EASE_OUT }}
                    />
                  </AnimatePresence>
                </div>
              </div>
            </div>
          </div>

          <ol className="lg:py-[12vh]">
            {s.items.map((step, i) => (
              <StepItem key={step.title} index={i} isActive={i === active} onActive={setActive}>
                <h3 className="font-semibold text-xl" style={{ fontFamily: 'inherit', letterSpacing: '-0.01em' }}>
                  {step.title}
                </h3>
                <p className="al-body mt-2">{step.body}</p>
                <div className="mt-6 lg:hidden">
                  {'phone' in step && step.phone ? (
                    <div className="al-phone mx-auto w-[62%] max-w-[260px]">
                      <div className="al-phone-screen">
                        <img
                          src={shotSrc(step.phone, lang)}
                          alt={step.alt}
                          width={780}
                          height={1688}
                          loading="lazy"
                          decoding="async"
                        />
                      </div>
                    </div>
                  ) : (
                    <div className="al-browser">
                      <img
                        src={shotSrc(step.shot, lang)}
                        alt={step.alt}
                        width={1800}
                        height={1125}
                        loading="lazy"
                        decoding="async"
                        className="block h-auto w-full"
                      />
                    </div>
                  )}
                </div>
              </StepItem>
            ))}
          </ol>
        </div>
      </div>
    </section>
  );
};

const StepItem = ({
  index,
  isActive,
  onActive,
  children,
}: {
  index: number;
  isActive: boolean;
  onActive: (i: number) => void;
  children: ReactNode;
}) => {
  const ref = useRef<HTMLLIElement>(null);

  // A thin band across the middle of the screen decides which step the pinned frame shows.
  useEffect(() => {
    const el = ref.current;

    if (!el) {
      return;
    }

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry?.isIntersecting) {
          onActive(index);
        }
      },
      { rootMargin: '-45% 0px -45% 0px' },
    );
    observer.observe(el);

    return () => observer.disconnect();
  }, [index, onActive]);

  return (
    <motion.li
      ref={ref}
      data-al-reveal
      data-active={isActive}
      className="al-step lg:min-h-[44vh]"
      initial={{ opacity: 0, y: 24 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.3 }}
    >
      <span className="al-step-num" aria-hidden="true">
        {String(index + 1).padStart(2, '0')}
      </span>
      {children}
    </motion.li>
  );
};

const Trust = ({ copy, lang }: { copy: LandingCopy; lang: LandingLang }) => {
  const t = copy.trust;

  return (
    <section id="security" className="al-section scroll-mt-16 border-white/10 border-t">
      <div className="al-container grid gap-12 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)] lg:gap-20">
        <Reveal>
          <span className="al-eyebrow">{t.eyebrow}</span>
          <h2 className="al-h2 mt-5">{t.title}</h2>
          <p className="al-body mt-5 max-w-[46ch]">{t.body}</p>
          <a
            href={sitePath(lang, 'security')}
            className="al-navlink mt-8 inline-flex items-center gap-2"
            rel="noopener"
          >
            {t.more}
            <ArrowRightIcon className="size-4" aria-hidden="true" />
          </a>
        </Reveal>

        <motion.ul
          className="grid gap-x-10 gap-y-10 sm:grid-cols-2"
          initial="hidden"
          whileInView="shown"
          viewport={{ once: true, amount: 0.25 }}
          variants={{ shown: { transition: { staggerChildren: 0.08 } } }}
        >
          {t.points.map(([title, body], i) => (
            <motion.li
              key={title}
              data-al-reveal
              className="al-point"
              variants={{ hidden: { opacity: 0, y: 20 }, shown: { opacity: 1, y: 0 } }}
            >
              <span className="text-white/40 text-xs tabular-nums">{String(i + 1).padStart(2, '0')}</span>
              <h3 className="mt-3 font-semibold text-lg" style={{ fontFamily: 'inherit', letterSpacing: '-0.01em' }}>
                {title}
              </h3>
              <p className="al-body mt-2 text-[0.95rem]">{body}</p>
            </motion.li>
          ))}
        </motion.ul>
      </div>
    </section>
  );
};

const Closing = ({ copy, lang }: { copy: LandingCopy; lang: LandingLang }) => {
  const c = copy.cta;

  return (
    <section className="al-container pb-8">
      <Reveal className="al-band px-6 py-14 text-center text-white sm:px-12 lg:py-20">
        <h2 className="al-h2 relative mx-auto max-w-[20ch]">{c.title}</h2>
        <p className="relative mx-auto mt-4 max-w-[44ch] text-white/90">{c.body}</p>
        <div className="relative mt-8 flex flex-wrap justify-center gap-3">
          <motion.a
            href="#signin"
            className="al-btn al-btn-l bg-black text-white hover:bg-white hover:text-black"
            whileTap={{ scale: 0.97 }}
          >
            {c.login}
            <ArrowRightIcon className="size-4" aria-hidden="true" />
          </motion.a>
          <motion.a
            href={sitePath(lang, 'demo')}
            className="al-btn al-btn-l border-black/80 text-black hover:bg-black hover:text-white"
            whileTap={{ scale: 0.97 }}
          >
            {c.demo}
          </motion.a>
        </div>
      </Reveal>
    </section>
  );
};

const Reveal = ({ children, className }: { children: ReactNode; className?: string }) => (
  <motion.div
    data-al-reveal
    className={className}
    initial={{ opacity: 0, y: 28 }}
    whileInView={{ opacity: 1, y: 0 }}
    viewport={{ once: true, amount: 0.3, margin: '0px 0px -10% 0px' }}
    transition={{ duration: 0.8, ease: EASE_OUT }}
  >
    {children}
  </motion.div>
);

// The hero light leans toward a mouse pointer. Touch and pens leave it where it is.
const useGlowFollow = () => {
  const rawX = useMotionValue(0);
  const rawY = useMotionValue(0);
  const x = useSpring(rawX, { stiffness: 60, damping: 20 });
  const y = useSpring(rawY, { stiffness: 60, damping: 20 });
  const isStill = usePrefersReducedMotion();

  const onPointerMove = (e: React.PointerEvent<HTMLElement>) => {
    if (isStill || e.pointerType !== 'mouse') {
      return;
    }

    const box = e.currentTarget.getBoundingClientRect();
    rawX.set(((e.clientX - box.left) / box.width - 0.5) * 80);
    rawY.set(((e.clientY - box.top) / box.height - 0.5) * 50);
  };

  return { x, y, onPointerMove };
};

const REDUCED_MOTION_QUERY = '(prefers-reduced-motion: reduce)';

// Reads the media query live, so turning on reduced motion while the page is open also stops the
// scroll-linked tilt. The server snapshot is false; React re-renders with the real value on hydration.
const usePrefersReducedMotion = () =>
  useSyncExternalStore(
    (onChange) => {
      const query = window.matchMedia(REDUCED_MOTION_QUERY);
      query.addEventListener('change', onChange);

      return () => query.removeEventListener('change', onChange);
    },
    () => window.matchMedia(REDUCED_MOTION_QUERY).matches,
    () => false,
  );
