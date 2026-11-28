"use client";

import { useState, useMemo, useRef, type ChangeEvent } from "react";
import { format } from "date-fns";
import {
  Upload,
  Image as ImageIcon,
  Film,
  Trash2,
  Star,
  Download,
  MapPin,
  Calendar,
  AlertCircle,
  Maximize2,
} from "lucide-react";
import { useTripStore, type MediaItem } from "@/lib/store";
import { EmptyTripNotice } from "@/components/EmptyTripNotice";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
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
} from "@/components/ui/dialog";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

function formatFileSize(bytes: number): string {
  if (bytes < 1024 * 1024) {
    return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  }
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export default function GalleryPage() {
  const { trips, activeTripId, addMedia, deleteMedia, updateTrip } =
    useTripStore();
  const activeTrip = trips.find((t) => t.id === activeTripId);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const [selectedFiles, setSelectedFiles] = useState<File[]>([]);
  const [caption, setCaption] = useState("");
  const [destinationId, setDestinationId] = useState("none");
  const [locationName, setLocationName] = useState("");
  const [takenDate, setTakenDate] = useState("");
  const [setAsCover, setSetAsCover] = useState(false);

  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState("");
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [uploadDialogOpen, setUploadDialogOpen] = useState(false);

  const [filterKind, setFilterKind] = useState<"all" | "image" | "video">("all");
  const [lightboxItem, setLightboxItem] = useState<MediaItem | null>(null);

  const mediaItems = useMemo(() => activeTrip?.media || [], [activeTrip]);
  const destinations = useMemo(
    () => activeTrip?.customDestinations || [],
    [activeTrip]
  );

  const photoCount = useMemo(
    () => mediaItems.filter((m) => m.kind === "image").length,
    [mediaItems]
  );
  const videoCount = useMemo(
    () => mediaItems.filter((m) => m.kind === "video").length,
    [mediaItems]
  );

  const filteredMedia = useMemo(() => {
    if (filterKind === "all") return mediaItems;
    return mediaItems.filter((m) => m.kind === filterKind);
  }, [mediaItems, filterKind]);

  if (!activeTrip) {
    return <EmptyTripNotice sectionName="Galeri Foto & Video" />;
  }

  function handleFileChange(e: ChangeEvent<HTMLInputElement>) {
    setUploadError(null);
    const list = e.target.files ? Array.from(e.target.files) : [];
    setSelectedFiles(list);
  }

  async function handleUpload() {
    if (!activeTrip) return;
    if (selectedFiles.length === 0) {
      setUploadError("Pilih minimal satu file foto atau video terlebih dahulu.");
      return;
    }

    setUploading(true);
    setUploadError(null);

    const linkedDest =
      destinationId !== "none"
        ? destinations.find((d) => d.id === destinationId)
        : undefined;
    const resolvedLocation =
      locationName.trim() || linkedDest?.name || activeTrip.destination;

    let uploadedCount = 0;

    try {
      for (let i = 0; i < selectedFiles.length; i++) {
        const file = selectedFiles[i];
        setUploadProgress(`Mengunggah ${i + 1} dari ${selectedFiles.length}...`);

        const formData = new FormData();
        formData.append("file", file);
        if (caption.trim()) formData.append("caption", caption.trim());
        if (linkedDest) formData.append("destinationId", linkedDest.id);
        if (resolvedLocation) formData.append("locationName", resolvedLocation);
        if (takenDate) formData.append("takenDate", takenDate);

        const res = await fetch("/api/media", {
          method: "POST",
          body: formData,
        });

        const payload = (await res.json()) as MediaItem & { error?: string };
        if (!res.ok) {
          throw new Error(
            payload.error || `Gagal mengunggah ${file.name}.`
          );
        }

        const makeCover = setAsCover && i === 0 && payload.kind === "image";
        addMedia(activeTrip.id, payload, makeCover);

        // If tied to a destination without a cover yet, set this image as destination cover
        if (linkedDest && payload.kind === "image" && !linkedDest.coverMediaId) {
          updateTrip(activeTrip.id, {
            customDestinations: destinations.map((d) =>
              d.id === linkedDest.id ? { ...d, coverMediaId: payload.id } : d
            ),
          });
        }

        uploadedCount++;
      }

      toast.success(`${uploadedCount} file berhasil disimpan ke galeri.`);
      setSelectedFiles([]);
      setCaption("");
      setDestinationId("none");
      setLocationName("");
      setTakenDate("");
      setSetAsCover(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
      setUploadDialogOpen(false);
    } catch (err) {
      setUploadError(
        err instanceof Error ? err.message : "Terjadi kendala saat mengunggah."
      );
    } finally {
      setUploading(false);
      setUploadProgress("");
    }
  }

  async function handleDelete(item: MediaItem) {
    if (!activeTrip) return;
    await deleteMedia(activeTrip.id, item.id);
    if (lightboxItem?.id === item.id) {
      setLightboxItem(null);
    }
    toast.success("Media dihapus dari album.");
  }

  function handleSetCover(item: MediaItem) {
    if (!activeTrip || item.kind !== "image") return;
    updateTrip(activeTrip.id, { coverImage: item.url });
    toast.success("Foto dijadikan sampul perjalanan.");
  }

  return (
    <div className="p-5 md:p-8 max-w-6xl mx-auto space-y-6">
      <header className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-heading text-2xl sm:text-3xl font-bold tracking-tight text-foreground">
            Galeri Foto &amp; Video
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            Album pribadi untuk liburan ke{" "}
            <strong className="text-foreground">{activeTrip.destination}</strong>.
            Simpan foto referensi, video perjalanan, dan momen liburan kalian berdua.
          </p>
        </div>

        <Button
          type="button"
          onClick={() => setUploadDialogOpen(true)}
          className="min-h-11 px-5 rounded-xl bg-couple-pink text-couple-pink-foreground hover:opacity-90 gap-2"
        >
          <Upload className="h-4 w-4" aria-hidden="true" />
          Unggah Foto / Video
        </Button>
      </header>

      {/* Filter Tabs */}
      <div
        role="tablist"
        aria-label="Filter tipe media"
        className="flex flex-wrap items-center gap-2 border-b border-border pb-3"
      >
        {(
          [
            { id: "all", label: `Semua (${mediaItems.length})` },
            { id: "image", label: `Foto (${photoCount})` },
            { id: "video", label: `Video (${videoCount})` },
          ] as const
        ).map((tab) => {
          const active = filterKind === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setFilterKind(tab.id)}
              className={cn(
                "min-h-10 px-4 rounded-xl text-sm font-medium transition-colors border",
                active
                  ? "bg-primary text-primary-foreground border-primary"
                  : "bg-card text-foreground border-border hover:bg-surface-panel"
              )}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* Media Grid or Empty State */}
      {filteredMedia.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-border bg-surface-panel p-10 text-center space-y-4 max-w-xl mx-auto">
          <div className="mx-auto flex items-center justify-center gap-2">
            <span className="h-12 w-12 rounded-xl bg-primary-soft text-primary inline-flex items-center justify-center">
              <ImageIcon className="h-6 w-6" aria-hidden="true" />
            </span>
            <span className="h-12 w-12 rounded-xl bg-couple-pink-soft text-couple-pink-ink inline-flex items-center justify-center">
              <Film className="h-6 w-6" aria-hidden="true" />
            </span>
          </div>
          <div className="space-y-1">
            <h2 className="font-heading text-lg font-bold text-foreground">
              {mediaItems.length === 0
                ? "Album masih kosong"
                : `Belum ada ${filterKind === "image" ? "foto" : "video"} di filter ini`}
            </h2>
            <p className="text-sm text-muted-foreground">
              Unggah foto referensi hotel, spot makan, atau video momen liburan
              kalian (JPG, PNG, WebP, MP4, WebM, MOV).
            </p>
          </div>
          <Button
            type="button"
            onClick={() => setUploadDialogOpen(true)}
            className="min-h-11 px-5 rounded-xl"
          >
            <Upload className="h-4 w-4 mr-2" aria-hidden="true" />
            Unggah Sekarang
          </Button>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {filteredMedia.map((item, idx) => {
            const isCover = activeTrip.coverImage === item.url;
            return (
              <article
                key={item.id}
                className="rounded-2xl border border-border bg-card overflow-hidden flex flex-col"
              >
                <div className="relative aspect-[4/3] w-full bg-surface-panel overflow-hidden">
                  {item.kind === "image" ? (
                    <img
                      src={item.url}
                      alt={item.caption || item.originalName}
                      width={640}
                      height={480}
                      fetchPriority={idx === 0 ? "high" : undefined}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <video
                      src={item.url}
                      controls
                      preload="metadata"
                      playsInline
                      width={640}
                      height={480}
                      className="h-full w-full object-cover bg-black"
                    />
                  )}

                  {isCover && (
                    <span className="absolute top-3 left-3 rounded-lg bg-couple-pink text-couple-pink-foreground px-2.5 py-1 text-xs font-semibold">
                      Sampul Trip
                    </span>
                  )}

                  <button
                    type="button"
                    onClick={() => setLightboxItem(item)}
                    aria-label={`Perbesar ${item.caption || item.originalName}`}
                    className="absolute top-3 right-3 h-9 w-9 rounded-lg bg-[#0F1422]/80 text-white hover:bg-[#0F1422] inline-flex items-center justify-center"
                  >
                    <Maximize2 className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>

                <div className="p-4 flex-1 flex flex-col justify-between gap-3">
                  <div className="space-y-1">
                    <h2 className="font-heading font-semibold text-sm text-foreground line-clamp-2">
                      {item.caption || item.originalName}
                    </h2>
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
                      {item.locationName && (
                        <span className="inline-flex items-center gap-1">
                          <MapPin className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
                          {item.locationName}
                        </span>
                      )}
                      <span className="inline-flex items-center gap-1 tabular-nums">
                        <Calendar className="h-3.5 w-3.5 text-couple-pink" aria-hidden="true" />
                        {format(
                          new Date(item.takenDate || item.createdAt),
                          "dd MMM yyyy"
                        )}
                      </span>
                      <span className="tabular-nums">{formatFileSize(item.size)}</span>
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-2 pt-2 border-t border-border">
                    {item.kind === "image" ? (
                      <Button
                        type="button"
                        variant={isCover ? "secondary" : "outline"}
                        size="sm"
                        disabled={isCover}
                        onClick={() => handleSetCover(item)}
                        className="min-h-9 text-xs gap-1.5"
                      >
                        <Star className="h-3.5 w-3.5" aria-hidden="true" />
                        {isCover ? "Sampul Aktif" : "Jadikan Sampul"}
                      </Button>
                    ) : (
                      <a
                        href={item.url}
                        download={item.originalName}
                        className="inline-flex items-center gap-1.5 min-h-9 px-3 rounded-lg border border-border text-xs font-medium text-foreground hover:bg-surface-panel"
                      >
                        <Download className="h-3.5 w-3.5" aria-hidden="true" />
                        Unduh Video
                      </a>
                    )}

                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      aria-label={`Hapus ${item.caption || item.originalName}`}
                      onClick={() => handleDelete(item)}
                      className="h-9 w-9 text-muted-foreground hover:text-destructive hover:bg-couple-pink-soft"
                    >
                      <Trash2 className="h-4 w-4" aria-hidden="true" />
                    </Button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Upload Dialog */}
      <Dialog open={uploadDialogOpen} onOpenChange={setUploadDialogOpen}>
        <DialogContent className="sm:max-w-[480px]">
          <DialogHeader>
            <DialogTitle className="font-heading text-lg">
              Unggah Foto atau Video
            </DialogTitle>
            <DialogDescription>
              Mendukung JPG, PNG, WebP, GIF (maks 15 MB) dan MP4, WebM, MOV (maks 100 MB).
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-2">
            <div className="space-y-1.5">
              <Label htmlFor="media-files">Pilih File Foto / Video</Label>
              <Input
                ref={fileInputRef}
                id="media-files"
                type="file"
                multiple
                accept="image/jpeg,image/png,image/webp,image/gif,image/avif,video/mp4,video/webm,video/quicktime"
                onChange={handleFileChange}
                className="h-11 py-2 border-input"
              />
              {selectedFiles.length > 0 && (
                <p className="text-xs text-primary-ink font-medium">
                  {selectedFiles.length} file dipilih:{" "}
                  {selectedFiles.map((f) => f.name).join(", ")}
                </p>
              )}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="media-caption">Keterangan / Caption (opsional)</Label>
              <Input
                id="media-caption"
                placeholder="Contoh: Makan malam di tepi pantai"
                value={caption}
                onChange={(e) => setCaption(e.target.value)}
                className="h-10 border-input"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="media-dest">Kaitkan ke Destinasi</Label>
                <Select
                  value={destinationId}
                  onValueChange={(v) => setDestinationId(v || "none")}
                >
                  <SelectTrigger id="media-dest" className="h-10 border-input">
                    <SelectValue placeholder="Pilih destinasi" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">Tanpa kaitan khusus</SelectItem>
                    {destinations.map((d) => (
                      <SelectItem key={d.id} value={d.id}>
                        {d.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="media-date">Tanggal Momen (opsional)</Label>
                <Input
                  id="media-date"
                  type="date"
                  value={takenDate}
                  onChange={(e) => setTakenDate(e.target.value)}
                  className="h-10 border-input"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="media-location">Nama Lokasi (opsional)</Label>
              <Input
                id="media-location"
                placeholder={`Default: ${activeTrip.destination}`}
                value={locationName}
                onChange={(e) => setLocationName(e.target.value)}
                className="h-10 border-input"
              />
            </div>

            <label className="flex items-center gap-2.5 text-sm text-foreground select-none">
              <input
                type="checkbox"
                checked={setAsCover}
                onChange={(e) => setSetAsCover(e.target.checked)}
                className="h-4 w-4 accent-primary rounded"
              />
              <span>Jadikan foto pertama sebagai sampul perjalanan</span>
            </label>

            {uploadError && (
              <div
                role="alert"
                className="flex items-start gap-2 rounded-xl bg-couple-pink-soft text-couple-pink-ink px-3.5 py-2.5 text-xs"
              >
                <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
                <span>{uploadError}</span>
              </div>
            )}

            <div className="flex justify-end gap-2 pt-2">
              <Button
                type="button"
                variant="outline"
                disabled={uploading}
                onClick={() => setUploadDialogOpen(false)}
                className="min-h-10"
              >
                Batal
              </Button>
              <Button
                type="button"
                disabled={uploading}
                onClick={handleUpload}
                className="min-h-10 px-5"
              >
                {uploading ? uploadProgress || "Mengunggah..." : "Simpan ke Galeri"}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Lightbox Viewer (Escape-closable via Dialog) */}
      <Dialog
        open={Boolean(lightboxItem)}
        onOpenChange={(open) => !open && setLightboxItem(null)}
      >
        <DialogContent className="sm:max-w-3xl">
          {lightboxItem && (
            <>
              <DialogHeader>
                <DialogTitle className="font-heading">
                  {lightboxItem.caption || lightboxItem.originalName}
                </DialogTitle>
                <DialogDescription>
                  {lightboxItem.locationName || activeTrip.destination} /{" "}
                  {format(
                    new Date(lightboxItem.takenDate || lightboxItem.createdAt),
                    "dd MMMM yyyy"
                  )}
                </DialogDescription>
              </DialogHeader>

              <div className="rounded-xl overflow-hidden bg-surface-panel border border-border">
                {lightboxItem.kind === "image" ? (
                  <img
                    src={lightboxItem.url}
                    alt={lightboxItem.caption || lightboxItem.originalName}
                    width={960}
                    height={640}
                    className="w-full max-h-[65vh] object-contain mx-auto"
                  />
                ) : (
                  <video
                    src={lightboxItem.url}
                    controls
                    playsInline
                    width={960}
                    height={540}
                    className="w-full max-h-[65vh] bg-black"
                  />
                )}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                <a
                  href={lightboxItem.url}
                  download={lightboxItem.originalName}
                  className="inline-flex items-center gap-2 min-h-10 px-4 rounded-lg border border-border text-sm font-medium text-foreground hover:bg-surface-panel"
                >
                  <Download className="h-4 w-4" aria-hidden="true" />
                  Unduh File Asli
                </a>
                <Button
                  type="button"
                  variant="destructive"
                  className="min-h-10 bg-destructive text-white hover:bg-destructive/90"
                  onClick={() => handleDelete(lightboxItem)}
                >
                  <Trash2 className="h-4 w-4 mr-1.5" aria-hidden="true" />
                  Hapus Media
                </Button>
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
