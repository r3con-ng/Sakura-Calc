import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, statSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

function assertOpusWebM(filePath) {
  const data = readFileSync(filePath);
  assert.deepEqual([...data.subarray(0, 4)], [0x1a, 0x45, 0xdf, 0xa3], "expected an EBML/WebM header");
  assert.ok(data.includes("webm"), "expected the WebM DocType");
  assert.ok(data.includes("OpusHead"), "expected an Opus audio track");
  return data.length;
}

test("bundled track is the compact Opus/WebM asset", () => {
  const assetPath = path.join(root, "public/audio/blue-bird-80.webm");
  const size = assertOpusWebM(assetPath);
  assert.equal(size, 2_198_987);
  assert.equal(statSync(assetPath).size, size);
});

test("browser-test fixture is a tiny original Opus/WebM tone", () => {
  const fixturePath = path.join(root, "tests/fixtures/tone-1.2s.webm");
  const size = assertOpusWebM(fixturePath);
  assert.ok(size > 1_000 && size < 10_000, `fixture should stay short: ${size} bytes`);
});
