# VexDB — Master Design Document

- **Status:** Draft (Phase 1 — Single-Node Storage Core)
- **Author:** Anikha Padala
- **Last Updated:** December 2026

---

## 1. Context & Goal

Modern AI-assisted applications require both low-latency structured key-value access and approximate nearest-neighbor (ANN) vector search, backed by durable, fault-tolerant storage. **VexDB** is a distributed hybrid key-value and vector storage engine written from scratch in Go.

Our goal is to build VexDB incrementally across three clear milestones:
1. **v0.1.0:** A single-node, crash-safe LSM-Tree key-value storage engine with an interactive CLI.
2. **v0.5.0:** A 3-node Raft-replicated distributed cluster over a custom binary TCP protocol with a Python SDK.
3. **v1.0.0:** A from-scratch HNSW vector index supporting hybrid metadata + similarity queries, paired with reproducible latency, throughput, and recall benchmarks.

---

## 2. Non-Goals (Intentionally Out of Scope for v0.1)

To keep scope focused and ship clean, well-tested increments, the following are **explicitly out of scope** for Phase 1 (`v0.1.0`):
- No SQL parser, relational joins, or multi-key ACID transactions.
- No network layer, Raft consensus, or multi-node replication yet (planned for `v0.5.0`).
- No vector indexing or HNSW graph persistence yet (planned for `v1.0.0`).
- No web dashboard or GUI; interaction is via `vexdb-cli` and Go package APIs.

---

## 3. High-Level Architecture (Phase 1 Write & Read Path)

```text
Write Path:
  Client PUT(k, v)
    ──▶ Append record + CRC32 to WAL (fsync)
    ──▶ Insert into active in-memory MemTable (SkipList)
    ──▶ If MemTable > threshold (e.g. 4 MB):
          Freeze MemTable ──▶ Flush sorted entries to immutable SSTable on disk
          ──▶ Generate per-SSTable Bloom Filter & sparse index
          ──▶ Truncate/rotate WAL

Read Path:
  Client GET(k)
    ──▶ Check active MemTable
    ──▶ Check immutable MemTable (if flushing)
    ──▶ Check SSTables newest-to-oldest:
          1. Query Bloom Filter (skip disk read if definitely absent)
          2. Binary search sparse index ──▶ read data block from disk
```

---

## 4. Trade-offs & Alternatives Considered

| Decision | Chosen Approach | Alternative | Rationale |
| :--- | :--- | :--- | :--- |
| **Storage Layout** | LSM-Tree (WAL + MemTable + SSTables) | B+Tree (in-place page updates) | Sequential append-only writes yield high write throughput and simpler crash recovery; read amplification is mitigated with Bloom filters and compaction. See [ADR 001](adr/001-lsm-vs-btree.md). |
| **Core Language** | Go (Golang) | Rust / C++ | Fast iteration speed, strong standard library, built-in goroutines, race detector (`-race`), benchmarking, and `pprof` profiling. |
| **Serialization (v0.1)** | Length-prefixed binary records + CRC32 | JSON / Gob | Compact on-disk footprint, deterministic byte layout, and instant corruption detection on partial writes. |

---

## 5. Failure Modes & Testing Plan

| Failure Mode | Mitigation | Verification Strategy |
| :--- | :--- | :--- |
| **Process crash (`SIGKILL`) mid-write** | WAL appends are checksummed with CRC32 before acknowledging writes. Truncated tail records are safely discarded on recovery. | Automated crash-recovery test that kills the process mid-write and verifies all acknowledged keys survive restart. |
| **Bit rot / corrupted WAL entry** | Every WAL frame stores a CRC32 checksum verified on replay. | Unit tests injecting flipped bytes and truncated tails into WAL files. |
| **Crash mid-compaction** | Compaction writes to a new temporary SSTable file and atomically swaps manifest/pointers only after `fsync`. | Failure-injection tests simulating crash before/after SSTable rename. |
| **Data races under concurrent access** | Fine-grained locking (`sync.RWMutex`) around MemTable and SSTable metadata. | Every PR runs `go test -race ./...` in GitHub Actions CI. |
