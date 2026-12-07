import { useNavigate } from 'react-router';

import { PageHeader } from '@/components/page-header';
import { StudentForm } from '@/features/students/components/student-form';
import { useStudentMutations } from '@/features/students/hooks';
import { emptyStudentForm, studentFormToCreateInput, type StudentFormValues } from '@/features/students/schemas';

/**
 * Direct admission: creates the student record straight away, without a prior enquiry.
 * Reached from Admissions → "Take admission" (and from the legacy /students/new link).
 */
export function TakeAdmissionPage() {
  const navigate = useNavigate();
  const { create } = useStudentMutations();

  const submit = async (v: StudentFormValues) => {
    const created = await create.mutateAsync(studentFormToCreateInput(v));
    navigate(`/students/${created.id}`);
  };

  return (
    <>
      <PageHeader
        eyebrow="Admissions"
        title="Take admission"
        description="Creates the student record directly, no prior enquiry required. Generates an admission number and links guardians."
        breadcrumbs={[{ label: 'Admissions', to: '/admissions' }, { label: 'Take admission' }]}
      />
      <StudentForm
        defaultValues={emptyStudentForm}
        onSubmit={submit}
        submitting={create.isPending}
        submitLabel="Admit student"
        onCancel={() => navigate('/admissions')}
      />
    </>
  );
}
