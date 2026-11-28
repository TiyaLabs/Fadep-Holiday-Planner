"use client";

import { useState, useEffect, useMemo } from "react";
import { eachDayOfInterval, parseISO, isSameDay } from "date-fns";
import {
  Plus,
  Search,
  ChevronLeft,
  ChevronRight,
  CalendarDays,
  Compass,
  Utensils,
  Bus,
  BedDouble,
  MapPin,
  Trash2,
  Clock,
} from "lucide-react";
import {
  useTripStore,
  type Activity,
  type ActivityCategory,
  type DayItinerary,
} from "@/lib/store";
import {
  addMinutesToTime,
  computeGridHours,
  formatMinutesToTime,
  layoutOverlappingActivities,
  parseTimeToMinutes,
} from "@/lib/itinerary-layout";
import { EmptyTripNotice } from "@/components/EmptyTripNotice";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { cn } from "@/lib/utils";
import { toast } from "sonner";

const HOUR_HEIGHT = 72; // px per hour (1.2px per minute)
const WEEK_WINDOW = 7;

const ID_DAYS_SHORT = ["Min", "Sen", "Sel", "Rab", "Kam", "Jum", "Sab"];
const ID_MONTHS_SHORT = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "Mei",
  "Jun",
  "Jul",
  "Agu",
  "Sep",
  "Okt",
  "Nov",
  "Des",
];
const ID_MONTHS_FULL = [
  "Januari",
  "Februari",
  "Maret",
  "April",
  "Mei",
  "Juni",
  "Juli",
  "Agustus",
  "September",
  "Oktober",
  "November",
  "Desember",
];

function formatShortDay(isoDate: string): string {
  const d = new Date(isoDate);
  return `${ID_DAYS_SHORT[d.getDay()]} ${d.getDate()}`;
}

function formatDayMonth(isoDate: string): string {
  const d = new Date(isoDate);
  return `${d.getDate()} ${ID_MONTHS_SHORT[d.getMonth()]}`;
}

function formatMonthYear(isoDate: string): string {
  const d = new Date(isoDate);
  return `${ID_MONTHS_FULL[d.getMonth()]} ${d.getFullYear()}`;
}

function formatFullDateRange(startIso: string, endIso: string): string {
  const s = new Date(startIso);
  const e = new Date(endIso);
  if (s.getFullYear() === e.getFullYear()) {
    return `${s.getDate()} ${ID_MONTHS_SHORT[s.getMonth()]} - ${e.getDate()} ${ID_MONTHS_SHORT[e.getMonth()]} ${e.getFullYear()}`;
  }
  return `${s.getDate()} ${ID_MONTHS_SHORT[s.getMonth()]} ${s.getFullYear()} - ${e.getDate()} ${ID_MONTHS_SHORT[e.getMonth()]} ${e.getFullYear()}`;
}

const CATEGORY_TABS: Array<{
  id: "all" | ActivityCategory;
  label: string;
  icon: typeof CalendarDays;
}> = [
  { id: "all", label: "Semua Jadwal", icon: CalendarDays },
  { id: "wisata", label: "Wisata", icon: Compass },
  { id: "kuliner", label: "Kuliner", icon: Utensils },
  { id: "perjalanan", label: "Perjalanan", icon: Bus },
  { id: "penginapan", label: "Penginapan", icon: BedDouble },
];

const CATEGORY_STYLES: Record<
  ActivityCategory,
  {
    label: string;
    card: string;
    header: string;
    body: string;
  }
