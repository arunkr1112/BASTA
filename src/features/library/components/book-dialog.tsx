import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';

import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Form, FormControl, FormDescription, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { NumberInput } from '@/features/library/components/number-input';
import { useLibraryMutations } from '@/features/library/hooks';
import { bookFormSchema, emptyBookForm, type BookFormValues } from '@/features/library/schemas';
import { BOOK_CATEGORIES, type Book } from '@/features/library/types';

interface BookDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** When set, the dialog edits this book; otherwise it catalogues a new one. */
  book?: Book;
}

export function BookDialog({ open, onOpenChange, book }: BookDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>{book ? `Edit ${book.accNo}` : 'Add book'}</DialogTitle>
          <DialogDescription>{book ? 'Update catalogue details. Copies cannot drop below the number currently issued.' : 'An accession number is assigned automatically when the book is saved.'}</DialogDescription>
        </DialogHeader>
        {open ? <BookForm key={book?.id ?? 'new'} book={book} onDone={() => onOpenChange(false)} /> : null}
      </DialogContent>
    </Dialog>
  );
}

function BookForm({ book, onDone }: { book?: Book; onDone: () => void }) {
  const { createBook, updateBook } = useLibraryMutations();
  const form = useForm<BookFormValues>({
    resolver: zodResolver(bookFormSchema),
    defaultValues: book
      ? { title: book.title, author: book.author, category: book.category, isbn: book.isbn ?? '', publisher: book.publisher ?? '', copies: book.copies, shelf: book.shelf, price: book.price }
      : emptyBookForm,
    mode: 'onBlur',
  });
  const pending = createBook.isPending || updateBook.isPending;
  const onLoan = book ? book.copies - book.available : 0;

  const submit = async (values: BookFormValues) => {
    const payload = { ...values, isbn: values.isbn || undefined, publisher: values.publisher || undefined };
    if (book) await updateBook.mutateAsync({ id: book.id, patch: payload });
    else await createBook.mutateAsync(payload);
    onDone();
  };

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(submit)} className="grid gap-4" noValidate data-testid="book-form">
        <FormField
          control={form.control}
          name="title"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Title</FormLabel>
              <FormControl>
                <Input placeholder="e.g. Wings of Fire" autoComplete="off" {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <div className="grid gap-4 sm:grid-cols-2">
          <FormField
            control={form.control}
            name="author"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Author</FormLabel>
                <FormControl>
                  <Input autoComplete="off" {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="category"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Category</FormLabel>
                <Select onValueChange={field.onChange} value={field.value}>
                  <FormControl>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                  </FormControl>
                  <SelectContent>
                    {BOOK_CATEGORIES.map((c) => (
                      <SelectItem key={c} value={c}>
                        {c}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="isbn"
            render={({ field }) => (
              <FormItem>
                <FormLabel>ISBN</FormLabel>
                <FormControl>
                  <Input placeholder="978-…" inputMode="numeric" autoComplete="off" {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="publisher"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Publisher</FormLabel>
                <FormControl>
                  <Input autoComplete="off" {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
        </div>
        <div className="grid gap-4 sm:grid-cols-3">
          <FormField
            control={form.control}
            name="copies"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Copies</FormLabel>
                <FormControl>
                  <NumberInput value={field.value} onChange={field.onChange} onBlur={field.onBlur} min={Math.max(1, onLoan)} step={1} />
                </FormControl>
                {onLoan ? <FormDescription>{onLoan} currently issued</FormDescription> : null}
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="shelf"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Shelf</FormLabel>
                <FormControl>
                  <Input placeholder="e.g. A-3" autoComplete="off" {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="price"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Price (₹)</FormLabel>
                <FormControl>
                  <NumberInput value={field.value} onChange={field.onChange} onBlur={field.onBlur} min={0} step={1} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
        </div>
        <DialogFooter>
          <Button type="button" variant="outline" onClick={onDone}>
            Cancel
          </Button>
          <Button type="submit" loading={pending} data-testid="book-submit">
            {book ? 'Save changes' : 'Add to catalogue'}
          </Button>
        </DialogFooter>
      </form>
    </Form>
  );
}
