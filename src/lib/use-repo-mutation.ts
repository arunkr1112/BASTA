import { useMutation, useQueryClient, type QueryKey } from '@tanstack/react-query';
import { toast } from 'sonner';

interface Options<TData, TVars> {
  /** Query key prefixes to invalidate after success. */
  invalidate: QueryKey[];
  success?: string | ((data: TData, vars: TVars) => string);
  /** Suppress the success toast (e.g. for high-frequency saves). */
  silent?: boolean;
  onSuccess?: (data: TData, vars: TVars) => void;
}

/**
 * Standard mutation wrapper: invalidates the given keys, toasts success
 * and surfaces repository errors (NotFound, Conflict, Validation) as error toasts.
 */
export function useRepoMutation<TData, TVars = void>(
  mutationFn: (vars: TVars) => Promise<TData>,
  opts: Options<TData, TVars>,
) {
  const qc = useQueryClient();
  return useMutation<TData, Error, TVars>({
    mutationFn,
    onSuccess: async (data, vars) => {
      await Promise.all(opts.invalidate.map((key) => qc.invalidateQueries({ queryKey: key })));
      if (!opts.silent && opts.success) {
        toast.success(typeof opts.success === 'function' ? opts.success(data, vars) : opts.success);
      }
      opts.onSuccess?.(data, vars);
    },
    onError: (err) => {
      toast.error(err.message || 'Something went wrong');
    },
  });
}
