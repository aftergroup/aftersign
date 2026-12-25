import { authClient } from '@documenso/auth/client';
import { useOptionalCurrentOrganisation } from '@documenso/lib/client-only/providers/organisation';
import { useSession } from '@documenso/lib/client-only/providers/session';
import { isAdmin } from '@documenso/lib/utils/is-admin';
import {
  canAccessOrganisationAnalytics,
  canExecuteOrganisationAction,
  formatOrganisationAnalyticsPath,
} from '@documenso/lib/utils/organisations';
import { canExecuteTeamAction, formatAnalyticsPath } from '@documenso/lib/utils/teams';
import { cn } from '@documenso/ui/lib/utils';
import { Trans, useLingui } from '@lingui/react/macro';
import {
  BarChart3Icon,
  ChevronRightIcon,
  FileTextIcon,
  InboxIcon,
  LayoutTemplateIcon,
  LogOutIcon,
  type LucideIcon,
  MenuIcon,
  SearchIcon,
  Settings2Icon,
  ShieldIcon,
  UserIcon,
  XIcon,
} from 'lucide-react';
import { type PointerEvent as ReactPointerEvent, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router';

import { BrandingLogo } from '~/components/general/branding-logo';
import { useOptionalCurrentTeam } from '~/providers/team';

import { AfterLanguageToggle } from './language-toggle';

/**
 * Aftersign on phones: the same navigation pattern as Afterdata. A bottom bar with shortcuts and a
 * menu button; the button opens the whole menu full screen. The menu rises from the bar, follows
 * the finger when dragged down, and closes or springs back depending on where the flick goes.
 */

type Spring = { damping: number; response: number };

const SNAP: Spring = { damping: 1, response: 0.36 };
const FLICK: Spring = { damping: 0.86, response: 0.32 };

const prefersReducedMotion = () =>
  typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

const springTo = (
  from: number,
  to: number,
  velocity: number,
  spring: Spring,
  onFrame: (value: number) => void,
  onDone?: () => void,
) => {
  if (prefersReducedMotion()) {
    onFrame(to);
    onDone?.();

    return () => {};
  }

  const k = ((2 * Math.PI) / spring.response) ** 2;
  const c = (4 * Math.PI * spring.damping) / spring.response;

  let x = from - to;
  let v = velocity;
  let last = performance.now();
  let raf = 0;

  const step = (now: number) => {
    const dt = Math.min(0.032, (now - last) / 1000);

    last = now;
    v += (-k * x - c * v) * dt;
    x += v * dt;

    if (Math.abs(x) < 0.5 && Math.abs(v) < 5) {
      onFrame(to);
      onDone?.();

      return;
    }

    onFrame(to + x);
    raf = requestAnimationFrame(step);
  };

  raf = requestAnimationFrame(step);

  return () => cancelAnimationFrame(raf);
};

const projectVelocity = (v: number, decay = 0.998) => ((v / 1000) * decay) / (1 - decay);
const rubberBand = (offset: number, dimension: number, c = 0.55) =>
  (offset * dimension * c) / (dimension + c * Math.abs(offset));

type NavItem = {
  key: string;
  href: string;
  label: string;
  icon: LucideIcon;
  badge?: number;
};

export type AfterMobileNavProps = {
  unreadCount?: number;
  onSearch: () => void;
};

export const AfterMobileNav = ({ unreadCount = 0, onSearch }: AfterMobileNavProps) => {
  const { t } = useLingui();
  const { pathname } = useLocation();

  const { user, organisations } = useSession();

  const currentTeam = useOptionalCurrentTeam();
  const currentOrganisation = useOptionalCurrentOrganisation();

  const [open, setOpen] = useState(false);
  const [mounted, setMounted] = useState(false);

  const sheetRef = useRef<HTMLDivElement | null>(null);
  const offsetRef = useRef(0);
  const stopRef = useRef<() => void>(() => {});
  const dragRef = useRef<{
    id: number;
    startY: number;
    base: number;
    history: { t: number; y: number }[];
    live: boolean;
  } | null>(null);

  const navigationTeam =
    currentTeam ??
    (organisations.length === 1 && organisations[0].teams.length === 1 ? organisations[0].teams[0] : null);

  const canManageTeam = navigationTeam ? canExecuteTeamAction('MANAGE_TEAM', navigationTeam.currentTeamRole) : false;

  const canManageOrganisation =
    currentOrganisation &&
    canExecuteOrganisationAction('MANAGE_ORGANISATION', currentOrganisation.currentOrganisationRole);

  const items = useMemo<NavItem[]>(() => {
    const list: NavItem[] = [];

    if (navigationTeam) {
      list.push(
        { key: 'documents', href: `/t/${navigationTeam.url}/documents`, label: t`Documents`, icon: FileTextIcon },
        {
          key: 'templates',
          href: `/t/${navigationTeam.url}/templates`,
          label: t`Templates`,
          icon: LayoutTemplateIcon,
        },
      );
    }

    list.push({ key: 'inbox', href: '/inbox', label: t`Inbox`, icon: InboxIcon, badge: unreadCount });

    if (navigationTeam && canManageTeam) {
      list.push({
        key: 'analytics',
        href: formatAnalyticsPath(navigationTeam.url),
        label: t`Analytics`,
        icon: BarChart3Icon,
      });
    } else if (
      !navigationTeam &&
      currentOrganisation &&
      canAccessOrganisationAnalytics(currentOrganisation.currentOrganisationRole)
    ) {
      list.push({
        key: 'analytics',
        href: formatOrganisationAnalyticsPath(currentOrganisation.url),
        label: t`Analytics`,
        icon: BarChart3Icon,
      });
    }

    return list;
  }, [navigationTeam, canManageTeam, currentOrganisation, unreadCount, t]);

  const workspaces = useMemo(
    () =>
      organisations.flatMap((organisation) =>
        organisation.teams.map((team) => ({
          url: team.url,
          name: team.name,
          organisationName: organisation.name,
        })),
      ),
    [organisations],
  );

  const settingsHref = canManageOrganisation
    ? `/o/${currentOrganisation?.url}/settings/general`
    : navigationTeam && canManageTeam
      ? `/t/${navigationTeam.url}/settings/general`
      : '/settings/profile';

  const isActive = (href: string) => pathname === href || pathname.startsWith(`${href}/`);

  const sheetHeight = () => sheetRef.current?.offsetHeight || window.innerHeight;

  const paint = useCallback((value: number) => {
    const el = sheetRef.current;

    offsetRef.current = value;

    if (!el) {
      return;
    }

    const height = el.offsetHeight || window.innerHeight;

    el.style.transform = `translate3d(0, ${value}px, 0)`;
    el.style.opacity = String(0.35 + 0.65 * Math.max(0, Math.min(1, 1 - value / height)));
  }, []);

  const openMenu = () => {
    stopRef.current();
    setMounted(true);
    setOpen(true);
  };

  const closeMenu = useCallback(
    (velocity = 0, spring: Spring = SNAP) => {
      stopRef.current();
      setOpen(false);

      stopRef.current = springTo(offsetRef.current, sheetHeight(), velocity, spring, paint, () => setMounted(false));
    },
    [paint],
  );

  // Rise from the bar once the sheet is in the page.
  useEffect(() => {
    if (!open || !mounted) {
      return;
    }

    paint(offsetRef.current || sheetHeight());
    stopRef.current = springTo(offsetRef.current, 0, 0, SNAP, paint);
  }, [open, mounted, paint]);

  // Lock the page behind the menu, and close on Escape.
  useEffect(() => {
    if (!open) {
      return;
    }

    const previous = document.documentElement.style.overflow;

    document.documentElement.style.overflow = 'hidden';

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        closeMenu();
      }
    };

    window.addEventListener('keydown', onKeyDown);

    return () => {
      document.documentElement.style.overflow = previous;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [open, closeMenu]);

  // A link inside the menu changed the page: drop the menu.
  useEffect(() => {
    if (open) {
      closeMenu();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pathname]);

  useEffect(() => {
    if (!mounted) {
      offsetRef.current = 0;
    }
  }, [mounted]);

  useEffect(() => () => stopRef.current(), []);

  // Drag down to close: 1:1 with the finger, rubber band upwards, the flick's velocity decides.
  const onPointerDown = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (event.pointerType === 'mouse' && event.button !== 0) {
      return;
    }

    stopRef.current();

    dragRef.current = {
      id: event.pointerId,
      startY: event.clientY,
      base: offsetRef.current,
      history: [{ t: event.timeStamp, y: event.clientY }],
      live: false,
    };
  };

  const onPointerMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    const drag = dragRef.current;

    if (!drag || drag.id !== event.pointerId) {
      return;
    }

    const dy = event.clientY - drag.startY;

    if (!drag.live) {
      if (Math.abs(dy) < 10) {
        return;
      }

      drag.live = true;
      event.currentTarget.setPointerCapture(event.pointerId);
    }

    drag.history.push({ t: event.timeStamp, y: event.clientY });

    if (drag.history.length > 6) {
      drag.history.shift();
    }

    const raw = drag.base + dy;

    paint(raw < 0 ? rubberBand(raw, sheetHeight()) : raw);
  };

  const onPointerEnd = () => {
    const drag = dragRef.current;

    dragRef.current = null;

    if (!drag?.live) {
      return;
    }

    const first = drag.history[0];
    const last = drag.history[drag.history.length - 1];
    const velocity = last.t > first.t ? ((last.y - first.y) / (last.t - first.t)) * 1000 : 0;

    if (offsetRef.current + projectVelocity(velocity) > sheetHeight() * 0.4 && velocity > -50) {
      closeMenu(velocity, FLICK);

      return;
    }

    stopRef.current = springTo(offsetRef.current, 0, velocity, FLICK, paint);
  };

  const handleSearch = () => {
    closeMenu();
    onSearch();
  };

  const tabs = items.slice(0, 3);

  const displayName = user.name || user.email;

  return (
    <>
      <nav className="as-tb md:hidden" aria-label={t`Navigation`}>
        {tabs.map((item) => {
          const active = !open && isActive(item.href);

          return (
            <Link
              key={item.key}
              to={item.href}
              className={cn('as-tab', active && 'on')}
              aria-current={active ? 'page' : undefined}
            >
              <span>
                <item.icon className="h-5 w-5" aria-hidden="true" />
                {item.badge ? <i>{item.badge > 99 ? '99+' : item.badge}</i> : null}
              </span>
              <span>{item.label}</span>
            </Link>
          );
        })}

        <button type="button" className="as-tab" onClick={onSearch}>
          <span>
            <SearchIcon className="h-5 w-5" aria-hidden="true" />
          </span>
          <span>
            <Trans>Search</Trans>
          </span>
        </button>

        <button
          type="button"
          className="as-mbtn"
          aria-label={open ? t`Close menu` : t`Open menu`}
          aria-expanded={open}
          onClick={() => (open ? closeMenu() : openMenu())}
        >
          {open ? (
            <XIcon className="h-6 w-6" aria-hidden="true" />
          ) : (
            <MenuIcon className="h-6 w-6" aria-hidden="true" />
          )}
        </button>
      </nav>

      {mounted && (
        <div ref={sheetRef} className="as-sheet md:hidden" role="dialog" aria-modal="true" aria-label={t`Menu`}>
          <div
            className="as-sh"
            onPointerDown={onPointerDown}
            onPointerMove={onPointerMove}
            onPointerUp={onPointerEnd}
            onPointerCancel={onPointerEnd}
          >
            <div className="as-grip">
              <span />
            </div>

            <div className="as-lg">
              <BrandingLogo className="h-9 w-auto text-white" />
            </div>
          </div>

          <div className="as-sc">
            <button type="button" className="as-sfield" onClick={handleSearch}>
              <SearchIcon className="h-[18px] w-[18px]" aria-hidden="true" />
              <span>
                <Trans>Search</Trans>
              </span>
            </button>

            <div className="as-quick">
              <Link to="/settings/profile">
                <UserIcon aria-hidden="true" />
                <Trans>Profile</Trans>
              </Link>

              <Link to={settingsHref}>
                <Settings2Icon aria-hidden="true" />
                <Trans>Settings</Trans>
              </Link>
            </div>

            <div className="as-sec">
              <Trans>Sections</Trans>
            </div>

            {items.map((item) => {
              const active = isActive(item.href);

              return (
                <Link
                  key={item.key}
                  to={item.href}
                  className={cn('as-row', active && 'on')}
                  aria-current={active ? 'page' : undefined}
                >
                  <span className="ic">
                    <item.icon aria-hidden="true" />
                  </span>
                  <span className="tx">
                    <b>{item.label}</b>
                  </span>
                  {item.badge ? <span className="as-badge">{item.badge > 99 ? '99+' : item.badge}</span> : null}
                </Link>
              );
            })}

            {workspaces.length > 1 && (
              <>
                <div className="as-sec">
                  <Trans>Teams</Trans>
                </div>

                {workspaces.map((workspace) => {
                  const active = navigationTeam?.url === workspace.url;

                  return (
                    <Link
                      key={workspace.url}
                      to={`/t/${workspace.url}`}
                      className={cn('as-row', active && 'on')}
                      aria-current={active ? 'true' : undefined}
                    >
                      <span className="ic">{workspace.name.slice(0, 1).toUpperCase()}</span>
                      <span className="tx">
                        <b>{workspace.name}</b>
                        {workspace.organisationName !== workspace.name ? (
                          <small>{workspace.organisationName}</small>
                        ) : null}
                      </span>
                    </Link>
                  );
                })}
              </>
            )}

            <div className="as-sec">
              <Trans>Account</Trans>
            </div>

            <Link to="/settings/profile" className={cn('as-row', isActive('/settings/profile') && 'on')}>
              <span className="ic">
                <UserIcon aria-hidden="true" />
              </span>
              <span className="tx">
                <b>{displayName}</b>
                {user.name ? <small>{user.email}</small> : null}
              </span>
              <ChevronRightIcon className="chv" aria-hidden="true" />
            </Link>

            {isAdmin(user) && (
              <Link to="/admin" className={cn('as-row', isActive('/admin') && 'on')}>
                <span className="ic">
                  <ShieldIcon aria-hidden="true" />
                </span>
                <span className="tx">
                  <b>
                    <Trans>Admin panel</Trans>
                  </b>
                </span>
                <ChevronRightIcon className="chv" aria-hidden="true" />
              </Link>
            )}

            <div className="as-row as-row-static">
              <span className="tx">
                <b>
                  <Trans>Language</Trans>
                </b>
              </span>
              <AfterLanguageToggle />
            </div>

            <button type="button" className="as-row out" onClick={async () => authClient.signOut()}>
              <span className="ic">
                <LogOutIcon aria-hidden="true" />
              </span>
              <span className="tx">
                <b>
                  <Trans>Sign Out</Trans>
                </b>
              </span>
            </button>

            <p className="as-legal">
              © {new Date().getFullYear()} <Trans>Aftergroup Ltd.</Trans> <Trans>All rights reserved.</Trans>
              <br />
              {/* AGPL-3.0 §13: network users must be offered the source; kept here, out of the page footer. */}
              <a href="https://github.com/aftergroup/aftersign" target="_blank" rel="noopener">
                <Trans>Source code and licence (AGPL-3.0)</Trans>
              </a>
            </p>
          </div>
        </div>
      )}
    </>
  );
};