> = {
  wisata: {
    label: "Wisata",
    card: "border-[#93C5FD] dark:border-[#3B82F6]/50",
    header:
      "bg-[#DBEAFE] text-[#1E3A8A] dark:bg-[#1E3A8A] dark:text-[#DBEAFE]",
    body: "bg-[#EFF6FF] text-[#161B2E] dark:bg-[#172554] dark:text-[#F1F5F9]",
  },
  kuliner: {
    label: "Kuliner",
    card: "border-[#F9A8D4] dark:border-[#EC4899]/50",
    header:
      "bg-[#FCE7F3] text-[#831843] dark:bg-[#831843] dark:text-[#FCE7F3]",
    body: "bg-[#FDF2F8] text-[#161B2E] dark:bg-[#500724] dark:text-[#F1F5F9]",
  },
  perjalanan: {
    label: "Perjalanan",
    card: "border-[#7DD3FC] dark:border-[#38BDF8]/50",
    header:
      "bg-[#E0F2FE] text-[#0C4A6E] dark:bg-[#0C4A6E] dark:text-[#E0F2FE]",
    body: "bg-[#F0F9FF] text-[#161B2E] dark:bg-[#082F49] dark:text-[#F1F5F9]",
  },
  penginapan: {
    label: "Penginapan",
    card: "border-[#CBD5E1] dark:border-[#475569]",
    header:
      "bg-[#E2E8F0] text-[#1E293B] dark:bg-[#334155] dark:text-[#F1F5F9]",
    body: "bg-[#F8FAFC] text-[#161B2E] dark:bg-[#1E293B] dark:text-[#F1F5F9]",
  },
};

