import type { ColumnDef } from '@tanstack/react-table';
import { Download, Pencil, Plus, Trash2, Upload } from 'lucide-react';
import { useMemo, useState } from 'react';
import { Link } from 'react-router';

import { ConfirmDialog } from '@/components/confirm-dialog';
import { DataTable } from '@/components/data-table';
import { ErrorState } from '@/components/error-state';
import { PageHeader } from '@/components/page-header';
import { DemoNotice } from '@/components/section';
import { StatusBadge } from '@/components/status-badge';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { usePermissions } from '@/features/access/hooks/use-permissions';
import { BookDialog } from '@/features/library/components/book-dialog';
import { useBooks, useLibraryMutations } from '@/features/library/hooks';
import { BOOK_CATEGORIES, type Book } from '@/features/library/types';
import { downloadCsv } from '@/lib/csv';
import { formatINR } from '@/lib/format';
import { cn } from '@/lib/utils';

const ANY = '__any__';

export function BookCataloguePage() {
  const perms = usePermissions();
  const canEdit = perms.has('library:catalogue');
  const [category, setCategory] = useState<Book['category']>();
  const [onlyAvailable, setOnlyAvailable] = useState(false);
  const [dialog, setDialog] = useState<{ open: boolean; book?: Book }>({ open: false });
  const [removing, setRemoving] = useState<Book>();
  const [showImportNotice, setShowImportNotice] = useState(false);

  const books = useBooks({ category });
  const { removeBook } = useLibraryMutations();

  const rows = useMemo(() => (books.data ?? []).filter((b) => !onlyAvailable || b.available > 0), [books.data, onlyAvailable]);
  const totalCopies = rows.reduce((a, b) => a + b.copies, 0);

  const columns = useMemo<ColumnDef<Book>[]>(
    () => [
      { accessorKey: 'accNo', header: 'Acc no', cell: ({ getValue }) => <span className="font-mono text-xs">{getValue<string>()}</span>, size: 100 },
      {
        accessorKey: 'title',
        header: 'Title',
        cell: ({ row }) => (
          <div className="min-w-0">
            <div className="truncate font-medium">{row.original.title}</div>
            {row.original.publisher || row.original.isbn ? (
              <div className="truncate text-xs text-muted-foreground">
                {[row.original.publisher, row.original.isbn ? `ISBN ${row.original.isbn}` : undefined].filter(Boolean).join(' · ')}
              </div>
            ) : null}
          </div>
        ),
      },
      { accessorKey: 'author', header: 'Author' },
      { accessorKey: 'category', header: 'Category', cell: ({ getValue }) => <StatusBadge status={getValue<string>()} />, size: 120 },
      { accessorKey: 'copies', header: 'Copies', cell: ({ getValue }) => <span className="tabular">{getValue<number>()}</span>, size: 80 },
      {
        accessorKey: 'available',
        header: 'Available',
        cell: ({ getValue }) => {
          const n = getValue<number>();
          return <span className={cn('tabular font-medium', n === 0 && 'text-destructive')}>{n}</span>;
        },
        size: 90,
      },
      { accessorKey: 'shelf', header: 'Shelf', size: 80 },
      { accessorKey: 'price', header: 'Price', cell: ({ getValue }) => <span className="tabular">{formatINR(getValue<number>())}</span>, size: 90 },
      ...(canEdit
        ? [
            {
              id: 'actions',
              header: '',
              enableSorting: false,
              size: 90,
              cell: ({ row }) => (
                <div className="flex justify-end gap-1">
                  <Button variant="ghost" size="icon-sm" aria-label={`Edit ${row.original.title}`} onClick={() => setDialog({ open: true, book: row.original })} data-testid="book-edit">
                    <Pencil />
                  </Button>
                  <Button variant="ghost" size="icon-sm" className="text-destructive hover:text-destructive" aria-label={`Remove ${row.original.title}`} onClick={() => setRemoving(row.original)} data-testid="book-remove">
                    <Trash2 />
                  </Button>
                </div>
              ),
            } satisfies ColumnDef<Book>,
          ]
        : []),
    ],
    [canEdit],
  );

  const exportCsv = () => {
    downloadCsv(
      'library-catalogue',
      ['Acc no', 'Title', 'Author', 'Category', 'ISBN', 'Publisher', 'Copies', 'Available', 'Shelf', 'Price', 'Added on'],
      rows.map((b) => [b.accNo, b.title, b.author, b.category, b.isbn, b.publisher, b.copies, b.available, b.shelf, b.price, b.addedOn]),
    );
  };

  if (books.isError) return <ErrorState onRetry={() => books.refetch()} />;

  return (
    <>
      <PageHeader
        eyebrow="Library"
        title="Book Catalogue"
        description={`${rows.length} titles · ${totalCopies} copies${category ? ` in ${category}` : ''}. Search by title, author, accession number or ISBN.`}
        actions={
          <>
            <Button variant="outline" onClick={exportCsv} disabled={!rows.length} data-testid="catalogue-export">
              <Download /> Export CSV
            </Button>
            {canEdit ? (
              <>
                <Button variant="outline" onClick={() => setShowImportNotice((v) => !v)} aria-expanded={showImportNotice} data-testid="catalogue-import">
                  <Upload /> Bulk import
                </Button>
                <Button onClick={() => setDialog({ open: true })} data-testid="add-book">
                  <Plus /> Add book
                </Button>
              </>
            ) : null}
          </>
        }
      />

      {showImportNotice ? (
        <DemoNotice className="mb-4">
          Bulk catalogue import runs through the shared importer. Prepare a CSV with the columns from the export and{' '}
          <Link to="/settings/import" className="font-semibold underline underline-offset-2">
            open Settings → Import
          </Link>{' '}
          to upload it.
        </DemoNotice>
      ) : null}

      <DataTable
        columns={columns}
        data={rows}
        loading={books.isLoading}
        searchPlaceholder="Search catalogue"
        getRowId={(b) => b.id}
        emptyTitle="No books match"
        emptyDescription={onlyAvailable ? 'Every matching title is fully issued. Turn off "Only available".' : 'Try another category or add a book.'}
        testId="catalogue-table"
        initialSorting={[{ id: 'title', desc: false }]}
        toolbar={
          <>
            <Select value={category ?? ANY} onValueChange={(v) => setCategory(v === ANY ? undefined : (v as Book['category']))}>
              <SelectTrigger className="w-[160px]" aria-label="Category">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={ANY}>All categories</SelectItem>
                {BOOK_CATEGORIES.map((c) => (
                  <SelectItem key={c} value={c}>
                    {c}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <label className="flex items-center gap-2 text-sm">
              <Switch checked={onlyAvailable} onCheckedChange={setOnlyAvailable} aria-label="Only available" data-testid="only-available" />
              Only available
            </label>
          </>
        }
      />

      <BookDialog open={dialog.open} book={dialog.book} onOpenChange={(open) => setDialog((d) => ({ ...d, open }))} />

      <ConfirmDialog
        open={!!removing}
        onOpenChange={(o) => !o && setRemoving(undefined)}
        title={`Remove "${removing?.title ?? ''}" from the catalogue?`}
        description={
          removing && removing.copies !== removing.available
            ? `${removing.copies - removing.available} copies are still issued; the library will refuse this until they are returned.`
            : 'All copies and the accession record will be removed. This cannot be undone.'
        }
        confirmLabel="Remove book"
        destructive
        loading={removeBook.isPending}
        onConfirm={async () => {
          if (!removing) return;
          try {
            await removeBook.mutateAsync(removing.id);
          } catch {
            // Conflict (copies issued) is toasted by the mutation.
          }
        }}
      />
    </>
  );
}
