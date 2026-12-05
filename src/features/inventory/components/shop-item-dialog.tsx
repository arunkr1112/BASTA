import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';

import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { NumberInput } from '@/features/inventory/components/number-input';
import { useInventoryMutations } from '@/features/inventory/hooks';
import { emptyShopItemForm, SHOP_CATEGORIES, shopItemFormSchema, type ShopItemFormValues } from '@/features/inventory/schemas';
import type { ShopItem } from '@/features/inventory/types';

interface ShopItemDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  shopItem?: ShopItem;
}

export function ShopItemDialog({ open, onOpenChange, shopItem }: ShopItemDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{shopItem ? `Edit ${shopItem.name}` : 'Add shop item'}</DialogTitle>
          <DialogDescription>Uniform, book and stationery items sold at the school shop counter.</DialogDescription>
        </DialogHeader>
        {open ? <ShopItemForm key={shopItem?.id ?? 'new'} shopItem={shopItem} onDone={() => onOpenChange(false)} /> : null}
      </DialogContent>
    </Dialog>
  );
}

function ShopItemForm({ shopItem, onDone }: { shopItem?: ShopItem; onDone: () => void }) {
  const { upsertShopItem } = useInventoryMutations();
  const form = useForm<ShopItemFormValues>({
    resolver: zodResolver(shopItemFormSchema),
    defaultValues: shopItem
      ? { name: shopItem.name, category: shopItem.category, size: shopItem.size ?? '', price: shopItem.price, stock: shopItem.stock }
      : emptyShopItemForm,
    mode: 'onBlur',
  });

  const submit = async (values: ShopItemFormValues) => {
    const payload = { ...values, size: values.size || undefined };
    await upsertShopItem.mutateAsync(shopItem ? { ...payload, id: shopItem.id } : payload);
    onDone();
  };

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(submit)} className="grid gap-4" noValidate data-testid="shop-item-form">
        <FormField
          control={form.control}
          name="name"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Item name</FormLabel>
              <FormControl>
                <Input placeholder="e.g. Summer uniform shirt" autoComplete="off" {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <div className="grid gap-4 sm:grid-cols-2">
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
                    {SHOP_CATEGORIES.map((c) => (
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
            name="size"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Size (optional)</FormLabel>
                <FormControl>
                  <Input placeholder="e.g. M, 32, —" autoComplete="off" {...field} value={field.value ?? ''} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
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
          <FormField
            control={form.control}
            name="stock"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Stock on hand</FormLabel>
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
          <Button type="submit" loading={upsertShopItem.isPending} data-testid="shop-item-submit">
            {shopItem ? 'Save changes' : 'Add item'}
          </Button>
        </DialogFooter>
      </form>
    </Form>
  );
}
