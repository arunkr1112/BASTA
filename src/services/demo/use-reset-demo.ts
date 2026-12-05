import { useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';

import { clearAllStores } from '@/services/storage/registry';

/**
 * Clears every registered domain store and refetches all queries.
 * Session and UI preferences are kept so the user stays signed in.
 */
export function useResetDemo() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async () => {
      clearAllStores();
      // Stores reseed lazily on next read; drop cached query data so hooks refetch.
      qc.clear();
      await qc.invalidateQueries();
    },
    onSuccess: () => toast.success('Demo data reset to defaults'),
    onError: () => toast.error('Could not reset demo data'),
  });
}
