// Correctness vs a naive reference + large-input timing for the entry text.
import { execFileSync } from "node:child_process";
import { mkdirSync, readFileSync, writeFileSync, rmSync } from "node:fs";

const root = "/tmp/csv-dedupe-test";
rmSync(root, { recursive: true, force: true });
mkdirSync(root + "/out", { recursive: true });
execFileSync("node", [new URL("./main.ts", import.meta.url).pathname],
  { env: { ...process.env, MAKEFUN_OUTPUT_DIR: root + "/out" } });
const entry = readFileSync(root + "/out/entry.txt", "utf8");
console.log(`entry.txt: ${[...entry].length} chars, ${Buffer.byteLength(entry)} bytes`);
if ([...entry].length < 1 || [...entry].length > 1000) throw new Error("gate length");
writeFileSync(root + "/main.mjs", entry);

// Naive reference: O(n^2) indexOf scan, straight from the spec.
function naive(text) {
  const lines = text.split("\n").map((l) => l.replace(/\r$/, ""));
  if (lines.at(-1) === "") lines.pop();
  if (!lines.length) return "";
  const kept = [];
  for (const row of lines.slice(1)) if (!kept.includes(row)) kept.push(row);
  return [lines[0], ...kept].join("\n") + "\n";
}

const cases = [
  "a,b\n1,2\n3,4\n1,2\n",                 // basic duplicate
  "a,b\n1,2\n3,4\n1,2",                   // no trailing newline
  "a,b\na,b\na,b\n",                      // data row equal to header: kept once
  "a,b\n1,2\n\n",                         // single trailing empty line ignored
  "a,b\n\n1,2\n\n\n",                     // empty data row kept once
  "a,b\n",                                // header only
  "a,b",                                  // header only, no newline
  "",                                     // empty file
  "a,b\r\n1,2\r\n1,2\r\n3,4\r\n",         // CRLF normalized
  "a,b\r\n1,2\r",                         // final line CRLF without LF
  'a,b\n"x,y","q""z"\n"x,y","q""z"\n x ,y\n x ,y\n', // quoted fields, spaces: whole lines
  "id,name\n7,café\n7,café\n8,☃\n",       // unicode
];
cases.forEach((input, i) => {
  const dir = `${root}/case${i}`;
  mkdirSync(dir + "/input", { recursive: true });
  mkdirSync(dir + "/output", { recursive: true });
  // Entry reads absolute /input; run a copy with paths rewritten to the sandbox.
  writeFileSync(dir + "/main.mjs",
    entry.replaceAll("/input", dir + "/input").replaceAll("/output", dir + "/output"));
  writeFileSync(dir + "/input/t.in", input);
  execFileSync("node", [dir + "/main.mjs"]); // no argv: scans /input
  const got = readFileSync(dir + "/output/t.out", "utf8");
  const want = naive(input);
  if (got !== want) throw new Error(`case ${i}: got ${JSON.stringify(got)} want ${JSON.stringify(want)}`);
});
console.log(`correctness: ${cases.length}/${cases.length} cases match naive reference`);

// Large benchmark: 1,000,000 data rows, ~50% duplicates, deterministic.
let s = 123456789;
const rnd = () => { // mulberry32
  s = (s + 0x6d2b79f5) | 0;
  let t = Math.imul(s ^ (s >>> 15), 1 | s);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
const rows = ["id,name,city,score"];
for (let i = 0; i < 1_000_000; i++) {
  const k = Math.floor(rnd() * 500_000);
  rows.push(`${k},name${k},city${k % 997},${k % 100}`);
}
const big = rows.join("\n") + "\n";
const dir = root + "/big";
mkdirSync(dir + "/input", { recursive: true });
mkdirSync(dir + "/output", { recursive: true });
writeFileSync(dir + "/main.mjs",
  entry.replaceAll("/input", dir + "/input").replaceAll("/output", dir + "/output"));
writeFileSync(dir + "/input/big.in", big);
const times = [];
for (let r = 0; r < 5; r++) {
  const t0 = performance.now();
  execFileSync("node", [dir + "/main.mjs", "big"]);
  times.push(performance.now() - t0);
}
times.sort((a, b) => a - b);
const out = readFileSync(dir + "/output/big.out", "utf8");
const seen = new Set(rows.slice(1));
const wantLines = 1 + seen.size;
const gotLines = out.split("\n").length - 1;
if (gotLines !== wantLines || !out.endsWith("\n")) throw new Error("big output mismatch");
console.log(`benchmark: 1,000,000 data rows (${(Buffer.byteLength(big) / 1e6).toFixed(1)} MB), ` +
  `${seen.size} unique kept, median ${times[2].toFixed(0)} ms ` +
  `(runs ${times.map((t) => t.toFixed(0)).join("/")}, incl. Node startup)`);
