import { z } from 'zod';

/**
 * Optional fields of a GET endpoint. The address carries only text, so a list with one entry arrives as
 * that entry, and `false` arrives as a word that would count as true. The casts keep the types that callers
 * in the app see.
 */
export const zQueryArray = <T extends z.ZodTypeAny>(item: T) => {
  // eslint-disable-next-line @typescript-eslint/consistent-type-assertions
  return z.preprocess(
    (value) => (typeof value === 'string' ? [value] : value),
    z.array(item).optional(),
  ) as unknown as z.ZodOptional<z.ZodArray<T>>;
};

export const zQueryBoolean = () => {
  // eslint-disable-next-line @typescript-eslint/consistent-type-assertions
  return z.preprocess((value) => {
    if (value === 'true' || value === 'false') {
      return value === 'true';
    }

    return value;
  }, z.boolean().optional()) as unknown as z.ZodOptional<z.ZodBoolean>;
};

/** A path or query field that is neither plain text nor a number, which the API generator refuses otherwise. */
export const zQueryValue = <T extends z.ZodTypeAny>(schema: T) => {
  // eslint-disable-next-line @typescript-eslint/consistent-type-assertions
  return z.preprocess((value) => value, schema) as unknown as T;
};
