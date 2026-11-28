"use client";

import { useState, useMemo, Suspense, type FormEvent } from "react";
import dynamic from "next/dynamic";
import { useSearchParams } from "next/navigation";
import {
  Search,
  MapPin,
  ExternalLink,
  Plus,
  Route,
  Trash2,
  Crosshair,
  AlertCircle,
} from "lucide-react";
import { useTripStore, type CustomDestination } from "@/lib/store";
import { EmptyTripNotice } from "@/components/EmptyTripNotice";
import type { MapPinItem } from "@/components/LeafletMap";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

const LeafletMap = dynamic(
  () => import("@/components/LeafletMap").then((m) => m.LeafletMap),
  {
    ssr: false,
    loading: () => (
      <div
        role="status"
        className="h-[380px] sm:h-[480px] lg:h-[calc(100vh-14rem)] min-h-[380px] w-full rounded-2xl border border-border bg-surface-panel flex items-center justify-center text-sm text-muted-foreground"
      >
        Memuat peta OpenStreetMap...
      </div>
    ),
  }
);

interface SearchResult {
  displayName: string;
  lat: number;
  lng: number;
  type: string;
}

function MapsContent() {
  const searchParams = useSearchParams();
  const focusIdParam = searchParams.get("focus");

  const { trips, activeTripId, updateTrip } = useTripStore();
  const activeTrip = trips.find((t) => t.id === activeTripId);

  const [query, setQuery] = useState("");
  const [searching, setSearching] = useState(false);
  const [searchError, setSearchError] = useState<string | null>(null);
  const [results, setResults] = useState<SearchResult[]>([]);

  const [draftPin, setDraftPin] = useState<{
    lat: number;
    lng: number;
    label?: string;
    address?: string;
  } | null>(null);
  const [pinName, setPinName] = useState("");
  const [pinBudget, setPinBudget] = useState("");
  const [pinNotes, setPinNotes] = useState("");
  const [attachingDestId, setAttachingDestId] = useState<string | null>(null);

  const [selectedPinId, setSelectedPinId] = useState<string | null>(null);
  const [showRoute, setShowRoute] = useState(true);
  const [focusTarget, setFocusTarget] = useState<{
    lat: number;
    lng: number;
    zoom?: number;
    key: number;
  } | null>(null);

  const destinations = useMemo(
    () => activeTrip?.customDestinations || [],
    [activeTrip]
  );

  const pins = useMemo<MapPinItem[]>(() => {
    if (!activeTrip) return [];
    const items: MapPinItem[] = [];
    let order = 1;
    for (const d of destinations) {
      if (typeof d.lat === "number" && typeof d.lng === "number") {
        items.push({
          id: d.id,
          label: d.name,
          lat: d.lat,
          lng: d.lng,
          kind: "destination",
          subtitle: d.address || d.time || d.notes,
          budget: d.estimatedBudget,
          order: order++,
        });
      }
    }
    for (const day of activeTrip.itinerary) {
      for (const act of day.activities) {
        if (typeof act.lat === "number" && typeof act.lng === "number") {
          items.push({
            id: `act-${act.id}`,
            label: act.title,
            lat: act.lat,
            lng: act.lng,
            kind: "activity",
            subtitle: act.location ? `${act.time} / ${act.location}` : act.time,
          });
        }
      }
    }
    return items;
  }, [activeTrip, destinations]);

  const unpinnedDestinations = useMemo(
    () =>
      destinations.filter(
        (d) => typeof d.lat !== "number" || typeof d.lng !== "number"
      ),
    [destinations]
  );

  const paramPin = useMemo(
    () => (focusIdParam ? pins.find((p) => p.id === focusIdParam) ?? null : null),
    [focusIdParam, pins]
  );

  const effectiveSelectedPinId = selectedPinId ?? paramPin?.id ?? null;
  const effectiveFocusTarget = useMemo(() => {
    if (focusTarget) return focusTarget;
    if (paramPin) {
      return { lat: paramPin.lat, lng: paramPin.lng, zoom: 15, key: 0 };
    }
    return null;
  }, [focusTarget, paramPin]);

  function focusOn(lat: number, lng: number, zoom = 15) {
    setFocusTarget((prev) => ({ lat, lng, zoom, key: (prev?.key ?? 0) + 1 }));
  }

  if (!activeTrip) {
    return <EmptyTripNotice sectionName="Peta Interaktif" />;
  }

  async function handleSearch(e: FormEvent) {
    e.preventDefault();
    const trimmed = query.trim();
    if (trimmed.length < 2) {
      setSearchError("Ketik minimal 2 huruf nama tempat.");
      return;
    }

    setSearching(true);
    setSearchError(null);
    try {
      const res = await fetch(
        `/api/geocode?q=${encodeURIComponent(trimmed)}`,
        { cache: "no-store" }
      );
      const data = (await res.json()) as {
        results?: SearchResult[];
        error?: string;
      };
      if (!res.ok) {
        setSearchError(data.error || "Pencarian lokasi gagal.");
        setResults([]);
      } else {
        setResults(data.results || []);
        if (!data.results?.length) {
          setSearchError(`Lokasi "${trimmed}" tidak ditemukan. Coba nama kota atau klik peta langsung.`);
        }
      }
    } catch {
      setSearchError("Gagal menghubungi layanan peta. Kamu tetap bisa klik peta langsung.");
    } finally {
      setSearching(false);
    }
  }

  function handlePickOnMap(lat: number, lng: number) {
    if (attachingDestId && activeTrip) {
      const target = destinations.find((d) => d.id === attachingDestId);
      if (target) {
        updateTrip(activeTrip.id, {
          customDestinations: destinations.map((d) =>
            d.id === attachingDestId ? { ...d, lat, lng } : d
          ),
        });
        toast.success(`Titik peta dipasang untuk ${target.name}.`);
        setAttachingDestId(null);
        setSelectedPinId(target.id);
        focusOn(lat, lng, 15);
        return;
      }
    }

    setDraftPin({ lat, lng, label: pinName || "Titik pilihan" });
  }

  function handlePickSearchResult(item: SearchResult) {
    const shortName = item.displayName.split(",")[0].trim();
    setResults([]);
    setSearchError(null);

    if (attachingDestId && activeTrip) {
      const target = destinations.find((d) => d.id === attachingDestId);
      if (target) {
        updateTrip(activeTrip.id, {
          customDestinations: destinations.map((d) =>
            d.id === attachingDestId
              ? { ...d, lat: item.lat, lng: item.lng, address: item.displayName }
              : d
          ),
        });
        toast.success(`Koordinat ${target.name} diperbarui.`);
        setAttachingDestId(null);
        setSelectedPinId(target.id);
        focusOn(item.lat, item.lng, 15);
        return;
      }
    }

    setDraftPin({
      lat: item.lat,
      lng: item.lng,
      label: shortName,
      address: item.displayName,
    });
    setPinName(shortName);
    focusOn(item.lat, item.lng, 15);
  }

  function handleSaveDraftPin() {
    if (!activeTrip || !draftPin) return;
    const cleanName = pinName.trim();
    if (!cleanName) {
      toast.error("Isi nama tempat terlebih dahulu.");
      return;
    }

    const newDest: CustomDestination = {
      id: crypto.randomUUID(),
      name: cleanName,
      estimatedBudget: parseFloat(pinBudget) || 0,
      notes: pinNotes.trim() || undefined,
      lat: draftPin.lat,
      lng: draftPin.lng,
      address: draftPin.address,
    };

    updateTrip(activeTrip.id, {
      customDestinations: [...destinations, newDest],
    });
    toast.success(`${cleanName} disimpan ke peta dan daftar destinasi.`);
    setSelectedPinId(newDest.id);
    setDraftPin(null);
    setPinName("");
    setPinBudget("");
    setPinNotes("");
  }

  function handleRemovePinCoords(destId: string) {
    if (!activeTrip) return;
    updateTrip(activeTrip.id, {
      customDestinations: destinations.map((d) =>
        d.id === destId ? { ...d, lat: undefined, lng: undefined } : d
      ),
    });
    toast.success("Pin dilepas dari peta (destinasi tetap tersimpan).");
  }

  return (
    <div className="p-5 md:p-8 space-y-6">
      <header className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-heading text-2xl sm:text-3xl font-bold tracking-tight text-foreground">
            Peta Liburan {activeTrip.destination}
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            Cari lokasi atau klik langsung di peta untuk menandai destinasi kalian berdua.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            type="button"
            variant={showRoute ? "default" : "outline"}
            onClick={() => setShowRoute((prev) => !prev)}
            aria-pressed={showRoute}
            className="min-h-11 rounded-xl gap-2"
          >
            <Route className="h-4 w-4" aria-hidden="true" />
            {showRoute ? "Garis Rute Aktif" : "Tampilkan Rute"}
          </Button>
          {pins.length > 0 && (
            <Button
              type="button"
              variant="outline"
              onClick={() => focusOn(pins[0].lat, pins[0].lng, 13)}
              className="min-h-11 rounded-xl gap-2"
            >
              <Crosshair className="h-4 w-4" aria-hidden="true" />
              Pusatkan Pin
            </Button>
          )}
        </div>
      </header>

      {attachingDestId && (
        <div
          role="status"
          className="rounded-xl bg-couple-pink-soft border border-couple-pink/40 px-4 py-3 flex flex-wrap items-center justify-between gap-3 text-sm text-couple-pink-ink"
        >
          <span>
            Mode pasang pin aktif untuk{" "}
            <strong>
              {destinations.find((d) => d.id === attachingDestId)?.name}
            </strong>
            . Klik titik di peta atau cari alamat di kotak pencarian.
          </span>
          <Button
            type="button"
            size="sm"
            variant="outline"
            className="min-h-9"
            onClick={() => setAttachingDestId(null)}
          >
            Batal
          </Button>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Control & Pins Panel */}
        <div className="lg:col-span-4 space-y-5">
          {/* Place Search */}
          <div className="bg-card border border-border rounded-2xl p-4 space-y-3">
            <form onSubmit={handleSearch} className="space-y-2">
              <Label htmlFor="map-place-search" className="text-sm font-semibold">
                Cari tempat di peta
              </Label>
              <div className="flex gap-2">
                <Input
                  id="map-place-search"
                  type="search"
                  placeholder={`Contoh: Pantai di ${activeTrip.destination}`}
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  className="h-11 border-input"
                />
                <Button
                  type="submit"
                  disabled={searching}
                  className="h-11 px-4 rounded-lg shrink-0"
                  aria-label="Cari lokasi"
                >
                  <Search className="h-4 w-4" aria-hidden="true" />
                </Button>
              </div>
            </form>

            {searching && (
              <p className="text-xs text-muted-foreground" role="status">
                Mencari lokasi di OpenStreetMap...
              </p>
            )}

            {searchError && (
              <div
                role="alert"
                className="flex items-start gap-2 rounded-xl bg-couple-pink-soft text-couple-pink-ink px-3 py-2.5 text-xs"
              >
                <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
                <span>{searchError}</span>
              </div>
            )}

            {results.length > 0 && (
              <ul
                aria-label="Hasil pencarian lokasi"
                className="divide-y divide-border rounded-xl border border-border overflow-hidden"
              >
                {results.map((item, idx) => (
                  <li key={`${item.lat}-${item.lng}-${idx}`}>
                    <button
                      type="button"
                      onClick={() => handlePickSearchResult(item)}
                      className="w-full text-left px-3 py-2.5 text-xs hover:bg-primary-soft transition-colors flex items-start gap-2"
                    >
                      <MapPin
                        className="h-4 w-4 text-primary shrink-0 mt-0.5"
                        aria-hidden="true"
                      />
                      <span className="text-foreground line-clamp-2">
                        {item.displayName}
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>

          {/* Save Draft Pin Form */}
          {draftPin && (
            <div className="bg-couple-pink-soft/60 border border-couple-pink/40 rounded-2xl p-4 space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="font-heading text-sm font-bold text-foreground">
                  Simpan Titik Baru
                </h2>
                <span className="text-[11px] font-mono text-muted-foreground">
                  {draftPin.lat.toFixed(4)}, {draftPin.lng.toFixed(4)}
                </span>
              </div>
              <div className="space-y-2.5">
                <div className="space-y-1">
                  <Label htmlFor="draft-pin-name" className="text-xs">
                    Nama Tempat
                  </Label>
                  <Input
                    id="draft-pin-name"
                    placeholder="Contoh: Kafe Sunset Jimbaran"
                    value={pinName}
                    onChange={(e) => setPinName(e.target.value)}
                    className="h-10 bg-card border-input"
                  />
                </div>
                <div className="space-y-1">
                  <Label htmlFor="draft-pin-budget" className="text-xs">
                    Estimasi Biaya (IDR, opsional)
                  </Label>
                  <Input
                    id="draft-pin-budget"
                    type="number"
                    min="0"
                    placeholder="Contoh: 150000"
                    value={pinBudget}
                    onChange={(e) => setPinBudget(e.target.value)}
                    className="h-10 bg-card border-input"
                  />
                </div>
                <div className="space-y-1">
                  <Label htmlFor="draft-pin-notes" className="text-xs">
                    Catatan singkat (opsional)
                  </Label>
                  <Input
                    id="draft-pin-notes"
                    placeholder="Contoh: Datang jam 5 sore"
                    value={pinNotes}
                    onChange={(e) => setPinNotes(e.target.value)}
                    className="h-10 bg-card border-input"
                  />
                </div>
                <div className="flex gap-2 pt-1">
                  <Button
                    type="button"
                    onClick={handleSaveDraftPin}
                    className="flex-1 min-h-10"
                  >
                    <Plus className="h-4 w-4 mr-1.5" aria-hidden="true" />
                    Simpan ke Peta
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => {
                      setDraftPin(null);
                      setPinName("");
                    }}
                    className="min-h-10"
                  >
                    Batal
                  </Button>
                </div>
              </div>
            </div>
          )}

          {/* Pinned Places List */}
          <section
            aria-labelledby="pinned-list-heading"
            className="bg-card border border-border rounded-2xl p-4 space-y-3"
          >
            <div className="flex items-center justify-between">
              <h2
                id="pinned-list-heading"
                className="font-heading text-sm font-bold text-foreground"
              >
                Titik Tersimpan ({pins.length})
              </h2>
              <div className="flex items-center gap-3 text-[11px] text-muted-foreground">
                <span className="inline-flex items-center gap-1">
                  <span className="h-2 w-2 rounded-full bg-primary" aria-hidden="true" />
                  Destinasi
                </span>
                <span className="inline-flex items-center gap-1">
                  <span className="h-2 w-2 rounded-full bg-couple-pink" aria-hidden="true" />
                  Jadwal
                </span>
              </div>
            </div>

            {pins.length === 0 ? (
              <p className="text-xs text-muted-foreground py-3 leading-relaxed">
                Belum ada titik lokasi di peta. Cari nama tempat di atas atau klik
                area mana saja di peta untuk memasang pin pertama.
              </p>
            ) : (
              <ul className="space-y-2 max-h-[340px] overflow-y-auto pr-1">
                {pins.map((pin) => {
                  const selected = effectiveSelectedPinId === pin.id;
                  const gmapsUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
                    `${pin.lat},${pin.lng}`
                  )}`;
                  return (
                    <li
                      key={pin.id}
                      className={cn(
                        "rounded-xl border p-3 transition-colors space-y-2",
                        selected
                          ? "bg-primary-soft border-primary/50"
                          : "bg-surface-panel border-transparent hover:border-border"
                      )}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedPinId(pin.id);
                            focusOn(pin.lat, pin.lng, 15);
                          }}
                          className="text-left flex items-start gap-2.5 min-w-0 flex-1"
                        >
                          <span
                            className={cn(
                              "h-6 w-6 rounded-full text-xs font-bold inline-flex items-center justify-center shrink-0 mt-0.5",
                              pin.kind === "destination"
                                ? "bg-primary text-primary-foreground"
                                : "bg-couple-pink text-couple-pink-foreground"
                            )}
                          >
                            {pin.kind === "destination" ? pin.order : "J"}
                          </span>
                          <span className="min-w-0">
                            <span className="block text-sm font-semibold text-foreground truncate">
                              {pin.label}
                            </span>
                            {pin.subtitle && (
                              <span className="block text-xs text-muted-foreground line-clamp-1">
                                {pin.subtitle}
                              </span>
                            )}
                          </span>
                        </button>

                        {pin.kind === "destination" && (
                          <button
                            type="button"
                            onClick={() => handleRemovePinCoords(pin.id)}
                            aria-label={`Lepas pin peta untuk ${pin.label}`}
                            className="h-8 w-8 inline-flex items-center justify-center rounded-lg text-muted-foreground hover:text-destructive hover:bg-couple-pink-soft shrink-0"
                          >
                            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                          </button>
                        )}
                      </div>

                      <div className="flex items-center justify-between text-xs pt-1 border-t border-border/60">
                        <span className="font-mono text-[11px] text-muted-foreground">
                          {pin.lat.toFixed(4)}, {pin.lng.toFixed(4)}
                        </span>
                        <a
                          href={gmapsUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 font-semibold text-primary-ink hover:underline"
                        >
                          Google Maps
                          <ExternalLink className="h-3 w-3" aria-hidden="true" />
                        </a>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}

            {unpinnedDestinations.length > 0 && (
              <div className="pt-3 border-t border-border space-y-2">
                <p className="text-xs font-semibold text-muted-foreground">
                  Destinasi belum punya pin ({unpinnedDestinations.length})
                </p>
                <div className="space-y-1.5">
                  {unpinnedDestinations.map((dest) => (
                    <div
                      key={dest.id}
                      className="flex items-center justify-between gap-2 rounded-lg bg-surface-panel px-3 py-2 text-xs"
                    >
                      <span className="font-medium text-foreground truncate">
                        {dest.name}
                      </span>
                      <Button
                        type="button"
                        size="xs"
                        variant="outline"
                        className="min-h-8 px-2.5 shrink-0"
                        onClick={() => setAttachingDestId(dest.id)}
                      >
                        Pasang Pin
                      </Button>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </section>
        </div>

        {/* Right Full Map View */}
        <div className="lg:col-span-8 space-y-2.5">
          <LeafletMap
            pins={pins}
            draftPin={draftPin}
            focusTarget={effectiveFocusTarget}
            showRoute={showRoute}
            onPickLocation={handlePickOnMap}
            onSelectPin={(id) => setSelectedPinId(id)}
          />
          <p className="text-xs text-muted-foreground">
            Tips: klik area mana saja di peta untuk menaruh pin baru, lalu klik Simpan ke Peta di panel kiri.
          </p>
        </div>
      </div>
    </div>
  );
}

export default function MapsPage() {
  return (
    <Suspense
      fallback={
        <div className="p-8 text-sm text-muted-foreground" role="status">
          Menyiapkan halaman peta...
        </div>
      }
    >
      <MapsContent />
    </Suspense>
  );
}
