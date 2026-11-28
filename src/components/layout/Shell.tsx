"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Home,
  MapPin,
  Map as MapIcon,
  Images,
  ListChecks,
  Wallet,
  Ticket,
  FileDown,
  Menu,
  Moon,
  Sun,
  Plus,
  RefreshCw,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetTrigger,
  SheetTitle,
} from "@/components/ui/sheet";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useState, useEffect, useSyncExternalStore } from "react";
import { useTheme } from "next-themes";
import { useTripStore } from "@/lib/store";
import { ManageTripsDialog } from "@/components/ManageTripsDialog";
import { BrandMark } from "@/components/BrandMark";

const emptySubscribe = () => () => {};

const navItems = [
  { name: "Beranda", href: "/", icon: Home },
  { name: "Destinasi", href: "/destinations", icon: MapPin },
  { name: "Peta", href: "/maps", icon: MapIcon },
  { name: "Galeri", href: "/gallery", icon: Images },
  { name: "Jadwal", href: "/itinerary", icon: ListChecks },
  { name: "Keuangan", href: "/budget", icon: Wallet },
  { name: "Pemesanan", href: "/bookings", icon: Ticket },
  { name: "Ekspor PDF", href: "/export", icon: FileDown },
];

export function Shell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const { theme, setTheme } = useTheme();
  const mounted = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );
  const [manageTripsOpen, setManageTripsOpen] = useState(false);

  const {
    trips,
    activeTripId,
    setActiveTrip,
    status,
    errorMessage,
    syncState,
    hydrate,
    retrySync,
  } = useTripStore();

  useEffect(() => {
    if (status === "idle") {
      hydrate();
    }
  }, [status, hydrate]);

  const tripSwitcher = mounted && trips.length > 0 && (
    <div className="mb-5">
      <div className="flex items-center justify-between mb-1.5 px-1">
        <span className="text-xs font-semibold text-muted-foreground">
          Perjalanan aktif
        </span>
        <button
          type="button"
          onClick={() => {
            setOpen(false);
            setManageTripsOpen(true);
          }}
          className="text-xs font-semibold text-couple-pink-ink hover:underline py-1 px-1.5 rounded"
        >
          Kelola
        </button>
      </div>
      <Select
        value={activeTripId || "new"}
        onValueChange={(val) => {
          if (!val) return;
          if (val === "new") {
            setActiveTrip(null);
            router.push("/");
          } else {
            setActiveTrip(val);
          }
          setOpen(false);
        }}
      >
        <SelectTrigger
          aria-label="Pilih perjalanan aktif"
          className="w-full h-11 bg-surface-panel border-border rounded-xl text-sm font-medium"
        >
          <SelectValue placeholder="Pilih liburan">
            {activeTripId && activeTripId !== "new" ? (
              trips.find((t) => t.id === activeTripId)?.destination
            ) : (
              <span className="flex items-center gap-2">
                <Plus className="w-4 h-4" aria-hidden="true" /> Buat Liburan Baru
              </span>
            )}
          </SelectValue>
        </SelectTrigger>
        <SelectContent>
          {trips.map((t) => (
            <SelectItem key={t.id} value={t.id}>
              {t.destination}
            </SelectItem>
          ))}
          <div className="h-px bg-border my-1" />
          <SelectItem value="new" className="text-primary font-medium">
            <span className="flex items-center gap-2">
              <Plus className="w-4 h-4" aria-hidden="true" /> Semua / Buat Baru
            </span>
          </SelectItem>
        </SelectContent>
      </Select>
    </div>
  );

  const navList = (
    <nav aria-label="Navigasi utama" className="flex-1 space-y-1">
      {navItems.map((item) => {
        const active =
          item.href === "/"
            ? pathname === "/"
            : pathname === item.href || pathname.startsWith(`${item.href}/`);
        return (
          <Link
            key={item.href}
            href={item.href}
            onClick={() => setOpen(false)}
            aria-current={active ? "page" : undefined}
            className={cn(
              "flex items-center gap-3 rounded-xl px-3.5 min-h-11 text-sm font-medium transition-colors",
              active
                ? "bg-primary text-primary-foreground shadow-xs"
                : "text-muted-foreground hover:bg-primary-soft hover:text-primary-ink"
            )}
          >
            <item.icon
              className={cn(
                "h-4.5 w-4.5 shrink-0",
                active ? "text-primary-foreground" : "text-primary"
              )}
              aria-hidden="true"
            />
            <span>{item.name}</span>
          </Link>
        );
      })}
    </nav>
  );

  const footerControls = (
    <div className="pt-4 mt-4 border-t border-border space-y-2">
      {syncState === "error" && (
        <button
          type="button"
          onClick={retrySync}
          className="w-full flex items-center justify-between rounded-xl px-3.5 min-h-11 text-xs font-medium bg-couple-pink-soft text-couple-pink-ink border border-couple-pink/30 hover:opacity-90"
        >
          <span>Gagal menyimpan ke server</span>
          <span className="inline-flex items-center gap-1 underline">
            <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
            Ulangi
          </span>
        </button>
      )}
      {syncState === "saving" && (
        <p className="px-3.5 text-xs text-muted-foreground" aria-live="polite">
          Menyimpan perubahan...
        </p>
      )}

      <button
        type="button"
        onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
        className="w-full flex items-center justify-between rounded-xl px-3.5 min-h-11 text-sm font-medium text-muted-foreground hover:bg-muted hover:text-foreground transition-colors"
      >
        <span className="flex items-center gap-3">
          {mounted && theme === "dark" ? (
            <Moon className="h-4.5 w-4.5 text-primary" aria-hidden="true" />
          ) : (
            <Sun className="h-4.5 w-4.5 text-couple-pink" aria-hidden="true" />
          )}
          <span>Tampilan</span>
        </span>
        {mounted && (
          <span className="text-xs font-semibold px-2 py-0.5 rounded-md bg-surface-panel text-foreground border border-border">
            {theme === "dark" ? "Gelap" : "Terang"}
          </span>
        )}
      </button>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-surface-panel">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-lg focus:bg-primary focus:px-4 focus:py-2.5 focus:text-sm focus:font-semibold focus:text-primary-foreground"
      >
        Langsung ke konten utama
      </a>

      {/* Desktop Left Navigation Rail */}
      <aside className="hidden md:flex md:w-64 lg:w-64 shrink-0 flex-col border-r border-border bg-sidebar p-5">
        <Link
          href="/"
          className="flex items-center gap-2.5 px-1 mb-7 rounded-lg"
        >
          <BrandMark className="h-9 w-9 shrink-0" />
          <div>
            <span className="block font-heading font-bold text-lg leading-tight tracking-tight text-foreground">
              FaDepPlanner
            </span>
            <span className="block text-xs text-muted-foreground">
              Liburan Berdua
            </span>
          </div>
        </Link>

        {tripSwitcher}
        {navList}
        {footerControls}
      </aside>

      <div className="flex flex-1 flex-col min-w-0 bg-background">
        {/* Mobile Header */}
        <header className="flex h-16 items-center justify-between border-b border-border bg-sidebar px-4 md:hidden sticky top-0 z-30">
          <Link href="/" className="flex items-center gap-2.5 min-w-0">
            <BrandMark className="h-8 w-8 shrink-0" />
            <span className="font-heading font-bold text-base tracking-tight truncate">
              FaDepPlanner
            </span>
          </Link>

          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
              aria-label="Ubah tema tampilan"
              className="h-11 w-11 inline-flex items-center justify-center rounded-lg text-muted-foreground hover:bg-muted hover:text-foreground"
            >
              {mounted && theme === "dark" ? (
                <Moon className="h-5 w-5" aria-hidden="true" />
              ) : (
                <Sun className="h-5 w-5" aria-hidden="true" />
              )}
            </button>

            <Sheet open={open} onOpenChange={setOpen}>
              <SheetTrigger
                render={
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    className="h-11 w-11"
                    aria-label="Buka menu navigasi"
                  >
                    <Menu className="h-5 w-5" aria-hidden="true" />
                  </Button>
                }
              />
              <SheetContent
                side="left"
                className="w-72 p-5 flex flex-col bg-sidebar"
              >
                <SheetTitle className="sr-only">Menu Navigasi</SheetTitle>
                <div className="flex items-center gap-2.5 mb-6">
                  <BrandMark className="h-8 w-8" />
                  <div>
                    <span className="block font-heading font-bold text-lg leading-tight">
                      FaDepPlanner
                    </span>
                    <span className="block text-xs text-muted-foreground">
                      Liburan Berdua
                    </span>
                  </div>
                </div>
                {tripSwitcher}
                {navList}
                {footerControls}
              </SheetContent>
            </Sheet>
          </div>
        </header>

        {/* Main Workspace */}
        <main id="main-content" className="flex-1 min-w-0">
          {status === "loading" ? (
            <div
              className="flex flex-col items-center justify-center min-h-[60vh] gap-3 p-6 text-center"
              role="status"
              aria-live="polite"
            >
              <div className="h-8 w-8 rounded-full border-2 border-primary border-t-couple-pink animate-spin" />
              <p className="text-sm font-medium text-muted-foreground">
                Memuat rencana liburan berdua...
              </p>
            </div>
          ) : status === "error" ? (
            <div
              className="flex flex-col items-center justify-center min-h-[60vh] gap-4 p-6 text-center max-w-md mx-auto"
              role="alert"
            >
              <p className="font-heading text-lg font-semibold text-foreground">
                Data liburan gagal dimuat
              </p>
              <p className="text-sm text-muted-foreground">
                {errorMessage || "Terjadi kendala saat membaca data dari server."}
              </p>
              <Button
                type="button"
                onClick={() => hydrate()}
                className="min-h-11 px-5"
              >
                <RefreshCw className="h-4 w-4 mr-2" aria-hidden="true" />
                Muat Ulang Data
              </Button>
            </div>
          ) : (
            children
          )}
        </main>
      </div>

      <ManageTripsDialog
        open={manageTripsOpen}
        onOpenChange={setManageTripsOpen}
      />
    </div>
  );
}
