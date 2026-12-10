# ADR 001: Use an LSM-Tree Instead of a B+Tree for the Storage Engine

- **Status:** Accepted
- **Date:** 2026-12-10

---

## Context

VexDB needs a persistent, crash-safe on-disk storage engine that supports high write throughput (`PUT`, `DELETE`), point lookups (`GET`), and ordered range scans (`SCAN`). The two classic storage engine architectures are **B+Trees** (in-place page updates, used by PostgreSQL and SQLite) and **Log-Structured Merge-Trees (LSM-Trees)** (append-only writes + immutable sorted files, used by RocksDB, LevelDB, and Pebble).

## Decision

We will implement an **LSM-Tree** storage engine backed by:
1. An append-only **Write-Ahead Log (WAL)** for durability.
2. An in-memory sorted **MemTable** (SkipList).
3. Immutable on-disk **SSTables** with per-table **Bloom Filters** and background **Compaction**.

## Rationale

1. **Sequential Write Performance:** Converting random writes into sequential WAL appends and sequential SSTable flushes avoids random disk I/O and maximizes write throughput.
2. **Simpler Crash Recovery:** Because SSTables are immutable once written, a crash during flush or compaction never corrupts existing committed files; recovery only needs to replay the WAL.
3. **Clean Modularity for Learning & Testing:** Each subsystem (`wal`, `memtable`, `sstable`, `bloom`, `compaction`) can be designed, unit-tested, and benchmarked independently.

## Consequences & Trade-offs

- **Read Amplification (Con):** A lookup for a missing or older key may need to inspect multiple SSTable levels.
  - *Mitigation:* Per-SSTable Bloom filters to reject missing keys in memory, plus an LRU block cache in Phase 3.
- **Space & Write Amplification (Con):** Overwritten and deleted keys (tombstones) consume disk space until merged.
  - *Mitigation:* Background compaction merges overlapping SSTables and reclaims tombstones.
