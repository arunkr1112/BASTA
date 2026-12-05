import { FileText, Link as LinkIcon, Video } from 'lucide-react';

import { EmptyState } from '@/components/empty-state';
import { ErrorState } from '@/components/error-state';
import { CardSkeleton } from '@/components/loading-state';
import { useStudyMaterials } from '@/features/academics/hooks';
import type { StudyMaterial } from '@/features/academics/types';
import { MobilePage, PhoneCard } from '@/layouts/mobile-page';
import { formatDateShort } from '@/lib/format';

import { useStudentContext } from '../lib';

const ICON: Record<StudyMaterial['type'], typeof FileText> = {
  PDF: FileText,
  Video: Video,
  Link: LinkIcon,
  Worksheet: FileText,
};

export function StudentMaterialsPage() {
  const ctx = useStudentContext();
  const materials = useStudyMaterials();

  const list = (materials.data ?? [])
    .filter((m) => m.classId === ctx.classId)
    .sort((a, b) => b.uploadedOn.localeCompare(a.uploadedOn));

  return (
    <MobilePage title="Study materials" back>
      {ctx.isLoading || materials.isLoading ? (
        <CardSkeleton />
      ) : ctx.isError || materials.isError ? (
        <ErrorState onRetry={() => void Promise.all([ctx.refetch(), materials.refetch()])} />
      ) : list.length === 0 ? (
        <EmptyState icon={FileText} title="No materials uploaded yet" />
      ) : (
        <PhoneCard>
          <ul className="divide-y divide-line">
            {list.map((m) => {
              const Icon = ICON[m.type];
              return (
                <li key={m.id} className="flex items-center gap-3 py-2.5 text-sm">
                  <Icon className="size-4 shrink-0 text-muted-foreground" aria-hidden />
                  <div className="min-w-0 flex-1">
                    <div className="truncate font-medium">{m.title}</div>
                    <div className="text-xs text-muted-foreground">
                      {ctx.lookup.subjectName(m.subjectId)} · {m.type} · {formatDateShort(m.uploadedOn)}
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
        </PhoneCard>
      )}
    </MobilePage>
  );
}
