"use client";

import { useState, useMemo } from "react";
import Link from "next/link";
import { differenceInCalendarDays, format } from "date-fns";
import {
  Search,
  MapPin,
  Calendar,
  Wallet,
  Trash2,
  Plus,
  Plane,
  TrainFront,
  Ship,
  Car,
  Images,
  Map as MapIcon,
  ListChecks,
  Play,
  Users,
} from "lucide-react";
import { useTripStore, type Trip } from "@/lib/store";
import { CreateTripDialog } from "@/components/CreateTripDialog";
import { DeleteTripDialog } from "@/components/DeleteTripDialog";
import { TripCalendar } from "@/components/TripCalendar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";
import { toast } from "sonner";

const TRANSPORT_OPTIONS = [
  { value: "Pesawat", label: "Pesawat", icon: Plane },
  { value: "Kereta", label: "Kereta", icon: TrainFront },
  { value: "Kapal", label: "Kapal", icon: Ship },
  { value: "Mobil", label: "Mobil", icon: Car },
];

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "P";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[1][0]).toUpperCase();
}

export default function HomePage() {
  const { trips, activeTripId, setActiveTrip, updateTrip, profile } =
    useTripStore();
  const activeTrip = trips.find((t) => t.id === activeTripId);

  const [tripToDelete, setTripToDelete] = useState<Trip | null>(null);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [highlightTab, setHighlightTab] = useState<"all" | "media" | "places">(
    "all"
  );

  const destinations = useMemo(
    () => activeTrip?.customDestinations || [],
    [activeTrip]
  );
  const mediaItems = useMemo(() => activeTrip?.media || [], [activeTrip]);

  const filteredHighlights = useMemo(() => {
    if (!activeTrip) return [];
    const q = searchQuery.trim().toLowerCase();

    const mediaCards = mediaItems.map((m) => ({
      id: `media-${m.id}`,
      kind: m.kind as "image" | "video",
      title: m.caption || m.originalName,
      subtitle: m.locationName || activeTrip.destination,
      meta: m.takenDate
        ? format(new Date(m.takenDate), "dd MMM yyyy")
        : format(new Date(m.createdAt), "dd MMM yyyy"),
      url: m.url,
      href: "/gallery",
      source: "media" as const,
    }));

    const placeCards = destinations.map((d) => {
      const cover = mediaItems.find(
        (m) => m.id === d.coverMediaId && m.kind === "image"
      );
      return {
        id: `place-${d.id}`,
        kind: "place" as const,
        title: d.name,
        subtitle: d.time || d.address || activeTrip.destination,
        meta:
          d.estimatedBudget && d.estimatedBudget > 0
            ? `Rp ${d.estimatedBudget.toLocaleString("id-ID")}`
            : "Destinasi tersimpan",
        url: cover?.url,
        href: d.lat && d.lng ? `/maps?focus=${encodeURIComponent(d.id)}` : "/destinations",
        source: "places" as const,
      };
    });

    const combined =
      highlightTab === "media"
        ? mediaCards
        : highlightTab === "places"
          ? placeCards
          : [...mediaCards, ...placeCards];

    if (!q) return combined.slice(0, 3);
    return combined
      .filter(
        (item) =>
          item.title.toLowerCase().includes(q) ||
          item.subtitle.toLowerCase().includes(q)
      )
      .slice(0, 3);
  }, [activeTrip, destinations, mediaItems, searchQuery, highlightTab]);

  const filteredSavedSpots = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return destinations.slice(0, 4);
    return destinations
      .filter(
        (d) =>
          d.name.toLowerCase().includes(q) ||
          (d.notes && d.notes.toLowerCase().includes(q)) ||
          (d.address && d.address.toLowerCase().includes(q))
      )
      .slice(0, 4);
  }, [destinations, searchQuery]);

  if (!activeTrip) {
    return (
      <div className="p-5 md:p-8 lg:p-10 max-w-5xl mx-auto space-y-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-border pb-6">
          <div>
            <h1 className="font-heading text-3xl font-bold tracking-tight text-foreground">
              Halo, {profile.partnerOne} &amp; {profile.partnerTwo}
            </h1>
            <p className="text-sm text-muted-foreground mt-1">
              {trips.length === 0
                ? "Belum ada rencana liburan tersimpan. Mulai buat perjalanan pertama kalian berdua."
                : "Pilih perjalanan yang ingin dibuka atau tambahkan rencana baru."}
            </p>
          </div>
          <CreateTripDialog />
        </div>

        {trips.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-border bg-surface-panel p-8 sm:p-12 text-center max-w-xl mx-auto space-y-5">
            <div className="mx-auto h-14 w-14 rounded-2xl bg-primary-soft text-primary flex items-center justify-center">
              <MapPin className="h-7 w-7" aria-hidden="true" />
            </div>
            <div className="space-y-2">
              <h2 className="font-heading text-xl font-semibold text-foreground">
                Mulai Rencana Liburan Pertama
              </h2>
              <p className="text-sm text-muted-foreground leading-relaxed">
                Simpan tujuan wisata, pasang pin di peta interaktif, catat tabungan
                berdua, dan kumpulkan foto serta video kenangan dalam satu tempat.
              </p>
            </div>
            <CreateTripDialog>
              <Button type="button" className="min-h-11 px-6 rounded-xl">
                <Plus className="h-4 w-4 mr-2" aria-hidden="true" />
                Buat Rencana Pertama
              </Button>
            </CreateTripDialog>
          </div>
        ) : (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {trips.map((t, index) => (
              <article
                key={t.id}
                className="rounded-2xl border border-border bg-card overflow-hidden flex flex-col justify-between transition-shadow hover:shadow-md"
              >
                <div>
                  <div className="aspect-[16/10] w-full bg-primary-soft relative overflow-hidden">
                    {t.coverImage ? (
                      <img
                        src={t.coverImage}
                        alt={`Sampul liburan ke ${t.destination}`}
                        width={640}
                        height={400}
                        fetchPriority={index === 0 ? "high" : undefined}
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <div className="h-full w-full flex flex-col items-center justify-center gap-2 text-primary-ink">
                        <MapIcon className="h-8 w-8" aria-hidden="true" />
                        <span className="text-xs font-medium">Belum ada foto sampul</span>
                      </div>
                    )}
                  </div>
                  <div className="p-4 space-y-2">
                    <div className="flex items-start justify-between gap-2">
                      <h2 className="font-heading text-lg font-bold text-foreground truncate">
                        {t.destination}
                      </h2>
                      <button
                        type="button"
                        aria-label={`Hapus liburan ke ${t.destination}`}
                        onClick={() => {
                          setTripToDelete(t);
                          setDeleteDialogOpen(true);
                        }}
                        className="h-9 w-9 inline-flex items-center justify-center rounded-lg text-muted-foreground hover:text-destructive hover:bg-couple-pink-soft shrink-0"
                      >
                        <Trash2 className="h-4 w-4" aria-hidden="true" />
                      </button>
                    </div>
                    <p className="text-xs text-muted-foreground flex items-center gap-1.5 tabular-nums">
                      <Calendar className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                      {format(new Date(t.startDate), "dd MMM yyyy")} -{" "}
                      {format(new Date(t.endDate), "dd MMM yyyy")}
                    </p>
                    <div className="flex items-center justify-between pt-1 text-xs text-muted-foreground tabular-nums">
                      <span className="inline-flex items-center gap-1">
                        <Users className="h-3.5 w-3.5" aria-hidden="true" />
                        {t.peopleCount} orang
                      </span>
                      <span className="font-semibold text-foreground">
                        Rp {t.totalBudget.toLocaleString("id-ID")}
                      </span>
                    </div>
                  </div>
                </div>
                <div className="p-4 pt-0">
                  <Button
                    type="button"
                    className="w-full min-h-11 rounded-xl"
                    onClick={() => setActiveTrip(t.id)}
                  >
                    Buka Rencana Liburan
                  </Button>
                </div>
              </article>
            ))}
          </div>
        )}

        <DeleteTripDialog
          trip={tripToDelete}
          open={deleteDialogOpen}
          onOpenChange={setDeleteDialogOpen}
        />
      </div>
    );
  }

  const daysUntil = differenceInCalendarDays(
    new Date(activeTrip.startDate),
    new Date()
  );
  const isPast = daysUntil < 0;
  const totalExpenses = activeTrip.expenses.reduce(
    (acc, curr) => acc + curr.amount,
    0
  );
  const totalSavings = (activeTrip.savings || []).reduce(
    (acc, curr) => acc + curr.amount,
    0
  );
  const remainingBudget = activeTrip.totalBudget - totalExpenses;
  const spentPercent =
    activeTrip.totalBudget > 0
      ? Math.min(100, Math.round((totalExpenses / activeTrip.totalBudget) * 100))
      : 0;
  const totalActivities = activeTrip.itinerary.reduce(
    (acc, day) => acc + day.activities.length,
    0
  );
  const pinnedCount =
    destinations.filter((d) => typeof d.lat === "number" && typeof d.lng === "number")
      .length +
    activeTrip.itinerary.reduce(
      (acc, day) =>
        acc +
        day.activities.filter(
          (a) => typeof a.lat === "number" && typeof a.lng === "number"
        ).length,
      0
    );

  return (
    <div className="flex flex-col xl:flex-row min-h-full">
      {/* Center Primary Canvas */}
      <div className="flex-1 min-w-0 p-5 md:p-8 space-y-7">
        {/* Top Greeting & Search Header */}
        <header className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="min-w-0">
            <h1 className="font-heading text-2xl sm:text-3xl font-bold tracking-tight text-foreground truncate">
              Halo, {profile.partnerOne} &amp; {profile.partnerTwo}
            </h1>
            <p className="text-sm text-muted-foreground mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-1">
              <span>
                Rencana aktif:{" "}
                <strong className="text-foreground">{activeTrip.destination}</strong>
              </span>
              <span aria-hidden="true">/</span>
              <span className="text-couple-pink-ink font-medium tabular-nums">
                {isPast
                  ? "Perjalanan sudah berlalu"
                  : daysUntil === 0
                    ? "Berangkat hari ini"
                    : `${daysUntil} hari lagi`}
              </span>
            </p>
          </div>

          <div className="flex items-center gap-2.5 w-full lg:w-auto">
            <div className="relative flex-1 lg:w-64">
              <Label htmlFor="home-search" className="sr-only">
                Cari destinasi atau foto
              </Label>
              <Input
                id="home-search"
                type="search"
                placeholder="Cari destinasi atau foto..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="h-11 pl-4 pr-10 rounded-xl bg-surface-panel border-border"
              />
              <Search
                className="h-4 w-4 text-primary absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
            </div>

            <CreateTripDialog>
              <Button
                type="button"
                variant="outline"
                className="min-h-11 px-3.5 rounded-xl border-border shrink-0"
              >
                <Plus className="h-4 w-4 sm:mr-1.5" aria-hidden="true" />
                <span className="hidden sm:inline">Trip Baru</span>
              </Button>
            </CreateTripDialog>
          </div>
        </header>

        {/* Featured Media & Destinations Strip (Tourvisto 3-card focal row) */}
        <section aria-labelledby="highlights-heading" className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="space-y-2">
              <h2
                id="highlights-heading"
                className="font-heading text-lg font-bold text-foreground"
              >
                Sorotan {activeTrip.destination}
              </h2>
              <div
                role="tablist"
                aria-label="Filter sorotan perjalanan"
                className="flex items-center gap-5 border-b border-border"
              >
                {(
                  [
                    { id: "all", label: "Semua" },
                    { id: "media", label: `Foto & Video (${mediaItems.length})` },
                    { id: "places", label: `Destinasi (${destinations.length})` },
                  ] as const
                ).map((tab) => {
                  const selected = highlightTab === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      role="tab"
                      aria-selected={selected}
                      onClick={() => setHighlightTab(tab.id)}
                      className={cn(
                        "pb-2 text-sm font-medium border-b-2 -mb-px transition-colors min-h-9",
                        selected
                          ? "border-couple-pink text-foreground font-semibold"
                          : "border-transparent text-muted-foreground hover:text-foreground"
                      )}
                    >
                      {tab.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <Link
              href={highlightTab === "places" ? "/destinations" : "/gallery"}
              className="text-sm font-semibold text-primary-ink hover:underline py-2"
            >
              Lihat semua
            </Link>
          </div>

          {filteredHighlights.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-border bg-surface-panel p-6 sm:p-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
              <div className="space-y-1">
                <p className="font-heading font-semibold text-foreground">
                  {searchQuery
                    ? `Tidak ada hasil untuk "${searchQuery}"`
                    : "Belum ada foto, video, atau destinasi"}
                </p>
                <p className="text-sm text-muted-foreground">
                  {searchQuery
                    ? "Coba kata kunci lain atau bersihkan kotak pencarian."
                    : "Unggah foto atau video kenangan kalian, atau tambahkan destinasi impian untuk ditampilkan di sini."}
                </p>
              </div>
              <div className="flex flex-wrap gap-2 shrink-0">
                <Link
                  href="/gallery"
                  className="inline-flex items-center justify-center min-h-11 px-4 rounded-xl bg-primary text-primary-foreground text-sm font-semibold hover:bg-primary/90"
                >
                  Unggah Foto / Video
                </Link>
                <Link
                  href="/destinations"
                  className="inline-flex items-center justify-center min-h-11 px-4 rounded-xl bg-couple-pink-soft text-couple-pink-ink border border-couple-pink/30 text-sm font-semibold hover:opacity-90"
                >
                  Tambah Destinasi
                </Link>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {filteredHighlights.map((card, index) => (
                <Link
                  key={card.id}
                  href={card.href}
                  className="group relative aspect-[4/5] rounded-2xl overflow-hidden border border-border bg-surface-panel block transition-shadow hover:shadow-md"
                >
                  {card.kind === "video" && card.url ? (
                    <video
                      src={card.url}
                      muted
                      playsInline
                      preload="metadata"
                      width={480}
                      height={600}
                      className="h-full w-full object-cover"
                    />
                  ) : card.url ? (
                    <img
                      src={card.url}
                      alt={card.title}
                      width={480}
                      height={600}
                      fetchPriority={index === 0 ? "high" : undefined}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <div className="h-full w-full bg-primary-soft flex flex-col items-center justify-center p-6 text-center gap-2">
                      <MapPin className="h-8 w-8 text-primary" aria-hidden="true" />
                      <span className="text-xs font-medium text-primary-ink">
                        Belum ada foto tempat ini
                      </span>
                    </div>
                  )}

                  {card.kind === "video" && (
                    <span className="absolute top-3 right-3 inline-flex items-center gap-1 rounded-lg bg-[#0F1422]/85 text-white px-2.5 py-1 text-xs font-semibold">
                      <Play className="h-3 w-3 fill-current" aria-hidden="true" />
                      Video
                    </span>
                  )}

                  {/* Solid-bottom scrim guarantees >= 7:1 contrast for white text over any photo */}
                  <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#0F1422]/95 via-[#0F1422]/70 to-transparent p-4 pt-12 text-white">
                    <p className="font-heading font-semibold text-base leading-snug line-clamp-2">
                      {card.title}
                    </p>
                    <p className="text-xs text-white/90 mt-1 truncate">
                      {card.subtitle}
                    </p>
                    <p className="text-xs text-[#FBCFE8] font-medium mt-1.5 tabular-nums">
                      {card.meta}
                    </p>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </section>

        {/* Lower Split Row: Trip Calendar + Saved Places List */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <TripCalendar
            startDate={activeTrip.startDate}
            endDate={activeTrip.endDate}
          />

          <section
            aria-labelledby="saved-spots-heading"
            className="bg-card border border-border rounded-2xl p-5 flex flex-col justify-between"
          >
            <div>
              <div className="flex items-center justify-between gap-2 mb-4">
                <h2
                  id="saved-spots-heading"
                  className="font-heading text-base font-semibold text-foreground"
                >
                  Destinasi Pilihan
                </h2>
                <Link
                  href="/maps"
                  className="text-xs font-semibold text-primary-ink hover:underline py-1"
                >
                  Buka Peta ({pinnedCount} pin)
                </Link>
              </div>

              {filteredSavedSpots.length === 0 ? (
                <div className="rounded-xl border border-dashed border-border bg-surface-panel p-6 text-center space-y-2">
                  <p className="text-sm font-medium text-foreground">
                    Belum ada destinasi tersimpan
                  </p>
                  <p className="text-xs text-muted-foreground">
                    Tambahkan tempat tujuan agar langsung tampil di daftar ini dan di peta.
                  </p>
                  <Link
                    href="/destinations"
                    className="inline-flex items-center justify-center min-h-10 px-4 mt-1 rounded-lg bg-primary text-primary-foreground text-xs font-semibold hover:bg-primary/90"
                  >
                    Tambah Destinasi
                  </Link>
                </div>
              ) : (
                <ul className="space-y-2.5">
                  {filteredSavedSpots.map((spot) => {
                    const cover = mediaItems.find(
                      (m) => m.id === spot.coverMediaId && m.kind === "image"
                    );
                    const targetHref =
                      typeof spot.lat === "number" && typeof spot.lng === "number"
                        ? `/maps?focus=${encodeURIComponent(spot.id)}`
                        : "/destinations";
                    return (
                      <li key={spot.id}>
                        <Link
                          href={targetHref}
                          className="flex items-center gap-3 p-2.5 rounded-xl bg-surface-panel hover:bg-primary-soft/70 border border-transparent hover:border-primary/30 transition-colors"
                        >
                          {cover ? (
                            <img
                              src={cover.url}
                              alt={spot.name}
                              width={48}
                              height={48}
                              className="h-12 w-12 rounded-lg object-cover shrink-0"
                            />
                          ) : (
                            <div className="h-12 w-12 rounded-lg bg-couple-pink-soft text-couple-pink-ink flex items-center justify-center shrink-0">
                              <MapPin className="h-5 w-5" aria-hidden="true" />
                            </div>
                          )}
                          <div className="min-w-0 flex-1">
                            <p className="text-sm font-semibold text-foreground truncate">
                              {spot.name}
                            </p>
                            <p className="text-xs text-muted-foreground truncate">
                              {spot.address || spot.time || activeTrip.destination}
                            </p>
                          </div>
                          <div className="text-right shrink-0 tabular-nums">
                            <p className="text-xs font-bold text-foreground">
                              {spot.estimatedBudget && spot.estimatedBudget > 0
                                ? `Rp ${spot.estimatedBudget.toLocaleString("id-ID")}`
                                : "Gratis / TBA"}
                            </p>
                            {typeof spot.lat === "number" && (
                              <p className="text-[11px] font-medium text-primary-ink">
                                Ada di peta
                              </p>
                            )}
                          </div>
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>

            <div className="mt-4 pt-3 border-t border-border flex items-center justify-between gap-2">
              <Link
                href="/destinations"
                className="text-xs font-semibold text-couple-pink-ink hover:underline py-1"
              >
                Kelola semua destinasi
              </Link>
              <button
                type="button"
                onClick={() => {
                  setTripToDelete(activeTrip);
                  setDeleteDialogOpen(true);
                }}
                className="text-xs font-medium text-muted-foreground hover:text-destructive inline-flex items-center gap-1 py-1"
              >
                <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                Hapus trip ini
              </button>
            </div>
          </section>
        </div>
      </div>

      {/* Right Contextual Panel (Tourvisto right column, tailored strictly for two partners) */}
      <aside
        aria-label="Ringkasan pasangan dan anggaran"
        className="w-full xl:w-80 2xl:w-[340px] shrink-0 bg-surface-panel border-t xl:border-t-0 xl:border-l border-border p-5 md:p-6 space-y-6"
      >
        {/* Couple Identity Block */}
        <div className="flex items-center gap-3.5">
          <div className="flex items-center shrink-0" aria-hidden="true">
            <span className="h-11 w-11 rounded-full bg-primary text-primary-foreground font-heading font-bold text-sm inline-flex items-center justify-center ring-2 ring-surface-panel">
              {getInitials(profile.partnerOne)}
            </span>
            <span className="h-11 w-11 -ml-3 rounded-full bg-couple-pink text-couple-pink-foreground font-heading font-bold text-sm inline-flex items-center justify-center ring-2 ring-surface-panel">
              {getInitials(profile.partnerTwo)}
            </span>
          </div>
          <div className="min-w-0">
            <p className="font-heading font-bold text-sm text-foreground truncate">
              {profile.partnerOne} &amp; {profile.partnerTwo}
            </p>
            <p className="text-xs text-muted-foreground tabular-nums">
              {`${trips.length} liburan, ${mediaItems.length} foto & video`}
            </p>
          </div>
        </div>

        {/* Transportation Quick Selector */}
        <div className="space-y-2.5">
          <div className="flex items-center justify-between">
            <h2 className="font-heading text-sm font-bold text-foreground">
              Transportasi Utama
            </h2>
            <span className="text-xs font-medium text-primary-ink">
              {activeTrip.transport}
            </span>
          </div>
          <div className="grid grid-cols-4 gap-2">
            {TRANSPORT_OPTIONS.map((opt) => {
              const selected = activeTrip.transport === opt.value;
              const Icon = opt.icon;
              return (
                <button
                  key={opt.value}
                  type="button"
                  aria-pressed={selected}
                  onClick={() => {
                    updateTrip(activeTrip.id, { transport: opt.value });
                    toast.success(`Transportasi diubah ke ${opt.label}.`);
                  }}
                  className={cn(
                    "flex flex-col items-center justify-center gap-1 rounded-xl py-2.5 px-1 min-h-[60px] text-xs font-medium border transition-colors",
                    selected
                      ? "bg-primary text-primary-foreground border-primary"
                      : "bg-card text-foreground border-border hover:bg-primary-soft hover:text-primary-ink"
                  )}
                >
                  <Icon className="h-4.5 w-4.5" aria-hidden="true" />
                  <span>{opt.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Quick Couple Workspace Links */}
        <div className="space-y-2.5">
          <h2 className="font-heading text-sm font-bold text-foreground">
            Menu Cepat Liburan
          </h2>
          <div className="space-y-2">
            <Link
              href="/gallery"
              className="flex items-center justify-between gap-3 rounded-xl bg-card border border-border px-3.5 py-3 hover:border-couple-pink/50 transition-colors"
            >
              <span className="flex items-center gap-3 min-w-0">
                <span className="h-9 w-9 rounded-lg bg-couple-pink-soft text-couple-pink-ink inline-flex items-center justify-center shrink-0">
                  <Images className="h-4.5 w-4.5" aria-hidden="true" />
                </span>
                <span className="min-w-0">
                  <span className="block text-sm font-semibold text-foreground">
                    Galeri Foto &amp; Video
                  </span>
                  <span className="block text-xs text-muted-foreground tabular-nums">
                    {mediaItems.length} kenangan tersimpan
                  </span>
                </span>
              </span>
            </Link>

            <Link
              href="/maps"
              className="flex items-center justify-between gap-3 rounded-xl bg-card border border-border px-3.5 py-3 hover:border-primary/50 transition-colors"
            >
              <span className="flex items-center gap-3 min-w-0">
                <span className="h-9 w-9 rounded-lg bg-primary-soft text-primary-ink inline-flex items-center justify-center shrink-0">
                  <MapIcon className="h-4.5 w-4.5" aria-hidden="true" />
                </span>
                <span className="min-w-0">
                  <span className="block text-sm font-semibold text-foreground">
                    Peta Interaktif
                  </span>
                  <span className="block text-xs text-muted-foreground tabular-nums">
                    {pinnedCount} titik lokasi ditandai
                  </span>
                </span>
              </span>
            </Link>

            <Link
              href="/itinerary"
              className="flex items-center justify-between gap-3 rounded-xl bg-card border border-border px-3.5 py-3 hover:border-primary/50 transition-colors"
            >
              <span className="flex items-center gap-3 min-w-0">
                <span className="h-9 w-9 rounded-lg bg-primary-soft text-primary-ink inline-flex items-center justify-center shrink-0">
                  <ListChecks className="h-4.5 w-4.5" aria-hidden="true" />
                </span>
                <span className="min-w-0">
                  <span className="block text-sm font-semibold text-foreground">
                    Jadwal Harian
                  </span>
                  <span className="block text-xs text-muted-foreground tabular-nums">
                    {totalActivities} aktivitas di {activeTrip.itinerary.length} hari
                  </span>
                </span>
              </span>
            </Link>
          </div>
        </div>

        {/* Focal Trip Budget Card (Solid Cobalt Blue + Rose Pink bar, zero gradient slop) */}
        <section
          aria-labelledby="budget-card-heading"
          className="rounded-2xl bg-[#1D4ED8] dark:bg-[#1E3A8A] text-white p-5 space-y-4"
        >
          <div className="flex items-center justify-between">
            <h2
              id="budget-card-heading"
              className="text-xs font-semibold uppercase tracking-wide text-blue-100"
            >
              Sisa Anggaran
            </h2>
            <span className="flex items-center" aria-hidden="true">
              <span className="h-3.5 w-3.5 rounded-full bg-white/85 inline-block" />
              <span className="h-3.5 w-3.5 -ml-1.5 rounded-full bg-[#F472B6] inline-block" />
            </span>
          </div>

          <div className="space-y-1 tabular-nums">
            <p className="font-heading text-2xl font-bold tracking-tight">
              Rp {remainingBudget.toLocaleString("id-ID")}
            </p>
            <p className="text-xs text-blue-100">
              Terpakai Rp {totalExpenses.toLocaleString("id-ID")} dari Rp{" "}
              {activeTrip.totalBudget.toLocaleString("id-ID")}
            </p>
          </div>

          <div className="space-y-1.5">
            <div className="w-full h-2 rounded-full bg-white/25 overflow-hidden">
              <div
                className="h-full rounded-full bg-[#F472B6]"
                style={{ width: `${spentPercent}%` }}
              />
            </div>
            <div className="flex items-center justify-between text-xs text-blue-100 tabular-nums">
              <span>Tabungan: Rp {totalSavings.toLocaleString("id-ID")}</span>
              <span>{spentPercent}%</span>
            </div>
          </div>

          <Link
            href="/budget"
            className="w-full min-h-10 rounded-xl bg-white text-[#1E3A8A] hover:bg-blue-50 text-xs font-bold inline-flex items-center justify-center gap-2 transition-colors"
          >
            <Wallet className="h-4 w-4" aria-hidden="true" />
            Kelola Keuangan Berdua
          </Link>
        </section>
      </aside>

      <DeleteTripDialog
        trip={tripToDelete}
        open={deleteDialogOpen}
        onOpenChange={setDeleteDialogOpen}
      />
    </div>
  );
}
