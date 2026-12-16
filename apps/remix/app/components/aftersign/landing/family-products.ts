/**
 * The Aftergroup product family, as managed in the Command Center.
 *
 * Names, links, order and which site shows what live in the Products table
 * of the Command Center (cc.aftergroup.org). This file reads them from
 * the public endpoint at runtime, so reordering or hiding a product in CC
 * changes every site without a redeploy. FALLBACK is the same list bundled
 * into the site: it renders first and stays if the endpoint cannot be reached.
 *
 * The same file is copied into every family site; keep the copies identical.
 */
import { useEffect, useState } from 'react';

export const PRODUCTS_ENDPOINT = 'https://cc.aftergroup.org/api/products';

export type FamilySite = 'family' | 'aftergroup' | 'afterteam' | 'martinkosev';

export interface FamilyProduct {
  name: string;
  slug: string;
  url: string | null;
  order: number;
  status: 'live' | 'building';
  kind: 'product' | 'studio' | 'group';
  short: { en: string; bg: string };
  /** One switch per site; CC adds a key for every "<Name> Site" column. */
  sites: Partial<Record<FamilySite, boolean>> & Record<string, boolean | undefined>;
}

const p = (
  order: number,
  name: string,
  url: string,
  status: FamilyProduct['status'],
  kind: FamilyProduct['kind'],
  en: string,
  bg: string,
  sites: [boolean, boolean, boolean, boolean],
  slug = name.toLowerCase(),
): FamilyProduct => ({
  name,
  slug,
  url,
  order,
  status,
  kind,
  short: { en, bg },
  sites: { family: sites[0], aftergroup: sites[1], afterteam: sites[2], martinkosev: sites[3] },
});

/** Snapshot of the CC table on 2026-12-09. [family footer, aftergroup.org, afterteam.com, martinkosev.com] */
export const FALLBACK: FamilyProduct[] = [
  p(10, 'Afterbot', 'https://afterbot.io', 'live', 'product', 'Talk to your business', 'Говорете с бизнеса си', [true, true, true, true]),
  p(20, 'Afterhub', 'https://afterhub.org', 'live', 'product', 'The AI CRM that fills itself in', 'AI CRM, което се попълва само', [true, true, true, true]),
  p(30, 'Afterbook', 'https://afterbook.bg', 'live', 'product', 'Find and book the night out', 'Намерете и резервирайте вечерта', [true, true, true, true]),
  p(35, 'Afterteam (agency)', 'https://afterteam.com', 'live', 'studio', 'The studio behind every product', 'Студиото зад всеки продукт', [true, true, false, true], 'afterteam'),
  p(40, 'Aftermenu', 'https://aftermenu.com', 'live', 'product', 'QR and NFC menus with ordering', 'QR и NFC менюта с поръчки', [true, true, true, true]),
  p(50, 'Afterdata', 'https://afterdata.live', 'live', 'product', 'Your business data in clear reports', 'Данните за бизнеса ви в ясни отчети', [true, true, true, true]),
  p(55, 'Aftercount', 'https://aftergroup.org/aftercount', 'live', 'product', 'Cloud accounting for Bulgarian companies', 'Онлайн счетоводство за български фирми', [true, true, true, true]),
  p(60, 'Aftergeo', 'https://aftergeo.com', 'live', 'product', 'Location intelligence', 'Всичко за даден адрес', [true, true, true, true]),
  p(70, 'Afterspeak', 'https://afterspeak.com', 'live', 'product', 'Trade opportunities and connections', 'Бизнес възможности и контакти', [true, true, true, true]),
  p(75, 'GameAML', 'https://gameaml.com', 'live', 'product', 'AML compliance for gambling operators', 'AML проверки за хазартни оператори', [true, true, true, true]),
  p(80, 'AfterRPA', 'https://rpa.aftergroup.org', 'live', 'product', 'Bots for portals with no API', 'Ботове за портали без API', [true, true, true, true]),
  p(110, 'Afterjobs', 'https://aftergroup.org/afterjobs', 'building', 'product', 'Job boards for companies', 'Сайтове за работа за компании', [true, true, true, true]),
  p(990, 'Matrix', 'https://matrix.aftergroup.org', 'live', 'product', 'Decide faster, with every option scored', 'По-бързи решения с оценка на всеки вариант', [true, true, true, true], 'aftermatrix'),
  p(1000, 'Aftergroup', 'https://aftergroup.org', 'live', 'group', 'The group', 'Групата', [true, false, false, false]),
];

const STORAGE_KEY = 'ag-family-products';
let memo: FamilyProduct[] | null = null;
let inflight: Promise<FamilyProduct[] | null> | null = null;

function readStored(): FamilyProduct[] | null {
  try {
    const raw = sessionStorage.getItem(STORAGE_KEY);
    return raw ? (JSON.parse(raw) as FamilyProduct[]) : null;
  } catch {
    return null;
  }
}

function load(): Promise<FamilyProduct[] | null> {
  if (memo) return Promise.resolve(memo);
  if (!inflight) {
    inflight = fetch(PRODUCTS_ENDPOINT)
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        const list = Array.isArray(data?.products) ? (data.products as FamilyProduct[]) : null;
        if (list && list.length) {
          memo = list;
          try {
            sessionStorage.setItem(STORAGE_KEY, JSON.stringify(list));
          } catch {
            /* storage unavailable */
          }
        }
        return memo;
      })
      .catch(() => null)
      .finally(() => {
        inflight = null;
      });
  }
  return inflight;
}

/**
 * Products for one site, in CC order. `exclude` drops slugs, usually the
 * site's own product, so a site does not link to itself.
 */
export function useFamilyProducts(site: FamilySite, exclude: string[] = []): FamilyProduct[] {
  const [all, setAll] = useState<FamilyProduct[]>(() => memo ?? FALLBACK);

  useEffect(() => {
    const stored = memo ?? readStored();
    if (stored) setAll(stored);
    let alive = true;
    load().then((list) => {
      if (alive && list) setAll(list);
    });
    return () => {
      alive = false;
    };
  }, []);

  return all
    .filter((x) => x.sites?.[site] && !exclude.includes(x.slug))
    .sort((a, b) => a.order - b.order);
}
