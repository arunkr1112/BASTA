import { CheckCircle2 } from 'lucide-react';
import { useSearchParams } from 'react-router';

import { ErrorState } from '@/components/error-state';
import { PageSkeleton } from '@/components/loading-state';
import { PageHeader } from '@/components/page-header';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { usePermissions } from '@/features/access/hooks/use-permissions';
import { SchoolBranchesTab } from '@/features/school/components/school-branches-tab';
import { SchoolNumberingForm } from '@/features/school/components/school-numbering-form';
import { SchoolProfileForm } from '@/features/school/components/school-profile-form';
import { SchoolSessionForm } from '@/features/school/components/school-session-form';
import { SchoolSetupChecklist } from '@/features/school/components/school-setup-checklist';
import { useSchool } from '@/features/school/hooks';
import { formatRelative } from '@/lib/format';

const TABS = [
  { id: 'profile', label: 'Profile' },
  { id: 'session', label: 'Academic year & terms' },
  { id: 'branches', label: 'Branches' },
  { id: 'numbering', label: 'Numbering' },
  { id: 'setup', label: 'Setup & go-live' },
] as const;
type TabId = (typeof TABS)[number]['id'];

const isTab = (v: string | null): v is TabId => TABS.some((t) => t.id === v);

export function SchoolConfigPage() {
  const perms = usePermissions();
  const canEdit = perms.has('settings:edit_school');
  const school = useSchool();
  const [params, setParams] = useSearchParams();
  const tabParam = params.get('tab');
  const tab: TabId = isTab(tabParam) ? tabParam : 'profile';

  if (school.isError) {
    return (
      <>
        <PageHeader eyebrow="Settings" title="School Configuration" />
        <ErrorState onRetry={() => school.refetch()} />
      </>
    );
  }
  if (!school.data) return <PageSkeleton />;

  const data = school.data;
  // Forms are keyed on updatedAt so a successful save re-seeds their default values.
  const formKey = data.updatedAt;

  return (
    <>
      <PageHeader
        eyebrow="Settings"
        title="School Configuration"
        description={`${data.name} · ${data.board} · Academic year ${data.academicYear}. Last updated ${formatRelative(data.updatedAt)}.`}
        actions={
          data.live ? (
            <Badge variant="success" className="gap-1">
              <CheckCircle2 /> Live
            </Badge>
          ) : (
            <Badge variant="warning">Setup in progress</Badge>
          )
        }
      />

      <Tabs
        value={tab}
        onValueChange={(v) => {
          const next = new URLSearchParams(params);
          next.set('tab', v);
          setParams(next, { replace: true });
        }}
      >
        <div className="-mx-4 overflow-x-auto px-4 sm:mx-0 sm:px-0">
          <TabsList aria-label="School configuration" data-testid="school-tabs">
            {TABS.map((t) => (
              <TabsTrigger key={t.id} value={t.id}>
                {t.label}
              </TabsTrigger>
            ))}
          </TabsList>
        </div>
        <TabsContent value="profile">
          <SchoolProfileForm key={formKey} school={data} canEdit={canEdit} />
        </TabsContent>
        <TabsContent value="session">
          <SchoolSessionForm key={formKey} school={data} canEdit={canEdit} />
        </TabsContent>
        <TabsContent value="branches">
          <SchoolBranchesTab school={data} canEdit={canEdit} />
        </TabsContent>
        <TabsContent value="numbering">
          <SchoolNumberingForm key={formKey} school={data} canEdit={canEdit} />
        </TabsContent>
        <TabsContent value="setup">
          <SchoolSetupChecklist school={data} canEdit={canEdit} />
        </TabsContent>
      </Tabs>
    </>
  );
}
