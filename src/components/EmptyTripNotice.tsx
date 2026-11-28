"use client";

import Link from "next/link";
import { MapPin } from "lucide-react";
import { CreateTripDialog } from "@/components/CreateTripDialog";

export function EmptyTripNotice({ sectionName }: { sectionName: string }) {
  return (
    <div className="p-5 md:p-8 max-w-xl mx-auto min-h-[60vh] flex items-center justify-center">
      <div className="w-full rounded-2xl border border-dashed border-border bg-surface-panel p-8 text-center space-y-4">
        <div className="mx-auto h-12 w-12 rounded-xl bg-primary-soft text-primary flex items-center justify-center">
          <MapPin className="h-6 w-6" aria-hidden="true" />
        </div>
        <div className="space-y-1.5">
          <h1 className="font-heading text-xl font-bold text-foreground">
            Belum ada perjalanan aktif
          </h1>
          <p className="text-sm text-muted-foreground">
            Pilih atau buat rencana liburan terlebih dahulu untuk membuka {sectionName}.
          </p>
        </div>
        <div className="flex flex-wrap items-center justify-center gap-2.5 pt-1">
          <CreateTripDialog />
          <Link
            href="/"
            className="inline-flex items-center justify-center min-h-11 px-4 rounded-xl border border-border bg-card text-sm font-medium text-foreground hover:bg-muted"
          >
            Kembali ke Beranda
          </Link>
        </div>
      </div>
    </div>
  );
}
