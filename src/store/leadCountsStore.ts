import { create } from 'zustand';
import { leadService } from '../services/leadService';
import { LeadViewCounts } from '../types/crm';

interface LeadCountsState {
  counts: LeadViewCounts | null;
  loading: boolean;
  resetSelectionVersion: number;
  fetchCounts: () => Promise<void>;
  triggerResetSelection: () => void;
}

let inflightRequest: Promise<void> | null = null;

export const useLeadCountsStore = create<LeadCountsState>((set) => ({
  counts: null,
  loading: false,
  resetSelectionVersion: 0,
  fetchCounts: async () => {
    if (inflightRequest) {
      return inflightRequest;
    }

    inflightRequest = (async () => {
      try {
        set({ loading: true });
        const counts = await leadService.getLeadCounts();
        set({ counts, loading: false });
      } catch {
        set({ loading: false });
      } finally {
        inflightRequest = null;
      }
    })();

    return inflightRequest;
  },
  triggerResetSelection: () =>
    set((state) => ({ resetSelectionVersion: state.resetSelectionVersion + 1 })),
}));
