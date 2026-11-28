"use client";

import { useState, useMemo } from "react";
import {
  addMonths,
  subMonths,
  startOfMonth,
  endOfMonth,
  startOfWeek,
  endOfWeek,
  eachDayOfInterval,
  isSameMonth,
  isSameDay,
  isWithinInterval,
  startOfDay,
  format,
} from "date-fns";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";

interface TripCalendarProps {
  startDate: string;
  endDate: string;
}

const WEEKDAYS = ["Sen", "Sel", "Rab", "Kam", "Jum", "Sab", "Min"];

export function TripCalendar({ startDate, endDate }: TripCalendarProps) {
  const tripStart = useMemo(() => startOfDay(new Date(startDate)), [startDate]);
  const tripEnd = useMemo(() => startOfDay(new Date(endDate)), [endDate]);
  const [visibleMonth, setVisibleMonth] = useState<Date>(() =>
    startOfMonth(tripStart)
  );

  const days = useMemo(() => {
    const start = startOfWeek(startOfMonth(visibleMonth), { weekStartsOn: 1 });
    const end = endOfWeek(endOfMonth(visibleMonth), { weekStartsOn: 1 });
    return eachDayOfInterval({ start, end });
  }, [visibleMonth]);

  return (
    <section
      aria-label="Kalender tanggal liburan"
      className="bg-card border border-border rounded-2xl p-5"
    >
      <div className="flex items-center justify-between gap-2 mb-4">
        <h2 className="font-heading text-base font-semibold text-foreground">
          Tanggal Liburan
        </h2>
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => setVisibleMonth((m) => subMonths(m, 1))}
            aria-label="Bulan sebelumnya"
            className="h-9 w-9 inline-flex items-center justify-center rounded-lg border border-border text-foreground hover:bg-surface-panel"
          >
            <ChevronLeft className="h-4 w-4" aria-hidden="true" />
          </button>
          <span className="text-xs font-semibold text-foreground min-w-[110px] text-center tabular-nums">
            {format(visibleMonth, "MMMM yyyy")}
          </span>
          <button
            type="button"
            onClick={() => setVisibleMonth((m) => addMonths(m, 1))}
            aria-label="Bulan berikutnya"
            className="h-9 w-9 inline-flex items-center justify-center rounded-lg border border-border text-foreground hover:bg-surface-panel"
          >
            <ChevronRight className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      </div>

      <div className="grid grid-cols-7 gap-y-1 text-center mb-1.5">
        {WEEKDAYS.map((day) => (
          <span
            key={day}
            className="text-xs font-medium text-muted-foreground py-1"
          >
            {day}
          </span>
        ))}
      </div>

      <div className="grid grid-cols-7 gap-y-1 text-center tabular-nums">
        {days.map((day) => {
          const inMonth = isSameMonth(day, visibleMonth);
          const isStart = isSameDay(day, tripStart);
          const isEnd = isSameDay(day, tripEnd);
          const inRange =
            tripStart <= tripEnd &&
            isWithinInterval(day, { start: tripStart, end: tripEnd });

          return (
            <div
              key={day.toISOString()}
              className={cn(
                "flex items-center justify-center h-9 text-xs font-medium",
                inRange && !isStart && !isEnd && "bg-primary-soft text-primary-ink",
                isStart && !isEnd && "bg-primary-soft rounded-l-full",
                isEnd && !isStart && "bg-couple-pink-soft rounded-r-full"
              )}
            >
              <span
                className={cn(
                  "h-8 w-8 inline-flex items-center justify-center rounded-full",
                  !inMonth && "text-muted-foreground/45",
                  inMonth && !inRange && "text-foreground",
                  isStart && "bg-primary text-primary-foreground font-semibold",
                  isEnd &&
                    !isStart &&
                    "bg-couple-pink text-couple-pink-foreground font-semibold"
                )}
              >
                {format(day, "d")}
              </span>
            </div>
          );
        })}
      </div>

      <div className="mt-4 pt-3 border-t border-border flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-full bg-primary inline-block" aria-hidden="true" />
          Berangkat: <strong className="text-foreground">{format(tripStart, "dd MMM")}</strong>
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-full bg-couple-pink inline-block" aria-hidden="true" />
          Pulang: <strong className="text-foreground">{format(tripEnd, "dd MMM")}</strong>
        </span>
      </div>
    </section>
  );
}
