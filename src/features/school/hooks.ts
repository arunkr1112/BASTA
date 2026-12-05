import { useQuery } from '@tanstack/react-query';

import type { SchoolProfile } from '@/features/school/types';
import { qk } from '@/lib/query-keys';
import { useRepoMutation } from '@/lib/use-repo-mutation';
import { useRepo } from '@/services/repository-provider';

export function useSchool() {
  const repo = useRepo('school');
  return useQuery({ queryKey: qk.school.profile(), queryFn: () => repo.get(), staleTime: 5 * 60_000 });
}

export function useSchoolMutations() {
  const repo = useRepo('school');
  const update = useRepoMutation((patch: Partial<Omit<SchoolProfile, 'updatedAt'>>) => repo.update(patch), {
    invalidate: [qk.school.all],
    success: 'School profile saved',
  });
  const setSetupDone = useRepoMutation(({ step, done }: { step: string; done: boolean }) => repo.setSetupDone(step, done), {
    invalidate: [qk.school.all],
    silent: true,
  });
  const goLive = useRepoMutation(() => repo.goLive(), { invalidate: [qk.school.all], success: 'Your school is live' });
  return { update, setSetupDone, goLive };
}
