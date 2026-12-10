import { useOptionalCurrentOrganisation } from '@documenso/lib/client-only/providers/organisation';
import { STATS_COUNT_CAP } from '@documenso/lib/constants/document';
import { ExtendedDocumentStatus } from '@documenso/prisma/types/extended-document-status';
import type { TFindDocumentsInternalResponse } from '@documenso/trpc/server/document-router/find-documents-internal.types';
import { cn } from '@documenso/ui/lib/utils';
import type { MessageDescriptor } from '@lingui/core';
import { msg } from '@lingui/core/macro';
import { useLingui } from '@lingui/react';
import { OrganisationType } from '@prisma/client';
import { CheckCircle2Icon, ClockIcon, FileIcon, type LucideIcon, PenLineIcon } from 'lucide-react';
import { useQueryStates } from 'nuqs';

import { documentsSearchParams } from '~/utils/documents-search-params';

export type DocumentsStatusOverviewProps = {
  stats: TFindDocumentsInternalResponse['stats'];
};

/**
 * Where every document stands, at a glance. Each tile is also the status filter:
 * tap one to see only those documents, tap it again to see everything.
 */
export const DocumentsStatusOverview = ({ stats }: DocumentsStatusOverviewProps) => {
  const { _ } = useLingui();

  const organisation = useOptionalCurrentOrganisation();

  const [{ status }, setSearchParams] = useQueryStates(
    {
      status: documentsSearchParams.status,
      page: documentsSearchParams.page,
    },
    { history: 'push' },
  );

  const tiles = TILES.filter(
    (tile) => !(organisation?.type === OrganisationType.PERSONAL && tile.status === ExtendedDocumentStatus.INBOX),
  );

  return (
    <div className="mt-6 grid grid-cols-2 gap-3 lg:grid-cols-4" data-testid="documents-status-overview">
      {tiles.map((tile) => {
        const isSelected = status === tile.status;
        const count = stats[tile.status];

        return (
          <button
            key={tile.status}
            type="button"
            aria-pressed={isSelected}
            onClick={() => void setSearchParams({ status: isSelected ? null : tile.status, page: null })}
            className={cn(
              'flex flex-col items-start rounded-lg border border-border bg-card px-4 py-3 text-left transition-colors duration-150 hover:bg-muted/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
              isSelected && 'border-documenso bg-documenso/10 hover:bg-documenso/10',
            )}
          >
            <span className="flex w-full items-center justify-between gap-2 text-muted-foreground text-xs">
              <span className="truncate">{_(tile.label)}</span>
              <tile.icon className={cn('h-4 w-4 shrink-0', isSelected && 'text-documenso')} aria-hidden="true" />
            </span>

            <span className="mt-1 font-semibold text-2xl text-foreground tabular-nums leading-tight">
              {count >= STATS_COUNT_CAP ? `${STATS_COUNT_CAP.toLocaleString()}+` : count}
            </span>
          </button>
        );
      })}
    </div>
  );
};

const TILES: { status: ExtendedDocumentStatus; label: MessageDescriptor; icon: LucideIcon }[] = [
  { status: ExtendedDocumentStatus.INBOX, label: msg`Waiting for you`, icon: PenLineIcon },
  { status: ExtendedDocumentStatus.PENDING, label: msg`Waiting on others`, icon: ClockIcon },
  { status: ExtendedDocumentStatus.DRAFT, label: msg`Drafts`, icon: FileIcon },
  { status: ExtendedDocumentStatus.COMPLETED, label: msg`Finished`, icon: CheckCircle2Icon },
];
