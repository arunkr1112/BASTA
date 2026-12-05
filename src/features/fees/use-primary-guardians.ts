import { useMemo } from 'react';

import { useGuardians } from '@/features/students/hooks';

/** studentId → primary guardian (name, mobile) for the whole roster. */
export function usePrimaryGuardians() {
  const guardians = useGuardians();
  return useMemo(() => {
    const map = new Map<string, { name: string; mobile: string }>();
    for (const g of guardians.data ?? []) {
      for (const sid of g.studentIds) {
        if (g.isPrimary || !map.has(sid)) map.set(sid, { name: g.name, mobile: g.mobile });
      }
    }
    return map;
  }, [guardians.data]);
}
