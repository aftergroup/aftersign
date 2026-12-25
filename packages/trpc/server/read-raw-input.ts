import { AppError, AppErrorCode } from '@documenso/lib/errors/app-error';

const parseJson = (value: unknown): unknown => {
  try {
    return JSON.parse(String(value));
  } catch {
    return null;
  }
};

const isRecord = (value: unknown): value is Record<string, unknown> => typeof value === 'object' && value !== null;

/**
 * The fields of a request before validation. A form carries them as JSON in `payload`: the app sends a
 * `FormData`, while the API handler has already turned it into an object. A form route
 * also takes a `payload` that is an object already.
 */
export const readRawInput = (rawInput: unknown): Record<string, unknown> => {
  if (rawInput instanceof FormData) {
    return readRawInput(parseJson(rawInput.get('payload')));
  }

  if (!isRecord(rawInput)) {
    return {};
  }

  if (rawInput.payload === undefined) {
    return rawInput;
  }

  const { payload: rawPayload, ...fields } = rawInput;
  const parsedPayload = typeof rawPayload === 'string' ? parseJson(rawPayload) : rawPayload;
  const payload = isRecord(parsedPayload) ? parsedPayload : {};

  // A route reads either the payload or the fields next to it, and this check cannot tell which. A request
  // that sends both could show one team to the check and another to the route.
  if (Object.keys(payload).some((key) => key in fields)) {
    throw new AppError(AppErrorCode.INVALID_REQUEST, {
      message: 'The same field is in the payload and next to it',
    });
  }

  return { ...fields, ...payload };
};
