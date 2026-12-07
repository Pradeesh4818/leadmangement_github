import { create } from 'zustand';
import { taskService } from '../services/taskService';
import { TaskViewCounts } from '../types/crm';

interface TaskCountsState {
  counts: TaskViewCounts | null;
  loading: boolean;
  fetchCounts: () => Promise<void>;
}

let inflightTaskCounts: Promise<void> | null = null;

export const useTaskCountsStore = create<TaskCountsState>((set) => ({
  counts: null,
  loading: false,
  fetchCounts: async () => {
    if (inflightTaskCounts) {
      return inflightTaskCounts;
    }

    inflightTaskCounts = (async () => {
      try {
        set({ loading: true });
        const counts = await taskService.getTaskCounts();
        set({ counts, loading: false });
      } catch {
        set({ loading: false });
      } finally {
        inflightTaskCounts = null;
      }
    })();

    return inflightTaskCounts;
  },
}));
