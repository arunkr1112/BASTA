import { create } from 'zustand';

interface ChildSelectionState {
  childId: string | null;
  setChild: (id: string | null) => void;
}

/**
 * In-memory selection of the child a parent is looking at. The URL (?child=)
 * is the source of truth when present; this store keeps the choice while
 * moving between bottom tabs whose links carry no query string.
 */
export const useChildStore = create<ChildSelectionState>()((set) => ({
  childId: null,
  setChild: (id) => set({ childId: id }),
}));
