"use client";

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Trip, useTripStore } from "@/lib/store";
import { Trash2, AlertTriangle } from "lucide-react";
import { toast } from "sonner";

interface DeleteTripDialogProps {
  trip: Trip | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess?: () => void;
}

export function DeleteTripDialog({
  trip,
  open,
  onOpenChange,
  onSuccess,
}: DeleteTripDialogProps) {
  const deleteTrip = useTripStore((state) => state.deleteTrip);

  if (!trip) return null;

  const handleDelete = () => {
    deleteTrip(trip.id);
    toast.success(`Liburan ke ${trip.destination} telah dihapus.`);
    onOpenChange(false);
    onSuccess?.();
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader className="gap-2">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-couple-pink-soft text-couple-pink-ink mb-1">
            <AlertTriangle className="h-5 w-5" aria-hidden="true" />
          </div>
          <DialogTitle className="font-heading">Hapus Rencana Liburan</DialogTitle>
          <DialogDescription>
            Yakin ingin menghapus liburan ke{" "}
            <strong className="text-foreground">{trip.destination}</strong>? Semua
            jadwal, destinasi, anggaran, pemesanan, serta foto dan video di liburan
            ini akan ikut dihapus.
          </DialogDescription>
        </DialogHeader>
        <DialogFooter className="mt-2 gap-2">
          <Button
            type="button"
            variant="outline"
            className="min-h-10"
            onClick={() => onOpenChange(false)}
          >
            Batal
          </Button>
          <Button
            type="button"
            variant="destructive"
            className="min-h-10 bg-destructive text-white hover:bg-destructive/90"
            onClick={handleDelete}
          >
            <Trash2 className="w-4 h-4 mr-1.5" aria-hidden="true" />
            Hapus Permanen
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
