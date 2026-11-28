import { create } from "zustand";
import type {
  CoupleProfile,
  DayItinerary,
  Expense,
  MediaItem,
  Trip,
  TripsDocument,
} from "./types";

export type {
  Activity,
  ActivityCategory,
  Booking,
  BudgetEstimate,
  CoupleProfile,
  CustomDestination,
  DayItinerary,
  Expense,
  MediaItem,
  Saving,
  Trip,
} from "./types";

interface TripState {
  trips: Trip[];
  activeTripId: string | null;
  profile: CoupleProfile;
  status: "idle" | "loading" | "ready" | "error";
  errorMessage: string | null;
  syncState: "idle" | "saving" | "saved" | "error";
  hydrate: () => Promise<void>;
  addTrip: (trip: Trip) => void;
  updateTrip: (id: string, data: Partial<Trip>) => void;
  deleteTrip: (id: string) => void;
  setActiveTrip: (id: string | null) => void;
  addExpense: (tripId: string, expense: Expense) => void;
  deleteExpense: (tripId: string, expenseId: string) => void;
  updateItinerary: (tripId: string, itinerary: DayItinerary[]) => void;
  addMedia: (tripId: string, item: MediaItem, setAsCover?: boolean) => void;
  deleteMedia: (tripId: string, mediaId: string) => Promise<void>;
  retrySync: () => Promise<void>;
}

let syncTimer: ReturnType<typeof setTimeout> | null = null;

async function pushToServer(doc: TripsDocument): Promise<boolean> {
  const res = await fetch("/api/trips", {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(doc),
  });
  return res.ok;
}

export const useTripStore = create<TripState>()((set, get) => {
  const scheduleSync = () => {
    set({ syncState: "saving" });
    if (syncTimer) clearTimeout(syncTimer);
    syncTimer = setTimeout(async () => {
      try {
        const { trips, activeTripId } = get();
        const ok = await pushToServer({ trips, activeTripId });
        set({ syncState: ok ? "saved" : "error" });
      } catch {
        set({ syncState: "error" });
      }
    }, 250);
  };

  return {
    trips: [],
    activeTripId: null,
    profile: { partnerOne: "Pasangan 1", partnerTwo: "Pasangan 2" },
    status: "idle",
    errorMessage: null,
    syncState: "idle",

    hydrate: async () => {
      if (get().status === "loading") return;
      set({ status: "loading", errorMessage: null });
      try {
        const tripsRes = await fetch("/api/trips", { cache: "no-store" });
        if (!tripsRes.ok) {
          throw new Error("Gagal memuat data liburan dari server.");
        }

        const doc = (await tripsRes.json()) as TripsDocument & {
          profile?: CoupleProfile;
        };

        set({
          trips: Array.isArray(doc.trips) ? doc.trips : [],
          activeTripId: doc.activeTripId ?? null,
          profile: doc.profile ?? get().profile,
          status: "ready",
          errorMessage: null,
          syncState: "idle",
        });
      } catch (err) {
        set({
          status: "error",
          errorMessage:
            err instanceof Error
              ? err.message
              : "Tidak dapat terhubung ke server.",
        });
      }
    },

    retrySync: async () => {
      set({ syncState: "saving" });
      try {
        const { trips, activeTripId } = get();
        const ok = await pushToServer({ trips, activeTripId });
        set({ syncState: ok ? "saved" : "error" });
      } catch {
        set({ syncState: "error" });
      }
    },

    addTrip: (trip) => {
      set((state) => ({
        trips: [...state.trips, trip],
        activeTripId: trip.id,
      }));
      scheduleSync();
    },

    updateTrip: (id, data) => {
      set((state) => ({
        trips: state.trips.map((t) => (t.id === id ? { ...t, ...data } : t)),
      }));
      scheduleSync();
    },

    deleteTrip: (id) => {
      const target = get().trips.find((t) => t.id === id);
      set((state) => {
        const remainingTrips = state.trips.filter((t) => t.id !== id);
        return {
          trips: remainingTrips,
          activeTripId:
            state.activeTripId === id
              ? remainingTrips.length > 0
                ? remainingTrips[0].id
                : null
              : state.activeTripId,
        };
      });
      scheduleSync();

      // Best-effort cleanup of uploaded files owned by the deleted trip
      if (target?.media?.length) {
        for (const item of target.media) {
          fetch(`/api/media/${encodeURIComponent(item.storedName)}`, {
            method: "DELETE",
          }).catch(() => undefined);
        }
      }
    },

    setActiveTrip: (id) => {
      set({ activeTripId: id || null });
      scheduleSync();
    },

    addExpense: (tripId, expense) => {
      set((state) => ({
        trips: state.trips.map((t) =>
          t.id === tripId ? { ...t, expenses: [...t.expenses, expense] } : t
        ),
      }));
      scheduleSync();
    },

    deleteExpense: (tripId, expenseId) => {
      set((state) => ({
        trips: state.trips.map((t) =>
          t.id === tripId
            ? { ...t, expenses: t.expenses.filter((e) => e.id !== expenseId) }
            : t
        ),
      }));
      scheduleSync();
    },

    updateItinerary: (tripId, itinerary) => {
      set((state) => ({
        trips: state.trips.map((t) =>
          t.id === tripId ? { ...t, itinerary } : t
        ),
      }));
      scheduleSync();
    },

    addMedia: (tripId, item, setAsCover = false) => {
      set((state) => ({
        trips: state.trips.map((t) => {
          if (t.id !== tripId) return t;
          const nextMedia = [item, ...(t.media || [])];
          const shouldCover =
            setAsCover || (!t.coverImage && item.kind === "image");
          return {
            ...t,
            media: nextMedia,
            coverImage:
              shouldCover && item.kind === "image" ? item.url : t.coverImage,
          };
        }),
      }));
      scheduleSync();
    },

    deleteMedia: async (tripId, mediaId) => {
      const trip = get().trips.find((t) => t.id === tripId);
      const target = trip?.media?.find((m) => m.id === mediaId);

      set((state) => ({
        trips: state.trips.map((t) => {
          if (t.id !== tripId) return t;
          const remaining = (t.media || []).filter((m) => m.id !== mediaId);
          const nextCover =
            t.coverImage === target?.url
              ? remaining.find((m) => m.kind === "image")?.url
              : t.coverImage;
          return {
            ...t,
            media: remaining,
            coverImage: nextCover,
            customDestinations: t.customDestinations?.map((d) =>
              d.coverMediaId === mediaId ? { ...d, coverMediaId: undefined } : d
            ),
          };
        }),
      }));
      scheduleSync();

      if (target?.storedName) {
        await fetch(`/api/media/${encodeURIComponent(target.storedName)}`, {
          method: "DELETE",
        }).catch(() => undefined);
      }
    },
  };
});
