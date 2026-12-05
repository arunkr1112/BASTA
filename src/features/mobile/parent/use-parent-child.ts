import { useCallback, useMemo } from 'react';
import { useSearchParams } from 'react-router';

import { useAcademicsLookup } from '@/features/academics/hooks';
import { useChildStore } from '@/features/mobile/parent/child-store';
import { useGuardians, useStudent, useStudentsLookup } from '@/features/students/hooks';
import type { Guardian, Student } from '@/features/students/types';
import { useStaffLookup } from '@/features/staff/hooks';
import { useSession } from '@/store/session';

export interface ParentChildContext {
  /** Signed-in guardian record, once loaded. */
  guardian: Guardian | undefined;
  /** All children linked to this guardian. */
  children: Student[];
  childId: string | undefined;
  child: Student | undefined;
  selectChild: (id: string) => void;
  /** Friendly labels for the current child. */
  classLabel: string;
  classTeacherName: string;
  sectionId: string | undefined;
  classId: string | undefined;
  isLoading: boolean;
  isError: boolean;
  refetch: () => void;
}

/**
 * Resolves the signed-in parent's children and the one currently selected.
 * Selection is read from `?child=` when present, otherwise from the in-memory
 * store, otherwise the first linked child. Everything downstream is scoped to
 * `childId`, so a parent never sees another family's data.
 */
export function useParentChild(): ParentChildContext {
  const user = useSession((s) => s.user);
  const [params, setParams] = useSearchParams();
  const stored = useChildStore((s) => s.childId);
  const setStored = useChildStore((s) => s.setChild);

  const guardians = useGuardians();
  const guardian = useMemo(
    () => guardians.data?.find((g) => g.id === user?.parentId || (!!user?.id && g.userId === user.id)),
    [guardians.data, user],
  );
  const studentIds = useMemo(() => guardian?.studentIds ?? [], [guardian]);

  const urlChild = params.get('child');
  const childId = useMemo(() => {
    if (urlChild && studentIds.includes(urlChild)) return urlChild;
    if (stored && studentIds.includes(stored)) return stored;
    return studentIds[0];
  }, [urlChild, stored, studentIds]);

  const selectChild = useCallback(
    (id: string) => {
      setStored(id);
      setParams(
        (prev) => {
          const next = new URLSearchParams(prev);
          next.set('child', id);
          return next;
        },
        { replace: true },
      );
    },
    [setParams, setStored],
  );

  const students = useStudentsLookup();
  const child = useStudent(childId);
  const lookup = useAcademicsLookup();
  const staff = useStaffLookup();

  const section = child.data ? lookup.sections.find((s) => s.id === child.data?.sectionId) : undefined;

  return {
    guardian,
    children: studentIds.map((id) => students.get(id)).filter((s): s is Student => !!s),
    childId,
    child: child.data,
    selectChild,
    classLabel: lookup.sectionLabel(child.data?.sectionId),
    classTeacherName: staff.name(section?.classTeacherId),
    sectionId: child.data?.sectionId,
    classId: child.data?.classId,
    isLoading: guardians.isLoading || (!!childId && child.isLoading),
    isError: guardians.isError || child.isError,
    refetch: () => {
      void guardians.refetch();
      void child.refetch();
    },
  };
}