export default function ItineraryPage() {
  const { trips, activeTripId, updateItinerary } = useTripStore();
  const activeTrip = trips.find((t) => t.id === activeTripId);

  const [viewMode, setViewMode] = useState<"week" | "day">("week");
  const [selectedDayId, setSelectedDayId] = useState<string>("");
  const [windowStart, setWindowStart] = useState<number>(0);
  const [categoryFilter, setCategoryFilter] = useState<
    "all" | ActivityCategory
  >("all");
  const [searchQuery, setSearchQuery] = useState("");

  // Add / Edit dialog state
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingRef, setEditingRef] = useState<{
    originalDayId: string;
    activityId: string;
  } | null>(null);
  const [formDayId, setFormDayId] = useState("");
  const [formTitle, setFormTitle] = useState("");
  const [formCategory, setFormCategory] = useState<ActivityCategory>("wisata");
  const [formStartTime, setFormStartTime] = useState("09:00");
  const [formEndTime, setFormEndTime] = useState("10:00");
  const [formLocation, setFormLocation] = useState("");
  const [formDescription, setFormDescription] = useState("");

  useEffect(() => {
    if (!activeTrip || activeTrip.itinerary.length > 0) return;

    try {
      const days = eachDayOfInterval({
        start: parseISO(activeTrip.startDate),
        end: parseISO(activeTrip.endDate),
      });
      const initialItinerary: DayItinerary[] = days.map((date, index) => ({
        id: `day-${index + 1}`,
        date: date.toISOString(),
        activities: [],
      }));
      updateItinerary(activeTrip.id, initialItinerary);
    } catch {
      const fallback: DayItinerary[] = [
        { id: "day-1", date: activeTrip.startDate, activities: [] },
      ];
      updateItinerary(activeTrip.id, fallback);
    }
  }, [activeTrip, updateItinerary]);

  const itinerary = useMemo(
    () => activeTrip?.itinerary || [],
    [activeTrip]
  );

  const effectiveDayId = itinerary.some((d) => d.id === selectedDayId)
    ? selectedDayId
    : itinerary[0]?.id || "";

  const effectiveDayIndex = Math.max(
    0,
    itinerary.findIndex((d) => d.id === effectiveDayId)
  );

  const maxWindowStart = Math.max(0, itinerary.length - WEEK_WINDOW);
  const safeWindowStart = Math.min(windowStart, maxWindowStart);

  const visibleDays = useMemo(() => {
    if (itinerary.length === 0) return [];
    if (viewMode === "day") {
      const chosen = itinerary.find((d) => d.id === effectiveDayId);
      return chosen ? [chosen] : [itinerary[0]];
    }
    return itinerary.slice(safeWindowStart, safeWindowStart + WEEK_WINDOW);
  }, [itinerary, viewMode, effectiveDayId, safeWindowStart]);

  const filteredVisibleDays = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return visibleDays.map((day) => ({
      ...day,
      activities: day.activities.filter((act) => {
        const cat = act.category || "wisata";
        if (categoryFilter !== "all" && cat !== categoryFilter) return false;
        if (!q) return true;
        return (
          act.title.toLowerCase().includes(q) ||
          (act.location && act.location.toLowerCase().includes(q)) ||
          (act.description && act.description.toLowerCase().includes(q))
        );
      }),
    }));
  }, [visibleDays, categoryFilter, searchQuery]);

  const { startHour, endHour } = useMemo(
    () => computeGridHours(itinerary),
    [itinerary]
  );

  const hours = useMemo(
    () =>
      Array.from(
        { length: Math.max(1, endHour - startHour) },
        (_, i) => startHour + i
      ),
    [startHour, endHour]
  );

  const totalActivitiesCount = useMemo(
    () => itinerary.reduce((sum, day) => sum + day.activities.length, 0),
    [itinerary]
  );

  const visibleMatchesCount = useMemo(
    () =>
      filteredVisibleDays.reduce((sum, day) => sum + day.activities.length, 0),
    [filteredVisibleDays]
  );

  if (!activeTrip) {
    return <EmptyTripNotice sectionName="Jadwal Perjalanan" />;
  }

  function openCreateDialog(dayId?: string, startHourSlot?: number) {
    const targetDayId = dayId || effectiveDayId || itinerary[0]?.id || "";
    const startStr =
      typeof startHourSlot === "number"
        ? `${String(startHourSlot).padStart(2, "0")}:00`
        : "09:00";
    setEditingRef(null);
    setFormDayId(targetDayId);
    setFormTitle("");
    setFormCategory(categoryFilter === "all" ? "wisata" : categoryFilter);
    setFormStartTime(startStr);
    setFormEndTime(addMinutesToTime(startStr, 60));
    setFormLocation("");
    setFormDescription("");
    setDialogOpen(true);
  }

  function openEditDialog(dayId: string, activity: Activity) {
    setEditingRef({ originalDayId: dayId, activityId: activity.id });
    setFormDayId(dayId);
    setFormTitle(activity.title);
    setFormCategory(activity.category || "wisata");
    setFormStartTime(activity.time);
    setFormEndTime(activity.endTime || addMinutesToTime(activity.time, 60));
    setFormLocation(activity.location || "");
    setFormDescription(activity.description || "");
    setDialogOpen(true);
  }

  function handleSaveActivity() {
    if (!activeTrip) return;
    const cleanTitle = formTitle.trim();
    if (!cleanTitle || !formStartTime) {
      toast.error("Judul aktivitas dan jam mulai wajib diisi.");
      return;
    }

    const startMin = parseTimeToMinutes(formStartTime);
    const endMin = formEndTime
      ? parseTimeToMinutes(formEndTime)
      : startMin + 60;
    if (formEndTime && endMin <= startMin) {
      toast.error("Jam selesai harus lebih akhir daripada jam mulai.");
      return;
    }

    const targetDayId = formDayId || effectiveDayId;
    if (!itinerary.some((d) => d.id === targetDayId)) {
      toast.error("Pilih hari perjalanan terlebih dahulu.");
      return;
    }

    const activityPayload: Activity = {
      id: editingRef?.activityId || crypto.randomUUID(),
      title: cleanTitle,
      time: formStartTime,
      endTime: formEndTime || addMinutesToTime(formStartTime, 60),
      category: formCategory,
      location: formLocation.trim() || undefined,
      description: formDescription.trim() || undefined,
    };

    const nextItinerary = itinerary.map((day) => {
      let list = day.activities;
      if (editingRef && day.id === editingRef.originalDayId) {
        list = list.filter((a) => a.id !== editingRef.activityId);
      }
      if (day.id === targetDayId) {
        list = [...list, activityPayload].sort((a, b) =>
          a.time.localeCompare(b.time)
        );
      }
      return { ...day, activities: list };
    });

    updateItinerary(activeTrip.id, nextItinerary);
    setSelectedDayId(targetDayId);
    toast.success(
      editingRef ? "Perubahan aktivitas disimpan." : "Aktivitas ditambahkan ke jadwal."
    );
    setDialogOpen(false);
  }

  function handleDeleteEditing() {
    if (!activeTrip || !editingRef) return;
    const nextItinerary = itinerary.map((day) =>
      day.id === editingRef.originalDayId
        ? {
            ...day,
            activities: day.activities.filter(
              (a) => a.id !== editingRef.activityId
            ),
          }
        : day
    );
    updateItinerary(activeTrip.id, nextItinerary);
    toast.success("Aktivitas dihapus dari jadwal.");
    setDialogOpen(false);
  }

  function handlePrevNav() {
    if (viewMode === "day") {
      if (effectiveDayIndex > 0) {
        setSelectedDayId(itinerary[effectiveDayIndex - 1].id);
      }
      return;
    }
    setWindowStart((prev) => Math.max(0, prev - 1));
  }

  function handleNextNav() {
    if (viewMode === "day") {
      if (effectiveDayIndex < itinerary.length - 1) {
        setSelectedDayId(itinerary[effectiveDayIndex + 1].id);
      }
      return;
    }
    setWindowStart((prev) => Math.min(maxWindowStart, prev + 1));
  }

  const canGoPrev =
    viewMode === "day" ? effectiveDayIndex > 0 : safeWindowStart > 0;
  const canGoNext =
    viewMode === "day"
      ? effectiveDayIndex < itinerary.length - 1
      : safeWindowStart < maxWindowStart;

  const now = new Date();
  const nowMinutes = now.getHours() * 60 + now.getMinutes();
  const nowInGridRange =
    nowMinutes >= startHour * 60 && nowMinutes <= endHour * 60;
  const nowTopPx = ((nowMinutes - startHour * 60) / 60) * HOUR_HEIGHT;

  const colCount = Math.max(1, visibleDays.length);
  const gridMinWidth =
    viewMode === "day"
      ? undefined
      : colCount <= 2
        ? "360px"
        : colCount <= 4
          ? "580px"
          : "820px";

  return (
    <div className="p-4 sm:p-6 md:p-8 max-w-[1400px] mx-auto space-y-5">
      {/* Page Title Header */}
      <header className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <h1 className="font-heading text-2xl sm:text-3xl font-bold tracking-tight text-foreground">
            Jadwal Perjalanan
          </h1>
          <p className="text-sm text-muted-foreground mt-0.5">
            Kalender aktivitas untuk liburan ke{" "}
            <strong className="text-foreground">{activeTrip.destination}</strong>.
            Klik slot jam mana saja untuk menambah agenda.
          </p>
        </div>

        <Button
          type="button"
          onClick={() => openCreateDialog()}
          className="min-h-11 px-4 rounded-xl shrink-0"
        >
          <Plus className="mr-1.5 h-4 w-4" aria-hidden="true" />
          Tambah Aktivitas
        </Button>
      </header>

      {/* Row 1 Toolbar: Category Underline Tabs + Search */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 border-b border-border pb-3">
        <div
          role="tablist"
          aria-label="Filter kategori jadwal"
          className="flex items-center gap-1 sm:gap-2 overflow-x-auto pb-1 lg:pb-0"
        >
          {CATEGORY_TABS.map((tab) => {
            const Icon = tab.icon;
            const active = categoryFilter === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setCategoryFilter(tab.id)}
                className={cn(
                  "inline-flex items-center gap-1.5 min-h-11 px-3 py-2 text-sm font-medium whitespace-nowrap shrink-0 border-b-2 transition-colors rounded-t-lg",
                  active
                    ? "border-primary text-primary-ink font-semibold bg-primary-soft/50"
                    : "border-transparent text-muted-foreground hover:text-foreground hover:bg-surface-panel"
                )}
              >
                <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        <div className="relative w-full lg:w-64 shrink-0">
          <Label htmlFor="itinerary-search" className="sr-only">
            Cari aktivitas atau lokasi
          </Label>
          <Input
            id="itinerary-search"
            type="search"
            placeholder="Cari aktivitas atau lokasi..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="h-10 pl-9 pr-3 rounded-xl bg-surface-panel border-border text-sm"
          />
          <Search
            className="h-4 w-4 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
            aria-hidden="true"
          />
        </div>
      </div>

      {/* Row 2 Calendar Controls: Month + Prev/Next + Day/Week Switcher + Trip Dates */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <h2 className="font-heading text-lg font-bold text-foreground mr-1">
            {visibleDays[0]
              ? formatMonthYear(visibleDays[0].date)
              : formatMonthYear(activeTrip.startDate)}
          </h2>

          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => {
              setWindowStart(0);
              if (itinerary[0]) setSelectedDayId(itinerary[0].id);
            }}
            className="min-h-10 px-3 rounded-xl text-xs font-semibold"
          >
            Hari 1
          </Button>

          <div className="inline-flex items-center gap-1">
            <button
              type="button"
              onClick={handlePrevNav}
              disabled={!canGoPrev}
              aria-label={
                viewMode === "day" ? "Hari sebelumnya" : "Geser hari sebelumnya"
              }
              className="h-10 w-10 inline-flex items-center justify-center rounded-xl border border-border bg-card text-foreground hover:bg-surface-panel disabled:opacity-40"
            >
              <ChevronLeft className="h-4 w-4" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={handleNextNav}
              disabled={!canGoNext}
              aria-label={
                viewMode === "day" ? "Hari berikutnya" : "Geser hari berikutnya"
              }
              className="h-10 w-10 inline-flex items-center justify-center rounded-xl border border-border bg-card text-foreground hover:bg-surface-panel disabled:opacity-40"
            >
              <ChevronRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div
            role="group"
            aria-label="Mode tampilan kalender"
            className="inline-flex items-center rounded-xl bg-surface-panel border border-border p-1"
          >
            <button
              type="button"
              aria-pressed={viewMode === "day"}
              onClick={() => setViewMode("day")}
              className={cn(
                "min-h-9 px-3.5 rounded-lg text-xs font-semibold transition-colors",
                viewMode === "day"
                  ? "bg-primary text-primary-foreground"
                  : "text-muted-foreground hover:text-foreground"
              )}
            >
              Harian
            </button>
            <button
              type="button"
              aria-pressed={viewMode === "week"}
              onClick={() => setViewMode("week")}
              className={cn(
                "min-h-9 px-3.5 rounded-lg text-xs font-semibold transition-colors",
                viewMode === "week"
                  ? "bg-primary text-primary-foreground"
                  : "text-muted-foreground hover:text-foreground"
              )}
            >
              Mingguan
            </button>
          </div>

          <span className="inline-flex items-center gap-1.5 min-h-10 px-3 rounded-xl border border-border bg-card text-xs font-semibold text-foreground tabular-nums">
            <CalendarDays
              className="h-3.5 w-3.5 text-couple-pink shrink-0"
              aria-hidden="true"
            />
            {formatFullDateRange(activeTrip.startDate, activeTrip.endDate)}
          </span>
        </div>
      </div>

      {/* Unclipped Day Selector Pills (for Harian mode or quick jump across long trips) */}
      {(viewMode === "day" || itinerary.length > WEEK_WINDOW) &&
        itinerary.length > 0 && (
          <div
            aria-label="Daftar hari perjalanan"
            className="flex flex-wrap items-center gap-2"
          >
            {itinerary.map((day, idx) => {
              const isSelected = day.id === effectiveDayId;
              return (
                <button
                  key={day.id}
                  type="button"
                  aria-pressed={isSelected}
                  onClick={() => {
                    setSelectedDayId(day.id);
                    if (viewMode === "week") {
                      setWindowStart(
                        Math.min(maxWindowStart, Math.max(0, idx - 1))
                      );
                    }
                  }}
                  className={cn(
                    "min-h-11 px-3.5 py-2 rounded-xl border text-xs sm:text-sm font-semibold transition-colors inline-flex items-center gap-2",
                    isSelected
                      ? "bg-primary text-primary-foreground border-primary"
                      : "bg-card text-foreground border-border hover:bg-primary-soft hover:text-primary-ink"
                  )}
                >
                  <span>Hari {idx + 1}</span>
                  <span
                    className={cn(
                      "text-xs font-normal",
                      isSelected
                        ? "text-primary-foreground/90"
                        : "text-muted-foreground"
                    )}
                  >
                    {formatDayMonth(day.date)}
                  </span>
                </button>
              );
            })}
          </div>
        )}

      {/* Helpful Empty or Filtered Status Banner */}
      {totalActivitiesCount === 0 ? (
        <div className="rounded-xl border border-dashed border-primary/40 bg-primary-soft/60 px-4 py-3 flex flex-wrap items-center justify-between gap-2 text-xs sm:text-sm text-primary-ink">
          <span>
            Belum ada aktivitas terjadwal. Klik langsung slot jam di kalender di
            bawah atau tombol Tambah Aktivitas untuk mulai menyusun.
          </span>
        </div>
      ) : visibleMatchesCount === 0 && (categoryFilter !== "all" || searchQuery) ? (
        <div className="rounded-xl border border-couple-pink/35 bg-couple-pink-soft px-4 py-3 flex flex-wrap items-center justify-between gap-3 text-xs sm:text-sm text-couple-pink-ink">
          <span>
            Tidak ada aktivitas yang cocok dengan filter atau pencarian saat ini.
          </span>
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="min-h-9"
            onClick={() => {
              setCategoryFilter("all");
              setSearchQuery("");
            }}
          >
            Reset Filter
          </Button>
        </div>
      ) : null}

      {/* Time-Grid Calendar Schedule Canvas */}
      {filteredVisibleDays.length > 0 && (
        <div className="bg-card border border-border rounded-2xl overflow-hidden shadow-xs">
          <div className="overflow-x-auto max-w-full">
            <div style={gridMinWidth ? { minWidth: gridMinWidth } : undefined}>
              {/* Day Column Header Row (never height-clipped) */}
              <div
                className="grid border-b border-border bg-surface-panel/70"
                style={{
                  gridTemplateColumns: `4.5rem repeat(${colCount}, minmax(0, 1fr))`,
                }}
              >
                <div className="flex items-center justify-center border-r border-border px-2 py-3 text-xs font-semibold text-muted-foreground">
                  <Clock className="h-4 w-4" aria-hidden="true" />
                  <span className="sr-only">Jam</span>
                </div>

                {filteredVisibleDays.map((day) => {
                  const fullIndex = itinerary.findIndex((d) => d.id === day.id);
                  const dayNum = fullIndex >= 0 ? fullIndex + 1 : 1;
                  const isSelected = day.id === effectiveDayId;
                  const isToday = isSameDay(new Date(day.date), now);

                  return (
                    <button
                      key={day.id}
                      type="button"
                      onClick={() => setSelectedDayId(day.id)}
                      aria-pressed={isSelected}
                      className={cn(
                        "min-h-16 py-2.5 px-2 flex flex-col items-center justify-center gap-0.5 border-r last:border-r-0 border-border transition-colors text-center",
                        isSelected
                          ? "bg-primary-soft text-primary-ink"
                          : "hover:bg-muted/70 text-foreground"
                      )}
                    >
                      <span
                        className={cn(
                          "text-[11px] font-semibold uppercase tracking-wide tabular-nums",
                          isSelected
                            ? "text-primary-ink"
                            : "text-muted-foreground"
                        )}
                      >
                        {formatShortDay(day.date)}
                      </span>
                      <span className="font-heading text-sm font-bold leading-tight inline-flex items-center gap-1.5">
                        Hari {dayNum}
                        {isToday && (
                          <span
                            className="h-2 w-2 rounded-full bg-couple-pink inline-block"
                            title="Hari ini"
                          />
                        )}
                      </span>
                    </button>
                  );
                })}
              </div>

              {/* Scrollable Vertical Hour Grid */}
              <div
                className="grid relative"
                style={{
                  gridTemplateColumns: `4.5rem repeat(${colCount}, minmax(0, 1fr))`,
                }}
              >
                {/* Left Time Axis */}
                <div className="border-r border-border bg-surface-panel/35">
                  {hours.map((hour) => (
                    <div
                      key={hour}
                      style={{ height: HOUR_HEIGHT }}
                      className="border-b border-border/60 px-2 pt-1.5 text-right text-xs font-medium text-muted-foreground tabular-nums"
                    >
                      {`${String(hour).padStart(2, "0")}:00`}
                    </div>
                  ))}
                </div>

                {/* Day Columns */}
                {filteredVisibleDays.map((day) => {
                  const fullIndex = itinerary.findIndex((d) => d.id === day.id);
                  const dayNum = fullIndex >= 0 ? fullIndex + 1 : 1;
                  const positioned = layoutOverlappingActivities(day.activities);
                  const isToday = isSameDay(new Date(day.date), now);

                  return (
                    <div
                      key={day.id}
                      className="relative border-r last:border-r-0 border-border"
                      style={{ height: hours.length * HOUR_HEIGHT }}
                    >
                      {/* Interactive empty hour slots */}
                      {hours.map((hour) => (
                        <button
                          key={hour}
                          type="button"
                          onClick={() => openCreateDialog(day.id, hour)}
                          aria-label={`Tambah aktivitas di Hari ${dayNum} jam ${String(hour).padStart(2, "0")}:00`}
                          style={{ height: HOUR_HEIGHT }}
                          className="block w-full border-b border-border/60 hover:bg-primary-soft/45 transition-colors text-left"
                        />
                      ))}

                      {/* Static current-time indicator line when today is visible */}
                      {isToday && nowInGridRange && (
                        <div
                          aria-hidden="true"
                          style={{ top: nowTopPx }}
                          className="pointer-events-none absolute inset-x-0 z-20 flex items-center"
                        >
                          <span className="h-2.5 w-2.5 -ml-1.5 rounded-full bg-couple-pink shrink-0" />
                          <span className="h-0.5 flex-1 bg-couple-pink" />
                        </div>
                      )}

                      {/* Positioned Two-Tone Activity Cards */}
                      {positioned.map((item) => {
                        const cat = item.activity.category || "wisata";
                        const palette = CATEGORY_STYLES[cat];
                        const topPx =
                          ((item.startMin - startHour * 60) / 60) * HOUR_HEIGHT;
                        const rawHeight =
                          ((item.endMin - item.startMin) / 60) * HOUR_HEIGHT;
                        const heightPx = Math.max(54, rawHeight - 4);
                        const widthPct = 100 / item.totalCols;
                        const leftPct = item.col * widthPct;
                        const endLabel =
                          item.activity.endTime ||
                          formatMinutesToTime(item.endMin);

                        return (
                          <button
                            key={item.activity.id}
                            type="button"
                            onClick={() => openEditDialog(day.id, item.activity)}
                            style={{
                              top: `${topPx + 2}px`,
                              height: `${heightPx}px`,
                              left: `calc(${leftPct}% + 4px)`,
                              width: `calc(${widthPct}% - 8px)`,
                            }}
                            className={cn(
                              "absolute z-10 flex flex-col overflow-hidden rounded-xl border text-left transition-shadow hover:shadow-md focus-visible:z-30",
                              palette.card
                            )}
                          >
                            <div
                              className={cn(
                                "px-2 py-1 text-[11px] font-semibold tabular-nums truncate w-full shrink-0",
                                palette.header
                              )}
                            >
                              {item.activity.time} - {endLabel}
                            </div>
                            <div
                              className={cn(
                                "px-2 py-1.5 flex-1 w-full overflow-hidden space-y-0.5",
                                palette.body
                              )}
                            >
                              <p className="text-xs font-bold leading-snug line-clamp-2">
                                {item.activity.title}
                              </p>
                              {item.activity.location && heightPx >= 76 && (
                                <p className="text-[11px] opacity-85 truncate inline-flex items-center gap-1 max-w-full">
                                  <MapPin
                                    className="h-3 w-3 shrink-0"
                                    aria-hidden="true"
                                  />
                                  <span className="truncate">
                                    {item.activity.location}
                                  </span>
                                </p>
                              )}
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Add / Edit Activity Dialog */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="sm:max-w-[460px]">
          <DialogHeader>
            <DialogTitle className="font-heading text-lg">
              {editingRef ? "Ubah Aktivitas" : "Tambah Aktivitas Baru"}
            </DialogTitle>
            <DialogDescription>
              Atur hari, rentang jam, kategori, dan lokasi kegiatan kalian berdua.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-1">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="grid gap-1.5">
                <Label htmlFor="act-day">Hari</Label>
                <Select
                  value={formDayId || effectiveDayId}
                  onValueChange={(val) => val && setFormDayId(val)}
                >
                  <SelectTrigger id="act-day" className="h-10 border-input">
                    <SelectValue placeholder="Pilih hari" />
                  </SelectTrigger>
                  <SelectContent>
                    {itinerary.map((day, idx) => (
                      <SelectItem key={day.id} value={day.id}>
                        Hari {idx + 1} ({formatDayMonth(day.date)})
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="grid gap-1.5">
                <Label htmlFor="act-category">Kategori</Label>
                <Select
                  value={formCategory}
                  onValueChange={(val) =>
                    val && setFormCategory(val as ActivityCategory)
                  }
                >
                  <SelectTrigger id="act-category" className="h-10 border-input">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="wisata">Wisata (Biru)</SelectItem>
                    <SelectItem value="kuliner">Kuliner (Pink)</SelectItem>
                    <SelectItem value="perjalanan">Perjalanan (Biru Muda)</SelectItem>
                    <SelectItem value="penginapan">Penginapan (Netral)</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="grid gap-1.5">
              <Label htmlFor="act-title">Judul Aktivitas</Label>
              <Input
                id="act-title"
                placeholder="Contoh: Sarapan & Kopi Pagi"
                value={formTitle}
                onChange={(e) => setFormTitle(e.target.value)}
                className="h-10 border-input"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="grid gap-1.5">
                <Label htmlFor="act-start">Jam Mulai</Label>
                <Input
                  id="act-start"
                  type="time"
                  value={formStartTime}
                  onChange={(e) => {
                    const nextStart = e.target.value;
                    setFormStartTime(nextStart);
                    if (
                      nextStart &&
                      parseTimeToMinutes(formEndTime) <=
                        parseTimeToMinutes(nextStart)
                    ) {
                      setFormEndTime(addMinutesToTime(nextStart, 60));
                    }
                  }}
                  className="h-10 border-input"
                />
              </div>

              <div className="grid gap-1.5">
                <Label htmlFor="act-end">Jam Selesai</Label>
                <Input
                  id="act-end"
                  type="time"
                  value={formEndTime}
                  onChange={(e) => setFormEndTime(e.target.value)}
                  className="h-10 border-input"
                />
              </div>
            </div>

            <div className="grid gap-1.5">
              <Label htmlFor="act-location">Lokasi (opsional)</Label>
              <Input
                id="act-location"
                placeholder="Contoh: Jalan Monkey Forest, Ubud"
                value={formLocation}
                onChange={(e) => setFormLocation(e.target.value)}
                className="h-10 border-input"
              />
            </div>

            <div className="grid gap-1.5">
              <Label htmlFor="act-desc">Catatan (opsional)</Label>
              <Textarea
                id="act-desc"
                rows={2}
                placeholder="Catatan singkat, misal: reservasi atas nama..."
                value={formDescription}
                onChange={(e) => setFormDescription(e.target.value)}
                className="resize-none border-input"
              />
            </div>
          </div>

          <DialogFooter className="flex-col-reverse sm:flex-row sm:justify-between gap-2">
            {editingRef ? (
              <Button
                type="button"
                variant="destructive"
                onClick={handleDeleteEditing}
                className="min-h-10 bg-destructive text-white hover:bg-destructive/90"
              >
                <Trash2 className="h-4 w-4 mr-1.5" aria-hidden="true" />
                Hapus
              </Button>
            ) : (
              <span />
            )}
            <div className="flex items-center justify-end gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setDialogOpen(false)}
                className="min-h-10"
              >
                Batal
              </Button>
              <Button
                type="button"
                onClick={handleSaveActivity}
                className="min-h-10 px-4"
              >
                {editingRef ? "Simpan Perubahan" : "Simpan Aktivitas"}
              </Button>
            </div>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
