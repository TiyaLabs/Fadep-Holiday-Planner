"use client";

import { useState, useMemo } from "react";
import Link from "next/link";
import { eachDayOfInterval, parseISO } from "date-fns";
import {
  MapPin,
  Clock,
  Wallet,
  Plus,
  Trash2,
  FileText,
  CalendarPlus,
  Map as MapIcon,
  Search,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle, CardFooter } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  useTripStore,
  type CustomDestination,
  type DayItinerary,
} from "@/lib/store";
import { addMinutesToTime } from "@/lib/itinerary-layout";
import { EmptyTripNotice } from "@/components/EmptyTripNotice";
import { toast } from "sonner";

interface GeoMatch {
  displayName: string;
  lat: number;
  lng: number;
}

export default function DestinationsPage() {
  const { activeTripId, trips, updateTrip, updateItinerary } = useTripStore();
  const activeTrip = trips.find((t) => t.id === activeTripId);

  const destinations = useMemo(
    () => activeTrip?.customDestinations || [],
    [activeTrip]
  );
  const mediaItems = useMemo(() => activeTrip?.media || [], [activeTrip]);

  const [isOpen, setIsOpen] = useState(false);
  const [name, setName] = useState("");
  const [time, setTime] = useState("");
  const [budget, setBudget] = useState("");
  const [notes, setNotes] = useState("");
  const [pickedCoord, setPickedCoord] = useState<{
    lat: number;
    lng: number;
    address: string;
  } | null>(null);
  const [geoResults, setGeoResults] = useState<GeoMatch[]>([]);
  const [geoLoading, setGeoLoading] = useState(false);

  if (!activeTrip) {
    return <EmptyTripNotice sectionName="Daftar Destinasi" />;
  }

  async function handleLookupCoords() {
    if (!name.trim()) {
      toast.error("Isi nama tempat dulu sebelum mencari koordinat peta.");
      return;
    }
    setGeoLoading(true);
    try {
      const q = `${name.trim()} ${activeTrip?.destination || ""}`.trim();
      const res = await fetch(`/api/geocode?q=${encodeURIComponent(q)}`);
      const data = (await res.json()) as { results?: GeoMatch[]; error?: string };
      if (!res.ok) {
        toast.error(data.error || "Pencarian lokasi gagal.");
        setGeoResults([]);
      } else if (!data.results?.length) {
        toast.info("Koordinat tidak ditemukan. Kamu bisa pasang pin manual di halaman Peta.");
        setGeoResults([]);
      } else {
        setGeoResults(data.results.slice(0, 4));
      }
    } catch {
      toast.error("Tidak dapat terhubung ke layanan pencarian peta.");
    } finally {
      setGeoLoading(false);
    }
  }

  function handleAddDestination() {
    if (!activeTrip) return;
    if (!name.trim()) {
      toast.error("Nama destinasi wajib diisi.");
      return;
    }

    const newDest: CustomDestination = {
      id: crypto.randomUUID(),
      name: name.trim(),
      time: time.trim() || undefined,
      estimatedBudget: parseFloat(budget) || 0,
      notes: notes.trim() || undefined,
      lat: pickedCoord?.lat,
      lng: pickedCoord?.lng,
      address: pickedCoord?.address,
    };

    updateTrip(activeTrip.id, {
      customDestinations: [...destinations, newDest],
    });

    toast.success(`${newDest.name} ditambahkan ke daftar destinasi.`);
    setIsOpen(false);
    setName("");
    setTime("");
    setBudget("");
    setNotes("");
    setPickedCoord(null);
    setGeoResults([]);
  }

  function handleDelete(id: string) {
    if (!activeTrip) return;
    updateTrip(activeTrip.id, {
      customDestinations: destinations.filter((d) => d.id !== id),
    });
    toast.success("Destinasi dihapus.");
  }

  function handleAddToItinerary(dest: CustomDestination) {
    if (!activeTrip) return;

    let currentItinerary: DayItinerary[] = activeTrip.itinerary;
    if (currentItinerary.length === 0) {
      try {
        const days = eachDayOfInterval({
          start: parseISO(activeTrip.startDate),
          end: parseISO(activeTrip.endDate),
        });
        currentItinerary = days.map((date, idx) => ({
          id: `day-${idx + 1}`,
          date: date.toISOString(),
          activities: [],
        }));
      } catch {
        currentItinerary = [
          {
            id: "day-1",
            date: activeTrip.startDate,
            activities: [],
          },
        ];
      }
    }

    const startTime = dest.time?.match(/^\d{2}:\d{2}$/) ? dest.time : "10:00";
    const updated = currentItinerary.map((day, idx) => {
      if (idx !== 0) return day;
      const nextActivities = [
        ...day.activities,
        {
          id: crypto.randomUUID(),
          title: dest.name,
          time: startTime,
          endTime: addMinutesToTime(startTime, 90),
          category: "wisata" as const,
          location: dest.address || dest.name,
          description: dest.notes,
          lat: dest.lat,
          lng: dest.lng,
        },
      ].sort((a, b) => a.time.localeCompare(b.time));
      return { ...day, activities: nextActivities };
    });

    updateItinerary(activeTrip.id, updated);
    toast.success(`${dest.name} dimasukkan ke Jadwal Hari 1.`);
  }

  return (
    <div className="p-5 md:p-8 max-w-6xl mx-auto space-y-6">
      <header className="flex flex-col sm:flex-row justify-between items-start sm:items-end gap-4">
        <div>
          <h1 className="font-heading text-2xl sm:text-3xl font-bold tracking-tight text-foreground">
            Destinasi {activeTrip.destination}
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            Daftar tempat yang ingin kalian datangi berdua beserta estimasi biaya dan titik petanya.
          </p>
        </div>

        <Dialog open={isOpen} onOpenChange={setIsOpen}>
          <DialogTrigger
            render={
              <Button type="button" className="min-h-11 px-4 rounded-xl">
                <Plus className="w-4 h-4 mr-2" aria-hidden="true" />
                Tambah Destinasi
              </Button>
            }
          />
          <DialogContent className="sm:max-w-[460px]">
            <DialogHeader>
              <DialogTitle className="font-heading text-lg">
                Tambah Destinasi Baru
              </DialogTitle>
              <DialogDescription>
                Kamu juga bisa langsung cari titik koordinatnya agar tampil di Peta.
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4 py-2">
              <div className="space-y-1.5">
                <Label htmlFor="dest-name">Nama Tempat</Label>
                <div className="flex gap-2">
                  <Input
                    id="dest-name"
                    placeholder="Contoh: Pantai Melasti"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="h-10 border-input"
                  />
                  <Button
                    type="button"
                    variant="outline"
                    disabled={geoLoading}
                    onClick={handleLookupCoords}
                    className="h-10 px-3 shrink-0"
                    title="Cari titik koordinat di OpenStreetMap"
                  >
                    <Search className="h-4 w-4 mr-1" aria-hidden="true" />
                    {geoLoading ? "..." : "Peta"}
                  </Button>
                </div>
              </div>

              {geoResults.length > 0 && (
                <ul className="rounded-xl border border-border divide-y divide-border overflow-hidden">
                  {geoResults.map((r, i) => (
                    <li key={`${r.lat}-${r.lng}-${i}`}>
                      <button
                        type="button"
                        onClick={() => {
                          setPickedCoord({
                            lat: r.lat,
                            lng: r.lng,
                            address: r.displayName,
                          });
                          setGeoResults([]);
                        }}
                        className="w-full text-left px-3 py-2 text-xs hover:bg-primary-soft text-foreground line-clamp-2"
                      >
                        {r.displayName}
                      </button>
                    </li>
                  ))}
                </ul>
              )}

              {pickedCoord && (
                <div className="rounded-xl bg-primary-soft text-primary-ink px-3 py-2 text-xs flex items-center justify-between gap-2">
                  <span className="truncate">
                    Pin terpilih: {pickedCoord.address}
                  </span>
                  <button
                    type="button"
                    onClick={() => setPickedCoord(null)}
                    className="underline shrink-0 font-semibold"
                  >
                    Hapus
                  </button>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label htmlFor="dest-time">Jam Kunjungan (opsional)</Label>
                  <Input
                    id="dest-time"
                    placeholder="Contoh: 16:30 atau Sore"
                    value={time}
                    onChange={(e) => setTime(e.target.value)}
                    className="h-10 border-input"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="dest-budget">Estimasi Biaya (IDR)</Label>
                  <Input
                    id="dest-budget"
                    type="number"
                    min="0"
                    placeholder="Contoh: 125000"
                    value={budget}
                    onChange={(e) => setBudget(e.target.value)}
                    className="h-10 border-input"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="dest-notes">Catatan (opsional)</Label>
                <Textarea
                  id="dest-notes"
                  placeholder="Contoh: Pesan meja menghadap pantai sebelum jam 5"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  className="resize-none border-input"
                />
              </div>

              <Button
                type="button"
                className="w-full min-h-11"
                onClick={handleAddDestination}
              >
                Simpan Destinasi
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </header>

      {destinations.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-border bg-surface-panel p-10 text-center space-y-3 max-w-xl mx-auto">
          <div className="mx-auto h-12 w-12 rounded-xl bg-primary-soft text-primary flex items-center justify-center">
            <MapPin className="w-6 h-6" aria-hidden="true" />
          </div>
          <h2 className="font-heading text-lg font-bold text-foreground">
            Belum ada destinasi tersimpan
          </h2>
          <p className="text-sm text-muted-foreground">
            Tambahkan tempat wisata, kafe, atau penginapan yang ingin kalian kunjungi berdua.
          </p>
          <div className="flex flex-wrap justify-center gap-2 pt-1">
            <Button
              type="button"
              className="min-h-11 px-4 rounded-xl"
              onClick={() => setIsOpen(true)}
            >
              Tambah Destinasi Pertama
            </Button>
            <Link
              href="/maps"
              className="inline-flex items-center justify-center min-h-11 px-4 rounded-xl border border-border bg-card text-sm font-medium text-foreground hover:bg-muted"
            >
              Atau Pilih dari Peta
            </Link>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {destinations.map((item) => {
            const cover = mediaItems.find(
              (m) => m.id === item.coverMediaId && m.kind === "image"
            );
            const hasCoords =
              typeof item.lat === "number" && typeof item.lng === "number";

            return (
              <Card
                key={item.id}
                className="overflow-hidden flex flex-col border-border rounded-2xl transition-shadow hover:shadow-md"
              >
                {cover && (
                  <div className="aspect-[16/9] w-full bg-surface-panel overflow-hidden">
                    <img
                      src={cover.url}
                      alt={item.name}
                      width={480}
                      height={270}
                      className="h-full w-full object-cover"
                    />
                  </div>
                )}

                <CardHeader className="p-4 pb-2">
                  <div className="flex justify-between items-start gap-2">
                    <CardTitle className="font-heading text-lg font-bold text-foreground">
                      {item.name}
                    </CardTitle>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      aria-label={`Hapus destinasi ${item.name}`}
                      className="h-9 w-9 text-muted-foreground hover:text-destructive hover:bg-couple-pink-soft shrink-0"
                      onClick={() => handleDelete(item.id)}
                    >
                      <Trash2 className="w-4 h-4" aria-hidden="true" />
                    </Button>
                  </div>
                </CardHeader>

                <CardContent className="p-4 pt-1 flex-1 space-y-3">
                  {item.address && (
                    <p className="text-xs text-muted-foreground line-clamp-2">
                      {item.address}
                    </p>
                  )}
                  {item.notes && (
                    <div className="flex items-start gap-2 text-sm text-muted-foreground">
                      <FileText className="w-4 h-4 mt-0.5 shrink-0 text-primary" aria-hidden="true" />
                      <p className="line-clamp-3">{item.notes}</p>
                    </div>
                  )}
                  <div className="flex flex-wrap gap-3 text-xs font-medium pt-1">
                    {item.time && (
                      <span className="inline-flex items-center gap-1.5 text-primary-ink bg-primary-soft px-2.5 py-1 rounded-lg">
                        <Clock className="w-3.5 h-3.5" aria-hidden="true" />
                        {item.time}
                      </span>
                    )}
                    <span className="inline-flex items-center gap-1.5 text-couple-pink-ink bg-couple-pink-soft px-2.5 py-1 rounded-lg tabular-nums">
                      <Wallet className="w-3.5 h-3.5" aria-hidden="true" />
                      Rp {(item.estimatedBudget || 0).toLocaleString("id-ID")}
                    </span>
                  </div>
                </CardContent>

                <CardFooter className="p-4 pt-0 flex flex-wrap gap-2">
                  <Button
                    type="button"
                    variant="secondary"
                    className="flex-1 min-h-10 text-xs font-semibold"
                    onClick={() => handleAddToItinerary(item)}
                  >
                    <CalendarPlus className="w-4 h-4 mr-1.5" aria-hidden="true" />
                    Masuk Jadwal
                  </Button>
                  <Link
                    href={
                      hasCoords
                        ? `/maps?focus=${encodeURIComponent(item.id)}`
                        : "/maps"
                    }
                    className="inline-flex items-center justify-center min-h-10 px-3 rounded-lg border border-border bg-card text-xs font-semibold text-primary-ink hover:bg-primary-soft gap-1.5"
                  >
                    <MapIcon className="w-3.5 h-3.5" aria-hidden="true" />
                    {hasCoords ? "Lihat Pin" : "Pasang Pin"}
                  </Link>
                </CardFooter>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
