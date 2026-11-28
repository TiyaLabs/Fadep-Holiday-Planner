import assert from "node:assert/strict";

const { isSafeMediaFilename, getMimeFromFilename } = await import(
  "../src/lib/storage.ts"
);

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

console.log("ALL SELF-CHECKS PASSED (media filename guard + MIME lookup)");
