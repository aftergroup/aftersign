const TEAM_URL_MAX_LENGTH = 30;

/**
 * The Bulgarian letters follow the official transliteration (Закон за транслитерацията), the rest
 * cover names in the neighbouring Cyrillic alphabets.
 */
const CYRILLIC_TO_LATIN: Record<string, string> = {
  а: 'a',
  б: 'b',
  в: 'v',
  г: 'g',
  д: 'd',
  е: 'e',
  ж: 'zh',
  з: 'z',
  и: 'i',
  й: 'y',
  к: 'k',
  л: 'l',
  м: 'm',
  н: 'n',
  о: 'o',
  п: 'p',
  р: 'r',
  с: 's',
  т: 't',
  у: 'u',
  ф: 'f',
  х: 'h',
  ц: 'ts',
  ч: 'ch',
  ш: 'sh',
  щ: 'sht',
  ъ: 'a',
  ь: 'y',
  ю: 'yu',
  я: 'ya',
  ё: 'yo',
  ы: 'y',
  э: 'e',
  ђ: 'dj',
  ѓ: 'gj',
  є: 'ye',
  ѕ: 'dz',
  і: 'i',
  ї: 'yi',
  ј: 'j',
  љ: 'lj',
  њ: 'nj',
  ћ: 'c',
  ќ: 'kj',
  џ: 'dz',
  ґ: 'g',
};

/**
 * Suggests a team URL for a team name, using only characters that `ZTeamUrlSchema` accepts.
 *
 * The result can still be too short, or empty when the name has no usable letters or digits.
 */
export const mapTextToTeamUrl = (text: string) => {
  // Cyrillic goes first: NFD would split "й" into "и" and an accent.
  const latinText = text
    .normalize('NFC')
    .toLowerCase()
    .replace(/ия(?!\p{L})/gu, 'ia')
    .replace(/\p{Script=Cyrillic}/gu, (letter) => CYRILLIC_TO_LATIN[letter] ?? '');

  return latinText
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9_]+/g, '-')
    .replace(/[-_]{2,}/g, '-')
    .slice(0, TEAM_URL_MAX_LENGTH)
    .replace(/^[-_]+|[-_]+$/g, '');
};
