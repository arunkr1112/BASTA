import { useNavigate, useParams } from 'react-router';

import { ErrorState } from '@/components/error-state';
import { PageSkeleton } from '@/components/loading-state';
import { PageHeader } from '@/components/page-header';
import { StudentForm } from '@/features/students/components/student-form';
import { useGuardians, useStudent, useStudentMutations } from '@/features/students/hooks';
import { emptyStudentForm, studentFormToCreateInput, studentFormToPatch, type StudentFormValues } from '@/features/students/schemas';
import type { Guardian, Student } from '@/features/students/types';

function toFormValues(s: Student, guardians: Guardian[]): StudentFormValues {
  return {
    name: s.name,
    gender: s.gender,
    dob: s.dob,
    classId: s.classId,
    sectionId: s.sectionId,
    category: s.category,
    bloodGroup: s.bloodGroup,
    houseId: s.houseId,
    admissionDate: s.admissionDate,
    previousSchool: s.previousSchool ?? '',
    address: s.address,
    rteAdmission: s.rteAdmission,
    apaarId: s.apaarId ?? '',
    aadhaarLast4: s.aadhaarLast4 ?? '',
    guardians: guardians.length
      ? guardians.map((g) => ({ id: g.id, name: g.name, relation: g.relation, mobile: g.mobile, email: g.email ?? '', occupation: g.occupation ?? '', isPrimary: g.isPrimary }))
      : emptyStudentForm.guardians,
    medical: {
      allergies: s.medical.allergies.join(', '),
      conditions: s.medical.conditions.join(', '),
      vaccinationsUpToDate: s.medical.vaccinationsUpToDate,
      emergencyContact: s.medical.emergencyContact ?? '',
    },
    documents: s.admissionDocuments.map((d) => ({ id: d.id, name: d.name, fileName: d.fileName ?? '', fileUrl: d.fileUrl ?? '', fileType: d.fileType ?? '', uploadedAt: d.uploadedAt })),
    healthHistory: s.healthHistory.map((h) => ({ id: h.id, condition: h.condition, date: h.date, notes: h.notes ?? '' })),
  };
}

export function StudentFormPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const editing = Boolean(id);
  const student = useStudent(id);
  const guardians = useGuardians(id ? { studentId: id } : undefined);
  const { create, update, upsertGuardian } = useStudentMutations();

  const submit = async (v: StudentFormValues) => {
    if (editing && id) {
      await update.mutateAsync({ id, patch: studentFormToPatch(v) });
      for (const g of v.guardians) {
        await upsertGuardian.mutateAsync({ id: g.id, name: g.name, relation: g.relation, mobile: g.mobile, email: g.email ?? '', occupation: g.occupation, isPrimary: g.isPrimary, appInstalled: false, consentGiven: false, studentIds: [id] });
      }
      navigate(`/students/${id}`);
    } else {
      const created = await create.mutateAsync(studentFormToCreateInput(v));
      navigate(`/students/${created.id}`);
    }
  };

  if (editing && (student.isLoading || guardians.isLoading)) return <PageSkeleton />;
  if (editing && (student.isError || !student.data)) return <ErrorState title="Student not found" onRetry={() => student.refetch()} />;

  return (
    <>
      <PageHeader
        eyebrow="Students"
        title={editing ? `Edit ${student.data?.name}` : 'Add student'}
        description={editing ? 'Update the student record. Changes are logged in the audit trail.' : 'Creates the student record, links parents and generates an admission number.'}
        breadcrumbs={[{ label: 'Students', to: '/students' }, ...(editing ? [{ label: student.data?.name ?? '', to: `/students/${id}` }] : []), { label: editing ? 'Edit' : 'New' }]}
      />
      <StudentForm
        defaultValues={editing && student.data ? toFormValues(student.data, guardians.data ?? []) : emptyStudentForm}
        onSubmit={submit}
        submitting={create.isPending || update.isPending}
        submitLabel={editing ? 'Save changes' : 'Admit student'}
        onCancel={() => navigate(editing ? `/students/${id}` : '/students')}
      />
    </>
  );
}
