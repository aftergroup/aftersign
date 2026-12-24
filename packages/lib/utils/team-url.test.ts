import { ZTeamUrlSchema } from '@documenso/trpc/server/team-router/schema';
import { describe, expect, it } from 'vitest';

import { mapTextToTeamUrl } from './team-url';

describe('mapTextToTeamUrl', () => {
  it.each([
    ['Счетоводство', 'schetovodstvo'],
    ['Къща за гости „Щъркел“', 'kashta-za-gosti-shtarkel'],
    ['Майстор Йордан', 'maystor-yordan'],
    ['Фотография София', 'fotografia-sofia'],
    ['Café Ünique', 'cafe-unique'],
    ['Sales & Marketing (2026)', 'sales-marketing-2026'],
    ['  my__team - one ', 'my-team-one'],
    ['back_office', 'back_office'],
  ])('turns %s into %s, which the team schema accepts', (name, url) => {
    expect(mapTextToTeamUrl(name)).toBe(url);
    expect(ZTeamUrlSchema.safeParse(url).success).toBe(true);
  });

  it('cuts a long name to an address that is still accepted', () => {
    const url = mapTextToTeamUrl('Счетоводство и човешки ресурси на дружеството');

    expect(url).toBe('schetovodstvo-i-choveshki-resu');
    expect(ZTeamUrlSchema.safeParse(url).success).toBe(true);

    // The cut lands right after a dash here.
    expect(mapTextToTeamUrl(`${'a'.repeat(29)} team`)).toBe('a'.repeat(29));
  });

  it('gives an empty address when nothing in the name can be used', () => {
    expect(mapTextToTeamUrl('!!! ???')).toBe('');
  });
});
