export interface Expense {
  id: string;
  category: string;
  amount: number;
  description: string;
  date: string;
}

export type ActivityCategory = "wisata" | "kuliner" | "perjalanan" | "penginapan";

export interface Activity {
  id: string;
  title: string;
  time: string;
  endTime?: string;
  category?: ActivityCategory;
  description?: string;
  location?: string;
  lat?: number;
  lng?: number;
}

export interface Booking {
  id: string;
  type: string;
  provider: string;
  bookingCode: string;
  price: number;
  status: "Lunas" | "Belum Lunas" | "Paid" | "Unpaid";
  fileName?: string;
  mediaUrl?: string;
  storedName?: string;
}

export interface CustomDestination {
  id: string;
  name: string;
  time?: string;
  estimatedBudget?: number;
  notes?: string;
  lat?: number;
  lng?: number;
  address?: string;
  coverMediaId?: string;
}

export interface DayItinerary {
  id: string;
  date: string;
  activities: Activity[];
}

export interface Saving {
  id: string;
  contributor: string;
  amount: number;
  date: string;
  notes?: string;
}

export interface BudgetEstimate {
  id: string;
  category: string;
  amount: number;
  linkOrLocation?: string;
}

export interface MediaItem {
  id: string;
  kind: "image" | "video";
  url: string;
  storedName: string;
  originalName: string;
  mimeType: string;
  size: number;
  caption?: string;
  destinationId?: string;
  locationName?: string;
  takenDate?: string;
  createdAt: string;
}

export interface Trip {
  id: string;
  destination: string;
  startDate: string;
  endDate: string;
  peopleCount: number;
  transport: string;
  totalBudget: number;
  expenses: Expense[];
  itinerary: DayItinerary[];
  bookings?: Booking[];
  customDestinations?: CustomDestination[];
  savings?: Saving[];
  budgetEstimates?: BudgetEstimate[];
  customCategories?: string[];
  media?: MediaItem[];
  coverImage?: string;
  lat?: number;
  lng?: number;
}

export interface TripsDocument {
  trips: Trip[];
  activeTripId: string | null;
}

export interface CoupleProfile {
  partnerOne: string;
  partnerTwo: string;
}
