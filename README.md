# Aftersign

Aftersign is the electronic signature service of [Aftergroup](https://aftergroup.org), running at
[sign.aftergroup.org](https://sign.aftergroup.org). It is used to send offers, vendor contracts and other
documents for electronic signature, with a full audit log attached to every signed PDF.

Aftersign offers simple electronic signatures under Regulation (EU) No 910/2014 (eIDAS). All data is
hosted in the EU.

## Open source

Aftersign is a modified version of an open source document signing platform and is licensed under the
[AGPL-3.0](LICENSE). The copyright of the original authors is in the licence and in the history of this repository.
They are not affiliated with Aftersign and do not endorse it. We are grateful for their work.

Our changes are kept in a thin layer so upstream releases merge cleanly:

- `docker/aftersign/`: Coolify compose file and the OpenBao secret loader
- `packages/ui/styles/aftersign.css`, `packages/lib/constants/aftersign.ts`: brand tokens and names
- `apps/remix/.bin/aftersign-brand-catalogs.mjs`: rebrands translated strings at build time and replaces upstream
  legal wording that does not apply to EU simple electronic signatures
- `packages/lib/translations/bg/`: Bulgarian translation
- `apps/remix/app/components/aftersign/`: footer with the source code link

## Customer setups

After a purchase the customer portal calls `PUT /api/aftersign/setups/<id>` with `Authorization: Bearer <MAO_SETUP_KEY>`
and everything the setup should be. Repeating the call is safe. Without `MAO_SETUP_KEY` the call answers 404.

- One customer is one organisation, and each bought venue is a team in it. The seats of the running venues add up.
- The admin has no password: they sign in with an After account that uses the same email. The people they invite do
  too. Neither has to be in the access check for our own team, and neither joins our workspace.
- Buying fewer seats throws nobody out, but nobody new gets in until enough people are removed. When the portal names
  a new admin and there is no free seat, they take the seat of the former one.
- Someone who left our team cannot come back in through a customer's invitation.
- A stopped venue can be read but not changed. People who already got a document can still sign it. A team the
  customer made themselves is open while any of their venues runs.
- Customers cannot make or delete organisations here, because one made by hand has no seat limit.

The rules live in `packages/lib/server-only/aftersign/customer-setup.ts` and `customer-access.ts`, and
`packages/trpc/server/aftersign-stopped.ts` lists what a stopped customer may still do. A new route that changes
something and takes neither a team nor an `organisationId` has to call `assertNotStopped` itself.

The tests in `packages/app-tests/e2e/organisations/customer-setup.spec.ts` bring their own sign-in service. They need
these settings on both the server and the test run, and are skipped without them:

```
MAO_SETUP_KEY="any-value"
NEXT_PRIVATE_OIDC_WELL_KNOWN="http://localhost:4599/.well-known/openid-configuration"
NEXT_PRIVATE_OIDC_CLIENT_ID="test"
NEXT_PRIVATE_OIDC_CLIENT_SECRET="test"
NEXT_PRIVATE_SIGNIN_ACCESS_URL="http://localhost:4599/access"
```

## Development

`npm install`, copy `.env.example` to `.env`, then `npm run prisma:migrate-deploy`, `npm run prisma:seed` and
`npm run dev`. The app opens on `http://localhost:3000`. See [ARCHITECTURE.md](ARCHITECTURE.md) for the layout.

## License

Aftersign is licensed under the [GNU Affero General Public License v3.0](LICENSE). The complete source code of the
running service is available in this repository, and the app's side menu links here.
