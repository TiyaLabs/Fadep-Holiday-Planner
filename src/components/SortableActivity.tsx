"use client";

import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { GripVertical, Clock, MapPin, Trash2 } from "lucide-react";
import type { Activity } from "@/lib/store";
import { cn } from "@/lib/utils";

interface SortableActivityProps {
  activity: Activity;
  onDelete?: (id: string) => void;
}

export function SortableActivity({ activity, onDelete }: SortableActivityProps) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: activity.id });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
  };

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={cn(
        "relative flex items-start gap-3 rounded-xl border border-border bg-card p-4 text-card-foreground transition-colors",
        isDragging && "opacity-60 ring-2 ring-primary border-primary",
        !isDragging && "hover:border-primary/40"
      )}
    >
      <button
        type="button"
        {...attributes}
        {...listeners}
        aria-label={`Geser urutan aktivitas ${activity.title}`}
        className="flex h-10 w-9 shrink-0 cursor-grab items-center justify-center rounded-lg hover:bg-surface-panel active:cursor-grabbing text-muted-foreground"
      >
        <GripVertical className="h-4 w-4" aria-hidden="true" />
      </button>

      <div className="flex-1 min-w-0 space-y-1">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="font-heading font-semibold text-base text-foreground">
            {activity.title}
          </p>
          <span className="inline-flex items-center text-xs font-semibold text-primary-ink bg-primary-soft px-2.5 py-1 rounded-lg tabular-nums">
            <Clock className="mr-1 h-3.5 w-3.5" aria-hidden="true" />
            {activity.time}
          </span>
        </div>

        {activity.description && (
          <p className="text-sm text-muted-foreground leading-relaxed">
            {activity.description}
          </p>
        )}

        {activity.location && (
          <div className="flex items-center pt-1 text-xs font-medium text-couple-pink-ink">
            <MapPin className="mr-1 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span className="truncate">{activity.location}</span>
          </div>
        )}
      </div>

      {onDelete && (
        <button
          type="button"
          onClick={() => onDelete(activity.id)}
          aria-label={`Hapus aktivitas ${activity.title}`}
          className="h-10 w-10 inline-flex items-center justify-center rounded-lg text-muted-foreground hover:text-destructive hover:bg-couple-pink-soft shrink-0"
        >
          <Trash2 className="h-4 w-4" aria-hidden="true" />
        </button>
      )}
    </div>
  );
}
