import { useSearchParams } from 'react-router';

import { ErrorState } from '@/components/error-state';
import { PageHeader } from '@/components/page-header';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { StructureClassesTab } from '@/features/academics/components/structure-classes-tab';
import { StructureHousesRoomsTab } from '@/features/academics/components/structure-houses-rooms-tab';
import { StructureMappingTab } from '@/features/academics/components/structure-mapping-tab';
import { StructureSectionsTab } from '@/features/academics/components/structure-sections-tab';
import { StructureSubjectsTab } from '@/features/academics/components/structure-subjects-tab';
import { useAcademics } from '@/features/academics/hooks';
import { usePermissions } from '@/features/access/hooks/use-permissions';

const TABS = [
  { id: 'classes', label: 'Classes' },
  { id: 'sections', label: 'Sections' },
  { id: 'subjects', label: 'Subjects' },
  { id: 'mapping', label: 'Subject–teacher mapping' },
  { id: 'houses', label: 'Houses & Rooms' },
] as const;
type TabId = (typeof TABS)[number]['id'];

const isTab = (v: string | null): v is TabId => TABS.some((t) => t.id === v);

export function StructurePage() {
  const perms = usePermissions();
  const canEdit = perms.has('academics:edit');
  const academics = useAcademics();
  const [params, setParams] = useSearchParams();
  const tabParam = params.get('tab');
  const tab: TabId = isTab(tabParam) ? tabParam : 'classes';

  const summary = academics.data
    ? `${academics.data.classes.length} classes · ${academics.data.sections.length} sections · ${academics.data.subjects.length} subjects`
    : 'Define classes, sections, subjects and who teaches what.';

  return (
    <>
      <PageHeader eyebrow="Academics" title="Classes, Sections & Subjects" description={summary} />

      {academics.isError ? (
        <ErrorState onRetry={() => academics.refetch()} />
      ) : (
        <Tabs
          value={tab}
          onValueChange={(v) => {
            const next = new URLSearchParams(params);
            next.set('tab', v);
            setParams(next, { replace: true });
          }}
        >
          <div className="-mx-4 overflow-x-auto px-4 sm:mx-0 sm:px-0">
            <TabsList aria-label="Academic structure" data-testid="structure-tabs">
              {TABS.map((t) => (
                <TabsTrigger key={t.id} value={t.id}>
                  {t.label}
                </TabsTrigger>
              ))}
            </TabsList>
          </div>
          <TabsContent value="classes">
            <StructureClassesTab canEdit={canEdit} />
          </TabsContent>
          <TabsContent value="sections">
            <StructureSectionsTab canEdit={canEdit} />
          </TabsContent>
          <TabsContent value="subjects">
            <StructureSubjectsTab canEdit={canEdit} />
          </TabsContent>
          <TabsContent value="mapping">
            <StructureMappingTab canEdit={canEdit} />
          </TabsContent>
          <TabsContent value="houses">
            <StructureHousesRoomsTab canEdit={canEdit} />
          </TabsContent>
        </Tabs>
      )}
    </>
  );
}
