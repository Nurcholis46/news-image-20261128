// Entry program for the 28 November 2026 news-image bounty.
//
// The front page itself is drawn beforehand (flat vector shapes,
// DejaVu type) and shipped in this repository as entry.png.
// This program does one thing: copy that file, byte for byte,
// to the output directory the grader reads. It needs no network
// and no packages beyond the Node 22 standard library, and both
// grader runs therefore write identical bytes.
//
// Local check outside the grader:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { chmodSync, copyFileSync, mkdirSync, readFileSync, statSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const PNG_HEAD = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
const MAX_BYTES = 1048576;

const here = dirname(fileURLToPath(import.meta.url));
const source = join(here, "entry.png");
const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";
const target = join(outDir, "entry.png");

// Refuse to ship a broken picture: the file must exist, start with
// the PNG signature, and fit the gate's byte cap.
const picture = readFileSync(source);
if (picture.length === 0) {
  throw new Error("entry.png is empty: " + source);
}
if (picture.length > MAX_BYTES) {
  throw new Error("entry.png is " + picture.length + " bytes, over the " + MAX_BYTES + " cap");
}
if (picture.length < PNG_HEAD.length || !picture.subarray(0, PNG_HEAD.length).equals(PNG_HEAD)) {
  throw new Error("entry.png does not start with the PNG signature: " + source);
}
// The gate also caps the picture at 1024 by 1024 pixels. A PNG
// stores its size in the IHDR chunk, right after the signature:
// width then height, four bytes each, big-endian.
if (picture.length < 24 || picture.toString("ascii", 12, 16) !== "IHDR") {
  throw new Error("entry.png has no readable IHDR chunk: " + source);
}
const width = picture.readUInt32BE(16);
const height = picture.readUInt32BE(20);
if (width < 1 || height < 1 || width > 1024 || height > 1024) {
  throw new Error("entry.png is " + width + "x" + height + " pixels, outside the 1024x1024 cap");
}

// Copy it across. Outputs are collected by a different user, so
// the file is left world-readable instead of trusting the umask.
mkdirSync(outDir, { recursive: true });
copyFileSync(source, target);
chmodSync(target, 0o644);

// A short copy would reach the judge damaged, so compare sizes.
const landed = statSync(target).size;
if (landed !== picture.length) {
  throw new Error("copy incomplete: " + target + " holds " + landed + " bytes, source holds " + picture.length);
}
console.log("entry.png copied (" + landed + " bytes) -> " + target);
