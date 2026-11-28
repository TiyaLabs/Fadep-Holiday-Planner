"use client";

import { useState, useEffect } from "react";
import { format, eachDayOfInterval, parseISO } from "date-fns";
import {
  DndContext,
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
} from "@dnd-kit/core";
import {
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { Plus, ListChecks } from "lucide-react";
import { useTripStore, type Activity, type DayItinerary } from "@/lib/store";
import { SortableActivity } from "@/components/SortableActivity";
import { EmptyTripNotice } from "@/components/EmptyTripNotice";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogTrigger,
} from "@/components/ui/dialog";
import { toast } from "sonner";

export default function ItineraryPage() {
  const { trips, activeTripId, updateItinerary } = useTripStore();
  const activeTrip = trips.find((t) => t.id === activeTripId);
  const [activeTab, setActiveTab] = useState<string>("");

  const [title, setTitle] = useState("");
  const [time, setTime] = useState("");
  const [location, setLocation] = useState("");
  const [description, setDescription] = useState("");
  const [isDialogOpen, setIsDialogOpen] = useState(false);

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

  const effectiveTab = activeTrip?.itinerary.some((d) => d.id === activeTab)
    ? activeTab
    : activeTrip?.itinerary[0]?.id || "";

  const sensors = useSensors(
    useSensor(PointerSensor),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    })
  );

  if (!activeTrip) {
    return <EmptyTripNotice sectionName="Jadwal Perjalanan" />;
  }

  function handleDragEnd(event: DragEndEvent, dayId: string) {
    if (!activeTrip) return;
    const { active, over } = event;
    if (!over || active.id === over.id) return;

    const dayIndex = activeTrip.itinerary.findIndex((d) => d.id === dayId);
    if (dayIndex === -1) return;

    const newItinerary = activeTrip.itinerary.map((day, idx) => {
      if (idx !== dayIndex) return day;
      const oldIndex = day.activities.findIndex((a) => a.id === active.id);
      const newIndex = day.activities.findIndex((a) => a.id === over.id);
      return {
        ...day,
        activities: arrayMove(day.activities, oldIndex, newIndex),
      };
    });

    updateItinerary(activeTrip.id, newItinerary);
  }

  function handleAddActivity() {
    if (!activeTrip) return;
    if (!title.trim() || !time) {
      toast.error("Judul aktivitas dan jam wajib diisi.");
      return;
    }

    const dayIndex = activeTrip.itinerary.findIndex((d) => d.id === effectiveTab);
    if (dayIndex === -1) return;

    const newActivity: Activity = {
      id: crypto.randomUUID(),
      title: title.trim(),
      time,
      location: location.trim() || undefined,
      description: description.trim() || undefined,
    };

    const newItinerary = activeTrip.itinerary.map((day, idx) => {
      if (idx !== dayIndex) return day;
      const activities = [...day.activities, newActivity].sort((a, b) =>
        a.time.localeCompare(b.time)
      );
      return { ...day, activities };
    });

    updateItinerary(activeTrip.id, newItinerary);
    toast.success("Aktivitas ditambahkan ke jadwal.");
    setIsDialogOpen(false);
    setTitle("");
    setTime("");
    setLocation("");
    setDescription("");
  }

  return (
    <div className="p-5 md:p-8 max-w-5xl mx-auto space-y-6">
      <header className="flex flex-col sm:flex-row justify-between items-start sm:items-end gap-4">
        <div>
          <h1 className="font-heading text-2xl sm:text-3xl font-bold tracking-tight text-foreground">
            Jadwal Perjalanan
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            Susun aktivitas harian untuk liburan ke{" "}
            <strong className="text-foreground">{activeTrip.destination}</strong>.
            Seret pegangan di kiri kartu untuk mengubah urutan.
          </p>
        </div>

        <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
          <DialogTrigger
            render={
              <Button type="button" className="min-h-11 px-4 rounded-xl">
                <Plus className="mr-2 h-4 w-4" aria-hidden="true" />
                Tambah Aktivitas
              </Button>
            }
          />
          <DialogContent className="sm:max-w-[440px]">
            <DialogHeader>
              <DialogTitle className="font-heading text-lg">
                Tambah Aktivitas Baru
              </DialogTitle>
              <DialogDescription>
                Aktivitas akan masuk ke hari yang sedang dibuka.
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4 py-2">
              <div className="grid gap-1.5">
                <Label htmlFor="act-title">Judul Aktivitas</Label>
                <Input
                  id="act-title"
                  placeholder="Contoh: Sarapan di Kafe Ubud"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="h-10 border-input"
                />
              </div>
              <div className="grid gap-1.5">
                <Label htmlFor="act-time">Jam</Label>
                <Input
                  id="act-time"
                  type="time"
                  value={time}
                  onChange={(e) => setTime(e.target.value)}
                  className="h-10 border-input"
                />
              </div>
              <div className="grid gap-1.5">
                <Label htmlFor="act-location">Lokasi (opsional)</Label>
                <Input
                  id="act-location"
                  placeholder="Contoh: Jalan Monkey Forest"
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  className="h-10 border-input"
                />
              </div>
              <div className="grid gap-1.5">
                <Label htmlFor="act-desc">Catatan (opsional)</Label>
                <Input
                  id="act-desc"
                  placeholder="Catatan tambahan untuk kalian berdua"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="h-10 border-input"
                />
              </div>
              <Button
                type="button"
                onClick={handleAddActivity}
                className="w-full min-h-11"
              >
                Simpan Aktivitas
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </header>

      {activeTrip.itinerary.length > 0 && effectiveTab ? (
        <Tabs
          value={effectiveTab}
          onValueChange={(val) => val && setActiveTab(val)}
          className="w-full"
        >
          <TabsList className="w-full flex overflow-x-auto justify-start bg-transparent h-auto p-0 gap-2 border-b border-border rounded-none mb-5 pb-3">
            {activeTrip.itinerary.map((day, idx) => (
              <TabsTrigger
                key={day.id}
                value={day.id}
                className="min-h-10 rounded-xl px-4 py-2 border border-border bg-card text-foreground whitespace-nowrap shrink-0 flex-none data-active:bg-primary data-active:text-primary-foreground data-active:border-primary"
              >
                Hari {idx + 1} ({format(new Date(day.date), "dd MMM")})
              </TabsTrigger>
            ))}
          </TabsList>

          {activeTrip.itinerary.map((day) => (
            <TabsContent key={day.id} value={day.id} className="mt-0">
              <div className="bg-surface-panel border border-border rounded-2xl p-5 sm:p-6 min-h-[360px]">
                <h2 className="font-heading font-semibold text-lg mb-5 flex items-center gap-2 text-foreground">
                  <ListChecks className="h-5 w-5 text-primary" aria-hidden="true" />
                  <span>
                    Rencana {format(new Date(day.date), "EEEE, dd MMMM yyyy")}
                  </span>
                </h2>

                {day.activities.length === 0 ? (
                  <div className="flex flex-col items-center justify-center py-12 text-center border border-dashed border-border rounded-xl bg-card space-y-2 px-4">
                    <ListChecks
                      className="h-8 w-8 text-muted-foreground"
                      aria-hidden="true"
                    />
                    <p className="font-medium text-sm text-foreground">
                      Belum ada aktivitas di hari ini
                    </p>
                    <p className="text-xs text-muted-foreground">
                      Klik Tambah Aktivitas untuk mulai menyusun agenda harian kalian.
                    </p>
                  </div>
                ) : (
                  <DndContext
                    sensors={sensors}
                    collisionDetection={closestCenter}
                    onDragEnd={(e) => handleDragEnd(e, day.id)}
                  >
                    <SortableContext
                      items={day.activities.map((a) => a.id)}
                      strategy={verticalListSortingStrategy}
                    >
                      <div className="space-y-3">
                        {day.activities.map((activity) => (
                          <SortableActivity
                            key={activity.id}
                            activity={activity}
                            onDelete={(activityId) => {
                              const next = activeTrip.itinerary.map((d) =>
                                d.id === day.id
                                  ? {
                                      ...d,
                                      activities: d.activities.filter(
                                        (a) => a.id !== activityId
                                      ),
                                    }
                                  : d
                              );
                              updateItinerary(activeTrip.id, next);
                              toast.success("Aktivitas dihapus.");
                            }}
                          />
                        ))}
                      </div>
                    </SortableContext>
                  </DndContext>
                )}
              </div>
            </TabsContent>
          ))}
        </Tabs>
      ) : null}
    </div>
  );
}
