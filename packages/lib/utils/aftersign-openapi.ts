import { NEXT_PUBLIC_WEBAPP_URL } from '../constants/app';

/**
 * Endpoint descriptions come from upstream and stay as they are in the code, so that updates merge cleanly.
 * The API reference people see gets our name, and no links to a site that is not ours.
 */
export const brandOpenApiDocument = <T extends object>(document: T): T => {
  return JSON.parse(JSON.stringify(document), (_key, value: unknown) => {
    if (typeof value !== 'string') {
      return value;
    }

    return value
      .replace(/ See https:\/\/docs\.documenso\.com\/\S+ for the migration guide\./g, '')
      .replace(
        /For more details, see https:\/\/docs\.documenso\.com[\w/-]*\./g,
        `The current API replaces it: ${NEXT_PUBLIC_WEBAPP_URL()}/api/v1/openapi.json.`,
      )
      .replace(/Documenso/g, 'Aftersign');
  });
};

type OpenApiDocumentParts = {
  paths?: Record<string, unknown>;
  components?: { schemas?: Record<string, unknown> };
};

/**
 * The reference anyone can read, also on apidocs.aftergroup.org, is for customers. Managing the whole instance
 * needs a token only our own admins can make, so those endpoints are in a reference of their own.
 */
export const withoutAdminEndpoints = <T extends OpenApiDocumentParts>(document: T): T => {
  const paths = Object.fromEntries(
    Object.entries(document.paths ?? {}).filter(([path]) => !path.startsWith('/admin/')),
  );

  const usedSchemas = JSON.stringify(paths);

  const schemas = Object.fromEntries(
    Object.entries(document.components?.schemas ?? {}).filter(([name]) =>
      usedSchemas.includes(`"#/components/schemas/${name}"`),
    ),
  );

  return { ...document, paths, components: { ...document.components, schemas } };
};
