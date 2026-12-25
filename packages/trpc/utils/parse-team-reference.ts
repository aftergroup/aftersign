/**
 * The API reads a team reference from the address, where an ID arrives as text. A URL may be all digits
 * too, and then the ID wins.
 */
export const parseTeamReference = (reference: string | number) => {
  return /^\d+$/.test(String(reference)) ? Number(reference) : reference;
};
