import type { Activity, DayItinerary } from "./types";

export const DEFAULT_START_HOUR = 6;
export const DEFAULT_END_HOUR = 23;
export const MIN_DURATION_MINUTES = 30;
export const DEFAULT_DURATION_MINUTES = 60;

export function parseTimeToMinutes(time: string): number {
  const match = /^(\d{1,2}):(\d{2})$/.exec(time.trim());
  if (!match) return 9 * 60;
  const hours = Math.min(23, Math.max(0, Number(match[1])));
  const minutes = Math.min(59, Math.max(0, Number(match[2])));
  return hours * 60 + minutes;
}

export function formatMinutesToTime(totalMinutes: number): string {
  const clamped = Math.min(23 * 60 + 59, Math.max(0, Math.round(totalMinutes)));
  const h = Math.floor(clamped / 60);
  const m = clamped % 60;
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
}

export function addMinutesToTime(time: string, deltaMinutes: number): string {
  return formatMinutesToTime(parseTimeToMinutes(time) + deltaMinutes);
}

export function getActivityRange(activity: Activity): {
  startMin: number;
  endMin: number;
} {
  const startMin = parseTimeToMinutes(activity.time);
  const rawEnd = activity.endTime
    ? parseTimeToMinutes(activity.endTime)
    : startMin + DEFAULT_DURATION_MINUTES;
  const endMin = Math.min(
    24 * 60,
    Math.max(startMin + MIN_DURATION_MINUTES, rawEnd)
  );
  return { startMin, endMin };
}

export function computeGridHours(days: DayItinerary[]): {
  startHour: number;
  endHour: number;
} {
  let startHour = DEFAULT_START_HOUR;
  let endHour = DEFAULT_END_HOUR;

  for (const day of days) {
    for (const activity of day.activities) {
      const { startMin, endMin } = getActivityRange(activity);
      startHour = Math.min(startHour, Math.floor(startMin / 60));
      endHour = Math.max(endHour, Math.min(24, Math.ceil(endMin / 60)));
    }
  }

  return { startHour, endHour };
}

export interface PositionedActivity {
  activity: Activity;
  startMin: number;
  endMin: number;
  col: number;
  totalCols: number;
}

/**
 * Splits overlapping events in a single day into side-by-side columns
 * so concurrent time blocks stay readable without hiding each other.
 */
export function layoutOverlappingActivities(
  activities: Activity[]
): PositionedActivity[] {
  if (activities.length === 0) return [];

  const sorted = activities
    .map((activity) => ({
      activity,
      ...getActivityRange(activity),
    }))
    .sort((a, b) => a.startMin - b.startMin || b.endMin - a.endMin);

  const clusters: Array<typeof sorted> = [];
  let currentCluster: typeof sorted = [];
  let clusterEnd = -1;

  for (const item of sorted) {
    if (currentCluster.length === 0 || item.startMin < clusterEnd) {
      currentCluster.push(item);
      clusterEnd = Math.max(clusterEnd, item.endMin);
    } else {
      clusters.push(currentCluster);
      currentCluster = [item];
      clusterEnd = item.endMin;
    }
  }
  if (currentCluster.length > 0) {
    clusters.push(currentCluster);
  }

  const result: PositionedActivity[] = [];

  for (const cluster of clusters) {
    const colEnds: number[] = [];
    const placed: Array<(typeof cluster)[number] & { col: number }> = [];

    for (const item of cluster) {
      let colIndex = colEnds.findIndex((end) => end <= item.startMin);
      if (colIndex === -1) {
        colIndex = colEnds.length;
        colEnds.push(item.endMin);
      } else {
        colEnds[colIndex] = item.endMin;
      }
      placed.push({ ...item, col: colIndex });
    }

    const totalCols = Math.max(1, colEnds.length);
    for (const item of placed) {
      result.push({
        activity: item.activity,
        startMin: item.startMin,
        endMin: item.endMin,
        col: item.col,
        totalCols,
      });
    }
  }

  return result;
}
