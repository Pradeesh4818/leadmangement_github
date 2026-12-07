import { create } from 'zustand';
import { ticketService } from '../services/ticketService';
import { TicketViewCounts } from '../types/crm';

interface TicketCountsState {
  counts: TicketViewCounts | null;
  loading: boolean;
  fetchCounts: () => Promise<void>;
}

let inflightTicketCounts: Promise<void> | null = null;

export const useTicketCountsStore = create<TicketCountsState>((set) => ({
  counts: null,
  loading: false,
  fetchCounts: async () => {
    if (inflightTicketCounts) {
      return inflightTicketCounts;
    }

    inflightTicketCounts = (async () => {
      try {
        set({ loading: true });
        const counts = await ticketService.getTicketCounts();
        set({ counts, loading: false });
      } catch {
        set({ loading: false });
      } finally {
        inflightTicketCounts = null;
      }
    })();

    return inflightTicketCounts;
  },
}));
