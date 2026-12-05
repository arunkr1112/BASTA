import { Globe } from 'lucide-react';
import { useParams } from 'react-router';

import { ErrorState } from '@/components/error-state';
import { PageSkeleton } from '@/components/loading-state';
import { PageHeader } from '@/components/page-header';
import { StatusBadge } from '@/components/status-badge';
import { Badge } from '@/components/ui/badge';
import { useAcademicsLookup } from '@/features/academics/hooks';
import { EnquiryDetail } from '@/features/admissions/components/enquiry-detail';
import { useEnquiry } from '@/features/admissions/hooks';
import { formatDate } from '@/lib/format';

export function EnquiryDetailPage() {
  const { id = '' } = useParams();
  const enquiry = useEnquiry(id);
  const { className } = useAcademicsLookup();

  if (enquiry.isLoading) return <PageSkeleton />;
  if (enquiry.isError || !enquiry.data) {
    return <ErrorState title="Enquiry not found" description="This enquiry may have been removed or the link is incorrect." onRetry={() => enquiry.refetch()} />;
  }
  const e = enquiry.data;

  return (
    <>
      <PageHeader
        eyebrow="Admissions"
        breadcrumbs={[{ label: 'Admissions', to: '/admissions' }, { label: e.enquiryNo }]}
        title={e.childName}
        description={`${e.enquiryNo} · ${className(e.classId)} · Enquired ${formatDate(e.enquiredOn)}`}
        actions={
          <div className="flex flex-wrap items-center gap-1.5">
            <StatusBadge status={e.stage} className="text-sm" />
            {e.onlineApplication ? (
              <Badge variant="info">
                <Globe /> Online
              </Badge>
            ) : null}
            {e.documentsComplete ? <Badge variant="success">Documents complete</Badge> : <Badge variant="warning">Documents pending</Badge>}
          </div>
        }
      />
      <EnquiryDetail enquiry={e} />
    </>
  );
}
