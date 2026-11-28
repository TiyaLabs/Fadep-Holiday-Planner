"use client";

import { useState, type ReactElement } from "react";
import { format } from "date-fns";
import { Calendar as CalendarIcon, Plus } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useTripStore } from "@/lib/store";
import { toast } from "sonner";
import type { DateRange } from "react-day-picker";

export function CreateTripDialog({ children }: { children?: React.ReactNode }) {
  const [open, setOpen] = useState(false);
  const [destination, setDestination] = useState("");
  const [date, setDate] = useState<DateRange | undefined>();
  const [people, setPeople] = useState("2");
  const [transport, setTransport] = useState("Pesawat");
  const [budget, setBudget] = useState("");
  const addTrip = useTripStore((state) => state.addTrip);

  const handleSave = () => {
    const cleanDest = destination.trim();
    const numericBudget = parseFloat(budget);
    const numericPeople = Math.max(1, parseInt(people, 10) || 2);

    if (!cleanDest || !date?.from || !date?.to || !Number.isFinite(numericBudget) || numericBudget <= 0) {
      toast.error("Isi tujuan, rentang tanggal, dan anggaran lebih dari 0.");
      return;
    }

    const newTrip = {
      id: crypto.randomUUID(),
      destination: cleanDest,
      startDate: date.from.toISOString(),
      endDate: date.to.toISOString(),
      peopleCount: numericPeople,
      transport,
      totalBudget: numericBudget,
      expenses: [],
      itinerary: [],
      customDestinations: [],
      media: [],
      bookings: [],
      savings: [],
      budgetEstimates: [],
    };

    addTrip(newTrip);
    toast.success(`Rencana liburan ke ${cleanDest} disimpan.`);
    setDestination("");
    setDate(undefined);
    setPeople("2");
    setTransport("Pesawat");
    setBudget("");
    setOpen(false);
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger
        render={
          (children as ReactElement) || (
            <Button type="button" className="min-h-11 px-4 rounded-xl">
              <Plus className="mr-2 h-4 w-4" aria-hidden="true" />
              Buat Liburan Baru
            </Button>
          )
        }
      />
      <DialogContent className="sm:max-w-[440px]">
        <DialogHeader>
          <DialogTitle className="font-heading text-lg">
            Buat Rencana Liburan Berdua
          </DialogTitle>
          <DialogDescription>
            Masukkan tujuan, tanggal berangkat, dan target anggaran liburan kalian.
          </DialogDescription>
        </DialogHeader>
        <div className="grid gap-4 py-2">
          <div className="grid gap-1.5">
            <Label htmlFor="trip-destination">Tujuan Liburan</Label>
            <Input
              id="trip-destination"
              placeholder="Contoh: Bali, Bandung, Kyoto"
              value={destination}
              onChange={(e) => setDestination(e.target.value)}
              className="h-10 border-input"
            />
          </div>
          <div className="grid gap-1.5">
            <Label htmlFor="trip-date">Rentang Tanggal</Label>
            <Popover>
              <PopoverTrigger
                render={
                  <Button
                    id="trip-date"
                    type="button"
                    variant="outline"
                    className={cn(
                      "w-full h-10 justify-start text-left font-normal border-input",
                      !date && "text-muted-foreground"
                    )}
                  >
                    <CalendarIcon className="mr-2 h-4 w-4 shrink-0" aria-hidden="true" />
                    {date?.from ? (
                      date.to ? (
                        <>
                          {format(date.from, "dd MMM yyyy")} -{" "}
                          {format(date.to, "dd MMM yyyy")}
                        </>
                      ) : (
                        format(date.from, "dd MMM yyyy")
                      )
                    ) : (
                      <span>Pilih tanggal berangkat dan pulang</span>
                    )}
                  </Button>
                }
              />
              <PopoverContent className="w-auto p-0" align="start">
                <Calendar
                  mode="range"
                  defaultMonth={date?.from}
                  selected={date}
                  onSelect={setDate}
                  numberOfMonths={1}
                />
              </PopoverContent>
            </Popover>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="grid gap-1.5">
              <Label htmlFor="trip-people">Jumlah Orang</Label>
              <Input
                id="trip-people"
                type="number"
                min="1"
                value={people}
                onChange={(e) => setPeople(e.target.value)}
                className="h-10 border-input"
              />
            </div>
            <div className="grid gap-1.5">
              <Label htmlFor="trip-transport">Transportasi</Label>
              <Select
                value={transport}
                onValueChange={(val) => val && setTransport(val)}
              >
                <SelectTrigger id="trip-transport" className="h-10 border-input">
                  <SelectValue placeholder="Pilih" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="Pesawat">Pesawat</SelectItem>
                  <SelectItem value="Kereta">Kereta</SelectItem>
                  <SelectItem value="Kapal">Kapal</SelectItem>
                  <SelectItem value="Mobil">Mobil</SelectItem>
                  <SelectItem value="Bus">Bus</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          <div className="grid gap-1.5">
            <Label htmlFor="trip-budget">Target Anggaran (IDR)</Label>
            <Input
              id="trip-budget"
              type="number"
              min="1"
              placeholder="Contoh: 5000000"
              value={budget}
              onChange={(e) => setBudget(e.target.value)}
              className="h-10 border-input"
            />
          </div>
        </div>
        <DialogFooter>
          <Button
            type="button"
            variant="outline"
            className="min-h-10"
            onClick={() => setOpen(false)}
          >
            Batal
          </Button>
          <Button type="button" onClick={handleSave} className="min-h-10">
            Simpan Rencana
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
