# Aftersign

Aftersign is the electronic signature service of [Aftergroup](https://aftergroup.org), running at
[sign.aftergroup.org](https://sign.aftergroup.org). It is used to send offers, vendor contracts and other
documents for electronic signature, with a full audit log attached to every signed PDF.

Aftersign offers simple electronic signatures under Regulation (EU) No 910/2014 (eIDAS). All data is
hosted in the EU.

## Based on Documenso

Aftersign is a fork of [Documenso](https://github.com/documenso/documenso) Community Edition, the open
source document signing platform built by Documenso, Inc. and its contributors. We are grateful for their
work. Aftersign is not affiliated with or endorsed by Documenso, Inc., and "Documenso" is their trademark.

Our changes are kept in a thin layer so upstream releases merge cleanly:

- `docker/aftersign/`: Coolify compose file and the OpenBao secret loader
- `packages/ui/styles/aftersign.css`, `packages/lib/constants/aftersign.ts`: brand tokens and names
- `apps/remix/.bin/aftersign-brand-catalogs.mjs`: rebrands translated strings at build time and replaces upstream
  legal wording that does not apply to EU simple electronic signatures
- `packages/lib/translations/bg/`: Bulgarian translation
- `apps/remix/app/components/aftersign/`: footer with the source code link

For development setup, see the upstream
[Documenso documentation](https://docs.documenso.com/developers/local-development).

## License

Aftersign, like Documenso Community Edition, is licensed under the
[GNU Affero General Public License v3.0](LICENSE). The complete source code of the running service is
available in this repository, and the app footer links here.
