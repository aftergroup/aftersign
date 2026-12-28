import { Callout } from 'fumadocs-ui/components/callout';

/**
 * Deprecation banner steering API consumers away from the legacy document and
 * template create endpoints and towards the unified Envelope API.
 *
 * Registered globally in `mdx-components.tsx`, so it can be used in any MDX page
 * as `<EnvelopeWarning />` without an explicit import.
 */
export function EnvelopeWarning() {
  return (
    <Callout type="error">
      <strong>Documents and templates are being deprecated and replaced by envelopes.</strong> Use the endpoints under{' '}
      <code>/envelope</code> for both.
    </Callout>
  );
}
