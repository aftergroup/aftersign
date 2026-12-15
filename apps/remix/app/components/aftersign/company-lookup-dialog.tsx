import type { TAftersignCompany } from '@documenso/lib/server-only/aftersign/company-lookup';
import { isValidEik } from '@documenso/lib/utils/aftersign-eik';
import { trpc } from '@documenso/trpc/react';
import { Alert, AlertDescription } from '@documenso/ui/primitives/alert';
import { Button } from '@documenso/ui/primitives/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@documenso/ui/primitives/dialog';
import { Input } from '@documenso/ui/primitives/input';
import type { MessageDescriptor } from '@lingui/core';
import { msg } from '@lingui/core/macro';
import { Trans, useLingui } from '@lingui/react/macro';
import { CheckIcon, PlusIcon } from 'lucide-react';
import { type FormEvent, useRef, useState } from 'react';

type CompanyLookupDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Names already on the recipient list, so the same person is not added twice. */
  existingNames: string[];
  /** False when the recipient limit is reached. */
  canAddMore: boolean;
  onAddSigner: (name: string) => void;
};

const ERROR_MESSAGES = {
  invalid: msg`This is not a valid ЕИК. Check the digits and try again.`,
  not_found: msg`No company with this ЕИК was found in the Commercial Register.`,
  unavailable: msg`The Commercial Register cannot be reached right now. Add the signer by hand or try again later.`,
} satisfies Record<string, MessageDescriptor>;

/**
 * Aftersign: type a Bulgarian company's ЕИК, see who can sign for it in the Commercial Register and add
 * them as signers. The register has no email addresses, so the sender still types those.
 */
export const CompanyLookupDialog = ({
  open,
  onOpenChange,
  existingNames,
  canAddMore,
  onAddSigner,
}: CompanyLookupDialogProps) => {
  const { t } = useLingui();
  const trpcUtils = trpc.useUtils();

  const [eik, setEik] = useState('');
  const [isSearching, setIsSearching] = useState(false);
  const [error, setError] = useState<MessageDescriptor | null>(null);
  const [company, setCompany] = useState<TAftersignCompany | null>(null);

  // Counts searches, so an answer that arrives after the dialog was closed or a newer search began is dropped.
  const searchId = useRef(0);

  const isNameOnList = (name: string) =>
    existingNames.some((existing) => existing.trim().toLowerCase() === name.trim().toLowerCase());

  const onSearch = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    event.stopPropagation();

    setCompany(null);

    if (!isValidEik(eik)) {
      setError(ERROR_MESSAGES.invalid);

      return;
    }

    setError(null);
    setIsSearching(true);

    searchId.current += 1;

    const currentSearchId = searchId.current;

    try {
      const result = await trpcUtils.recipient.company.lookup.fetch({ eik });

      if (currentSearchId !== searchId.current) {
        return;
      }

      if (result.status === 'found') {
        setCompany(result.company);
      } else {
        setError(ERROR_MESSAGES[result.status]);
      }
    } catch (_err) {
      if (currentSearchId === searchId.current) {
        setError(ERROR_MESSAGES.unavailable);
      }
    } finally {
      if (currentSearchId === searchId.current) {
        setIsSearching(false);
      }
    }
  };

  const onDialogOpenChange = (value: boolean) => {
    if (!value) {
      searchId.current += 1;
      setIsSearching(false);
      setEik('');
      setError(null);
      setCompany(null);
    }

    onOpenChange(value);
  };

  return (
    <Dialog open={open} onOpenChange={onDialogOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>
            <Trans>Add signer by ЕИК</Trans>
          </DialogTitle>
          <DialogDescription>
            <Trans>Enter the company's ЕИК to see who can sign for it according to the Commercial Register.</Trans>
          </DialogDescription>
        </DialogHeader>

        <form className="flex flex-row items-start gap-2" onSubmit={onSearch}>
          <Input
            className="flex-1"
            inputMode="numeric"
            autoComplete="off"
            maxLength={20}
            placeholder={t`ЕИК, 9 or 13 digits`}
            aria-label={t`ЕИК`}
            data-testid="company-lookup-eik"
            value={eik}
            onChange={(event) => setEik(event.target.value)}
          />

          <Button type="submit" loading={isSearching} disabled={!eik.trim()}>
            <Trans>Search</Trans>
          </Button>
        </form>

        {error && (
          <Alert variant="destructive">
            <AlertDescription>{t(error)}</AlertDescription>
          </Alert>
        )}

        {company && (
          <div className="space-y-3" data-testid="company-lookup-result">
            <div>
              <p className="font-medium text-foreground">
                {company.legalName}
                {company.legalForm ? ` ${company.legalForm}` : ''}
              </p>
              <p className="text-muted-foreground text-sm">
                <Trans>ЕИК {company.eik}</Trans>
              </p>
            </div>

            {company.active === false && (
              <Alert variant="warning">
                <AlertDescription>
                  <Trans>The register does not show this company as active. Check before you send.</Trans>
                </AlertDescription>
              </Alert>
            )}

            {company.managers.length === 0 && (
              <p className="text-muted-foreground text-sm">
                <Trans>The register lists no representatives for this company. Add the signer by hand.</Trans>
              </p>
            )}

            {company.managers.length > 0 && (
              <ul className="divide-y divide-border rounded-lg border border-border">
                {company.managers.map((manager) => {
                  const isAdded = isNameOnList(manager.name);

                  return (
                    <li key={manager.name} className="flex flex-row items-center justify-between gap-3 px-3 py-2">
                      <div className="min-w-0">
                        <p className="truncate text-foreground text-sm">{manager.name}</p>
                        <p className="text-muted-foreground text-xs">{manager.role}</p>
                      </div>

                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        className="shrink-0"
                        disabled={isAdded || !canAddMore}
                        onClick={() => onAddSigner(manager.name)}
                      >
                        {isAdded ? (
                          <>
                            <CheckIcon className="mr-1 -ml-1 h-4 w-4" />
                            <Trans>Added</Trans>
                          </>
                        ) : (
                          <>
                            <PlusIcon className="mr-1 -ml-1 h-4 w-4" />
                            <Trans>Add</Trans>
                          </>
                        )}
                      </Button>
                    </li>
                  );
                })}
              </ul>
            )}

            {company.managers.length > 1 && (
              <p className="text-muted-foreground text-xs">
                <Trans>
                  The register does not say here whether they sign together or separately. Add everyone who has to sign.
                </Trans>
              </p>
            )}

            <p className="text-muted-foreground text-xs">
              <Trans>The register has no email addresses. Type each signer's email after you add them.</Trans>
            </p>
          </div>
        )}

        <DialogFooter>
          <Button type="button" variant="secondary" onClick={() => onDialogOpenChange(false)}>
            <Trans>Done</Trans>
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};
