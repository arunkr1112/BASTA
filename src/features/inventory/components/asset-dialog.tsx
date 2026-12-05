import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';

import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { NumberInput } from '@/features/inventory/components/number-input';
import { useInventoryMutations } from '@/features/inventory/hooks';
import { ASSET_CATEGORIES, ASSET_CONDITIONS, assetFormSchema, emptyAssetForm, type AssetFormValues } from '@/features/inventory/schemas';
import type { Asset } from '@/features/inventory/types';

interface AssetDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** When set, the dialog edits this asset; otherwise it registers a new one. */
  asset?: Asset;
}

export function AssetDialog({ open, onOpenChange, asset }: AssetDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>{asset ? `Edit ${asset.tag}` : 'Register asset'}</DialogTitle>
          <DialogDescription>{asset ? 'Update the asset register entry.' : 'An asset tag is assigned automatically when it is saved.'}</DialogDescription>
        </DialogHeader>
        {open ? <AssetForm key={asset?.id ?? 'new'} asset={asset} onDone={() => onOpenChange(false)} /> : null}
      </DialogContent>
    </Dialog>
  );
}

function AssetForm({ asset, onDone }: { asset?: Asset; onDone: () => void }) {
  const { createAsset, updateAsset } = useInventoryMutations();
  const form = useForm<AssetFormValues>({
    resolver: zodResolver(assetFormSchema),
    defaultValues: asset
      ? {
          name: asset.name,
          category: asset.category,
          location: asset.location,
          purchasedOn: asset.purchasedOn,
          cost: asset.cost,
          condition: asset.condition,
          nextServiceOn: asset.nextServiceOn ?? '',
          warrantyUntil: asset.warrantyUntil ?? '',
        }
      : emptyAssetForm,
    mode: 'onBlur',
  });
  const pending = createAsset.isPending || updateAsset.isPending;

  const submit = async (values: AssetFormValues) => {
    const payload = { ...values, nextServiceOn: values.nextServiceOn || undefined, warrantyUntil: values.warrantyUntil || undefined };
    if (asset) await updateAsset.mutateAsync({ id: asset.id, patch: payload });
    else await createAsset.mutateAsync(payload);
    onDone();
  };

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(submit)} className="grid gap-4" noValidate data-testid="asset-form">
        <FormField
          control={form.control}
          name="name"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Asset name</FormLabel>
              <FormControl>
                <Input placeholder="e.g. Dell desktop computer" autoComplete="off" {...field} />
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
                    {ASSET_CATEGORIES.map((c) => (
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
            name="location"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Location</FormLabel>
                <FormControl>
                  <Input placeholder="e.g. Computer lab" autoComplete="off" {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
        </div>
        <div className="grid gap-4 sm:grid-cols-3">
          <FormField
            control={form.control}
            name="purchasedOn"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Purchased on</FormLabel>
                <FormControl>
                  <Input type="date" {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="cost"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Cost (₹)</FormLabel>
                <FormControl>
                  <NumberInput value={field.value} onChange={field.onChange} onBlur={field.onBlur} min={0} step={1} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="condition"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Condition</FormLabel>
                <Select onValueChange={field.onChange} value={field.value}>
                  <FormControl>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                  </FormControl>
                  <SelectContent>
                    {ASSET_CONDITIONS.map((c) => (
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
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <FormField
            control={form.control}
            name="nextServiceOn"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Next service due (optional)</FormLabel>
                <FormControl>
                  <Input type="date" {...field} value={field.value ?? ''} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="warrantyUntil"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Warranty until (optional)</FormLabel>
                <FormControl>
                  <Input type="date" {...field} value={field.value ?? ''} />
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
          <Button type="submit" loading={pending} data-testid="asset-submit">
            {asset ? 'Save changes' : 'Register asset'}
          </Button>
        </DialogFooter>
      </form>
    </Form>
  );
}
