"use client";

import { useState } from "react";
import { format } from "date-fns";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Trip, useTripStore } from "@/lib/store";
import { Trash2, Check, Calendar, Wallet, Users, Plus } from "lucide-react";
import { DeleteTripDialog } from "./DeleteTripDialog";
import { CreateTripDialog } from "./CreateTripDialog";

interface ManageTripsDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function ManageTripsDialog({
  open,
  onOpenChange,
}: ManageTripsDialogProps) {
  const { trips, activeTripId, setActiveTrip } = useTripStore();
  const [tripToDelete, setTripToDelete] = useState<Trip | null>(null);
  const [deleteOpen, setDeleteOpen] = useState(false);

  const handleSelectTrip = (id: string) => {
    setActiveTrip(id);
    onOpenChange(false);
  };

  return (
    <>
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="sm:max-w-[540px] max-h-[85vh] flex flex-col">
          <DialogHeader>
            <DialogTitle className="font-heading">
              Kelola Rencana Liburan
            </DialogTitle>
            <DialogDescription>
              Pilih perjalanan yang ingin dibuka atau hapus rencana yang sudah tidak dipakai.
            </DialogDescription>
          </DialogHeader>

          <div className="flex-1 overflow-y-auto pr-1 my-2 space-y-2.5">
            {trips.length === 0 ? (
              <div className="text-center py-8 text-sm text-muted-foreground">
                Belum ada rencana liburan tersimpan.
              </div>
            ) : (
              trips.map((t) => {
                const isActive = t.id === activeTripId;
                return (
                  <div
                    key={t.id}
                    className={`flex items-center justify-between gap-3 p-3.5 rounded-xl border transition-colors ${
                      isActive
                        ? "bg-primary-soft border-primary/40"
                        : "bg-card border-border hover:border-primary/40"
                    }`}
                  >
                    <div className="space-y-1 min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <span className="font-semibold text-sm truncate text-foreground">
                          {t.destination}
                        </span>
                        {isActive && (
                          <span className="inline-flex items-center gap-1 rounded-md bg-primary text-primary-foreground px-2 py-0.5 text-xs font-semibold">
                            <Check className="w-3 h-3" aria-hidden="true" /> Aktif
                          </span>
                        )}
                      </div>
                      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground tabular-nums">
                        <span className="inline-flex items-center gap-1">
                          <Calendar className="w-3 h-3" aria-hidden="true" />
                          {format(new Date(t.startDate), "dd MMM yyyy")} -{" "}
                          {format(new Date(t.endDate), "dd MMM yyyy")}
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <Users className="w-3 h-3" aria-hidden="true" />
                          {t.peopleCount} orang
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <Wallet className="w-3 h-3" aria-hidden="true" />
                          Rp {t.totalBudget.toLocaleString("id-ID")}
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      {!isActive && (
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          className="min-h-9"
                          onClick={() => handleSelectTrip(t.id)}
                        >
                          Buka
                        </Button>
                      )}
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        className="h-9 w-9 text-muted-foreground hover:text-destructive hover:bg-couple-pink-soft"
                        aria-label={`Hapus liburan ke ${t.destination}`}
                        onClick={() => {
                          setTripToDelete(t);
                          setDeleteOpen(true);
                        }}
                      >
                        <Trash2 className="w-4 h-4" aria-hidden="true" />
                      </Button>
                    </div>
                  </div>
                );
              })
            )}
          </div>

          <div className="pt-3 border-t border-border flex justify-between items-center gap-2">
            <CreateTripDialog>
              <Button type="button" size="sm" className="min-h-10 px-3.5">
                <Plus className="w-4 h-4 mr-1.5" aria-hidden="true" /> Buat Baru
              </Button>
            </CreateTripDialog>
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="min-h-10 px-4"
              onClick={() => onOpenChange(false)}
            >
              Tutup
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      <DeleteTripDialog
        trip={tripToDelete}
        open={deleteOpen}
        onOpenChange={setDeleteOpen}
      />
    </>
  );
}
