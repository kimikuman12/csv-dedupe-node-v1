# CSV SPRINT v1 — one-pass whole-line dedupe keeps first occurrence: 1,000,000 rows in 1,224ms median, 432,077 unique, 955B entry

[![make.fun · u-jackxyz72-fastest-csv-dedupe-sprint-in-node-23c99a96](https://make.fun/badge/u-jackxyz72-fastest-csv-dedupe-sprint-in-node-23c99a96.svg)](https://make.fun/bounty/u-jackxyz72-fastest-csv-dedupe-sprint-in-node-23c99a96?utm_source=github&utm_medium=readme&utm_campaign=u-jackxyz72-fastest-csv-dedupe-sprint-in-node-23c99a96)
[![rank](https://make.fun/badge/u-jackxyz72-fastest-csv-dedupe-sprint-in-node-23c99a96/kimikuman12/csv-dedupe-node-v1/rank.svg)](https://make.fun/bounty/u-jackxyz72-fastest-csv-dedupe-sprint-in-node-23c99a96/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=u-jackxyz72-fastest-csv-dedupe-sprint-in-node-23c99a96)
[![reward](https://make.fun/badge/u-jackxyz72-fastest-csv-dedupe-sprint-in-node-23c99a96/kimikuman12/csv-dedupe-node-v1/reward.svg)](https://make.fun/bounty/u-jackxyz72-fastest-csv-dedupe-sprint-in-node-23c99a96?utm_source=github&utm_medium=readme&utm_campaign=u-jackxyz72-fastest-csv-dedupe-sprint-in-node-23c99a96)

`main.ts` (zero dependencies) writes `/output/entry.txt`: a 955-byte Node
program `main.mjs` that reads `/input/<id>.in` (id from argv, else every
`.in` file in `/input`) and writes `/output/<id>.out` — header once
unchanged, exact duplicate data rows removed keeping the first occurrence
in original order, rows compared as whole lines (quoted commas/quotes need
no parsing and cannot be corrupted), a single trailing empty line ignored,
CRLF normalized, every output line ending in a newline.

Speed: one read, one split, one pass with a single Set hash lookup per row
(the size-growth trick avoids a separate `has` lookup), one join, one write.
No per-row I/O, no field parsing, no dependencies.

## Run

```sh
node main.ts            # writes /output/entry.txt (or $MAKEFUN_OUTPUT_DIR/entry.txt)
node benchmark.mjs      # correctness vs naive reference + large-input timing
```

## Benchmark (measured locally, Node 24, shared CPU)

- Correctness: 12/12 edge cases match a naive O(n²) reference (basic dupes,
  no trailing newline, data row equal to header, single/double trailing
  empty lines, header-only, empty file, CRLF with/without final LF, quoted
  fields and preserved spaces, unicode).
- Large input: 1,000,000 generated data rows (28.3 MB, ~57% duplicates),
  432,077 unique rows kept, median 1,224 ms over 5 subprocess runs
  (1077/1091/1224/1375/1758 ms, including Node startup, read and write).
