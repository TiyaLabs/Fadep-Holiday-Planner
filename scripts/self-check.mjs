import assert from "node:assert/strict";

const { isSafeMediaFilename, getMimeFromFilename } = await import(
  "../src/lib/storage.ts"
);
const {
  parseTimeToMinutes,
  addMinutesToTime,
  computeGridHours,
  layoutOverlappingActivities,
} = await import("../src/lib/itinerary-layout.ts");

// 1. Safe media filename checks (path traversal prevention)
assert.equal(isSafeMediaFilename("a1b2c3-d4.jpg"), true);
assert.equal(isSafeMediaFilename("clip_01.mp4"), true);
assert.equal(isSafeMediaFilename("../trips.json"), false);
assert.equal(isSafeMediaFilename("sub/file.png"), false);
assert.equal(isSafeMediaFilename("evil.sh.png"), false);

// 2. MIME type mapping checks
assert.equal(getMimeFromFilename("photo.jpg"), "image/jpeg");
assert.equal(getMimeFromFilename("clip.mp4"), "video/mp4");
assert.equal(getMimeFromFilename("ticket.pdf"), "application/pdf");
assert.equal(getMimeFromFilename("unknown.bin"), "application/octet-stream");

// 3. Itinerary time math & overlap column layout checks
assert.equal(parseTimeToMinutes("08:30"), 510);
assert.equal(addMinutesToTime("09:00", 90), "10:30");
assert.equal(addMinutesToTime("23:30", 60), "23:59");

const bounds = computeGridHours([
  {
    id: "day-1",
    date: "2026-12-10T00:00:00.000Z",
    activities: [
      { id: "a", title: "Subuh", time: "05:00", endTime: "06:00" },
      { id: "b", title: "Malam", time: "22:30", endTime: "23:45" },
    ],
  },
]);
assert.equal(bounds.startHour, 5);
assert.equal(bounds.endHour, 24);

const overlap = layoutOverlappingActivities([
  { id: "1", title: "Kopi", time: "09:00", endTime: "10:30" },
  { id: "2", title: "Pantai", time: "09:30", endTime: "11:00" },
  { id: "3", title: "Makan", time: "12:00", endTime: "13:00" },
]);
assert.equal(overlap.length, 3);
assert.equal(overlap[0].totalCols, 2);
assert.equal(overlap[1].totalCols, 2);
assert.notEqual(overlap[0].col, overlap[1].col);
assert.equal(overlap[2].totalCols, 1);
assert.equal(overlap[2].col, 0);

console.log("ALL SELF-CHECKS PASSED (storage + itinerary layout)");
