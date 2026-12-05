import { useNavigate, useParams } from 'react-router';

import { ErrorState } from '@/components/error-state';
import { PageSkeleton } from '@/components/loading-state';
import { PageHeader } from '@/components/page-header';
import { StaffForm } from '@/features/staff/components/staff-form';
import { useStaffMember, useStaffMutations } from '@/features/staff/hooks';
import { emptyStaffForm, type StaffFormValues } from '@/features/staff/schemas';
import type { Staff } from '@/features/staff/types';

function toFormValues(s: Staff): StaffFormValues {
  return {
    name: s.name,
    designation: s.designation,
    department: s.department,
    mobile: s.mobile,
    email: s.email ?? '',
    joiningDate: s.joiningDate,
    employmentType: s.employmentType,
    status: s.status,
    branchId: s.branchId,
    isTeaching: s.isTeaching,
    gender: s.gender,
    dob: s.dob ?? '',
    qualification: s.qualification ?? '',
    experienceYears: s.experienceYears ?? 0,
    salary: { ...s.salary },
  };
}

function toPatch(v: StaffFormValues) {
  return {
    name: v.name,
    designation: v.designation,
    department: v.department,
    mobile: v.mobile,
    email: v.email || undefined,
    joiningDate: v.joiningDate,
    employmentType: v.employmentType,
    status: v.status,
    branchId: v.branchId,
    isTeaching: v.isTeaching,
    gender: v.gender,
    dob: v.dob || undefined,
    qualification: v.qualification || undefined,
    experienceYears: v.experienceYears,
    salary: { basic: v.salary.basic, hra: v.salary.hra, da: v.salary.da, allowances: v.salary.allowances },
  };
}

export function StaffFormPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const editing = Boolean(id);
  const staff = useStaffMember(id);
  const { create, update } = useStaffMutations();

  const submit = async (v: StaffFormValues) => {
    if (editing && id) {
      await update.mutateAsync({ id, patch: toPatch(v) });
      navigate(`/staff/${id}`);
    } else {
      const created = await create.mutateAsync(toPatch(v));
      navigate(`/staff/${created.id}`);
    }
  };

  if (editing && staff.isLoading) return <PageSkeleton />;
  if (editing && (staff.isError || !staff.data)) return <ErrorState title="Staff member not found" onRetry={() => staff.refetch()} />;

  return (
    <>
      <PageHeader
        eyebrow="Teachers & Staff"
        title={editing ? `Edit ${staff.data?.name}` : 'Add staff'}
        description={editing ? 'Update the staff record. Salary changes are flagged in the audit trail.' : 'Creates the staff record and generates an employee code.'}
        breadcrumbs={[{ label: 'Staff', to: '/staff' }, ...(editing ? [{ label: staff.data?.name ?? '', to: `/staff/${id}` }] : []), { label: editing ? 'Edit' : 'New' }]}
      />
      <StaffForm
        defaultValues={editing && staff.data ? toFormValues(staff.data) : emptyStaffForm}
        onSubmit={submit}
        submitting={create.isPending || update.isPending}
        submitLabel={editing ? 'Save changes' : 'Add staff member'}
        onCancel={() => navigate(editing ? `/staff/${id}` : '/staff')}
      />
    </>
  );
}
