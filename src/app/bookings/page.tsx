"use client";

import { useState } from "react";
import {
  Plus,
  Plane,
  Hotel,
  Ticket,
  FileText,
  CheckCircle2,
  Clock,
  Trash2,
  ExternalLink,
} from "lucide-react";
import { useTripStore, type Booking } from "@/lib/store";
import { EmptyTripNotice } from "@/components/EmptyTripNotice";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from "@/components/ui/card";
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
  DialogTrigger,
} from "@/components/ui/dialog";
import { toast } from "sonner";

export default function BookingsPage() {
  const { trips, activeTripId, updateTrip } = useTripStore();
  const activeTrip = trips.find((t) => t.id === activeTripId);
  const bookings = activeTrip?.bookings || [];

  const [isOpen, setIsOpen] = useState(false);
  const [type, setType] = useState("Pesawat");
  const [provider, setProvider] = useState("");
  const [code, setCode] = useState("");
  const [price, setPrice] = useState("");
  const [status, setStatus] = useState<"Lunas" | "Belum Lunas">("Lunas");
  const [file, setFile] = useState<File | null>(null);
  const [saving, setSaving] = useState(false);

  if (!activeTrip) {
    return <EmptyTripNotice sectionName="Pemesanan & E-Tiket" />;
  }

  async function handleSave() {
    if (!activeTrip) return;
    if (!provider.trim() || !code.trim()) {
      toast.error("Penyedia dan kode booking wajib diisi.");
      return;
    }

    setSaving(true);
    try {
      let mediaUrl: string | undefined;
      let storedName: string | undefined;
      let fileName: string | undefined;

      if (file) {
        const formData = new FormData();
        formData.append("file", file);
        const res = await fetch("/api/media", {
          method: "POST",
          body: formData,
        });
        const uploaded = (await res.json()) as {
          url?: string;
          storedName?: string;
          originalName?: string;
          error?: string;
        };
        if (!res.ok) {
          throw new Error(uploaded.error || "Gagal mengunggah file e-tiket.");
        }
        mediaUrl = uploaded.url;
        storedName = uploaded.storedName;
        fileName = uploaded.originalName || file.name;
      }

      const newBooking: Booking = {
        id: crypto.randomUUID(),
        type,
        provider: provider.trim(),
        bookingCode: code.trim().toUpperCase(),
        price: parseFloat(price) || 0,
        status,
        fileName,
        mediaUrl,
        storedName,
      };

      updateTrip(activeTrip.id, { bookings: [...bookings, newBooking] });
      toast.success("Pemesanan berhasil disimpan.");
      setIsOpen(false);
      setProvider("");
      setCode("");
      setPrice("");
      setFile(null);
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Gagal menyimpan pemesanan."
      );
    } finally {
      setSaving(false);
    }
  }

  async function handleDeleteBooking(booking: Booking) {
    if (!activeTrip) return;
    updateTrip(activeTrip.id, {
      bookings: bookings.filter((b) => b.id !== booking.id),
    });
    if (booking.storedName) {
      await fetch(`/api/media/${encodeURIComponent(booking.storedName)}`, {
        method: "DELETE",
      }).catch(() => undefined);
    }
    toast.success("Pemesanan dihapus.");
  }

  function getIcon(itemType: string) {
    switch (itemType) {
      case "Pesawat":
        return <Plane className="h-5 w-5 text-primary" aria-hidden="true" />;
      case "Hotel":
        return <Hotel className="h-5 w-5 text-couple-pink" aria-hidden="true" />;
      case "Kereta":
        return <Ticket className="h-5 w-5 text-primary" aria-hidden="true" />;
      default:
        return <FileText className="h-5 w-5 text-muted-foreground" aria-hidden="true" />;
    }
  }

  return (
    <div className="p-5 md:p-8 max-w-6xl mx-auto space-y-6">
      <header className="flex flex-col sm:flex-row justify-between items-start sm:items-end gap-4">
        <div>
          <h1 className="font-heading text-2xl sm:text-3xl font-bold tracking-tight text-foreground">
            Pemesanan &amp; E-Tiket
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            Simpan kode booking pesawat, hotel, dan dokumen e-tiket kalian di satu tempat privat.
          </p>
        </div>

        <Dialog open={isOpen} onOpenChange={setIsOpen}>
          <DialogTrigger
            render={
              <Button type="button" className="min-h-11 px-4 rounded-xl">
                <Plus className="mr-2 h-4 w-4" aria-hidden="true" />
                Tambah Pemesanan
              </Button>
            }
          />
          <DialogContent className="sm:max-w-[440px]">
            <DialogHeader>
              <DialogTitle className="font-heading text-lg">
                Tambah Reservasi
              </DialogTitle>
              <DialogDescription>
                Lampirkan e-tiket PDF atau gambar agar langsung bisa dibuka dari ponsel.
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4 py-2">
              <div className="grid gap-1.5">
                <Label htmlFor="booking-type">Tipe Reservasi</Label>
                <Select
                  value={type}
                  onValueChange={(val) => val && setType(val)}
                >
                  <SelectTrigger id="booking-type" className="h-10 border-input">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Pesawat">Pesawat</SelectItem>
                    <SelectItem value="Kereta">Kereta</SelectItem>
                    <SelectItem value="Hotel">Hotel</SelectItem>
                    <SelectItem value="Tiket Atraksi">Tiket Atraksi</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="grid gap-1.5">
                <Label htmlFor="booking-provider">Penyedia</Label>
                <Input
                  id="booking-provider"
                  placeholder="Contoh: Garuda Indonesia, Traveloka"
                  value={provider}
                  onChange={(e) => setProvider(e.target.value)}
                  className="h-10 border-input"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="grid gap-1.5">
                  <Label htmlFor="booking-code">Kode Booking / PNR</Label>
                  <Input
                    id="booking-code"
                    placeholder="Contoh: AB12CD"
                    value={code}
                    onChange={(e) => setCode(e.target.value)}
                    className="h-10 border-input"
                  />
                </div>
                <div className="grid gap-1.5">
                  <Label htmlFor="booking-price">Harga (IDR)</Label>
                  <Input
                    id="booking-price"
                    type="number"
                    min="0"
                    placeholder="Contoh: 1850000"
                    value={price}
                    onChange={(e) => setPrice(e.target.value)}
                    className="h-10 border-input"
                  />
                </div>
              </div>
              <div className="grid gap-1.5">
                <Label htmlFor="booking-status">Status Pembayaran</Label>
                <Select
                  value={status}
                  onValueChange={(val) =>
                    setStatus((val as "Lunas" | "Belum Lunas") || "Lunas")
                  }
                >
                  <SelectTrigger id="booking-status" className="h-10 border-input">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Lunas">Lunas</SelectItem>
                    <SelectItem value="Belum Lunas">Belum Lunas</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="grid gap-1.5">
                <Label htmlFor="booking-file">
                  Unggah E-Tiket (PDF / JPG / PNG, opsional)
                </Label>
                <Input
                  id="booking-file"
                  type="file"
                  accept="application/pdf,image/jpeg,image/png,image/webp"
                  onChange={(e) => setFile(e.target.files?.[0] || null)}
                  className="h-11 py-2 border-input"
                />
              </div>
              <Button
                type="button"
                disabled={saving}
                onClick={handleSave}
                className="w-full min-h-11"
              >
                {saving ? "Menyimpan..." : "Simpan Pemesanan"}
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </header>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {bookings.length === 0 ? (
          <div className="col-span-full py-12 text-center border border-dashed border-border rounded-2xl bg-surface-panel space-y-2 px-4">
            <Ticket
              className="h-8 w-8 mx-auto text-muted-foreground"
              aria-hidden="true"
            />
            <p className="font-heading font-semibold text-foreground">
              Belum ada pemesanan tersimpan
            </p>
            <p className="text-sm text-muted-foreground">
              Catat tiket pesawat, hotel, atau kereta beserta lampiran e-tiketnya di sini.
            </p>
          </div>
        ) : (
          bookings.map((b) => {
            const isPaid = b.status === "Lunas" || b.status === "Paid";
            return (
              <Card
                key={b.id}
                className="rounded-2xl border-border overflow-hidden flex flex-col justify-between"
              >
                <CardHeader className="pb-2 flex flex-row items-start justify-between gap-2">
                  <div className="space-y-1 min-w-0">
                    <CardTitle className="font-heading text-base flex items-center gap-2">
                      {getIcon(b.type)}
                      <span className="truncate">{b.provider}</span>
                    </CardTitle>
                    <CardDescription>
                      Kode:{" "}
                      <strong className="text-foreground font-mono tracking-wider">
                        {b.bookingCode}
                      </strong>
                    </CardDescription>
                  </div>

                  <div className="flex items-center gap-1 shrink-0">
                    {isPaid ? (
                      <span className="inline-flex items-center text-xs font-semibold text-primary-ink bg-primary-soft px-2.5 py-1 rounded-lg">
                        <CheckCircle2 className="mr-1 h-3.5 w-3.5" aria-hidden="true" />
                        Lunas
                      </span>
                    ) : (
                      <span className="inline-flex items-center text-xs font-semibold text-couple-pink-ink bg-couple-pink-soft px-2.5 py-1 rounded-lg">
                        <Clock className="mr-1 h-3.5 w-3.5" aria-hidden="true" />
                        Belum Lunas
                      </span>
                    )}
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      aria-label={`Hapus pemesanan ${b.provider}`}
                      onClick={() => handleDeleteBooking(b)}
                      className="h-8 w-8 text-muted-foreground hover:text-destructive hover:bg-couple-pink-soft"
                    >
                      <Trash2 className="h-4 w-4" aria-hidden="true" />
                    </Button>
                  </div>
                </CardHeader>

                <CardContent className="space-y-3">
                  <div className="flex justify-between items-center text-sm tabular-nums">
                    <span className="text-muted-foreground">Harga</span>
                    <span className="font-bold text-foreground">
                      Rp {b.price.toLocaleString("id-ID")}
                    </span>
                  </div>

                  {b.fileName && b.mediaUrl && (
                    <div className="pt-3 border-t border-border flex items-center justify-between gap-2">
                      <span className="text-xs text-muted-foreground truncate flex items-center gap-1.5">
                        <FileText className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                        {b.fileName}
                      </span>
                      <a
                        href={b.mediaUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 min-h-9 px-3 rounded-lg bg-primary-soft text-primary-ink text-xs font-semibold hover:opacity-90 shrink-0"
                      >
                        Buka
                        <ExternalLink className="h-3 w-3" aria-hidden="true" />
                      </a>
                    </div>
                  )}
                </CardContent>
              </Card>
            );
          })
        )}
      </div>
    </div>
  );
}
