# VexDB

[![CI](https://github.com/HashiraTokito/vexdb/actions/workflows/ci.yml/badge.svg)](https://github.com/HashiraTokito/vexdb/actions/workflows/ci.yml)
[![Live Demo](https://img.shields.io/badge/Live_Demo-vexdb--six.vercel.app-00F5A0?style=flat&logo=vercel&logoColor=white)](https://vexdb-six.vercel.app/)
[![Go Version](https://img.shields.io/badge/Go-1.22+-00ADD8?logo=go&logoColor=white)](https://go.dev/)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)

**A distributed hybrid key-value & vector storage engine built from scratch in Go — combining an LSM-Tree storage core, Raft consensus, and an HNSW vector index.**

> **Live Interactive 3D Showcase & In-Browser Sandbox:** [https://vexdb-six.vercel.app/](https://vexdb-six.vercel.app/)  
> Test `PUT`/`GET`/`DELETE` with live CRC32 WAL frames & SSTable flushes, trigger a **"Kill Raft Leader"** failover simulation, and explore the HNSW vector graph right in your browser.

---

## Why VexDB?

Modern AI and backend applications often glue together a key-value store, a distributed coordinator, and a separate vector database. **VexDB** is a ground-up systems engineering project exploring how all three layers fit together cleanly inside a single, crash-safe, fault-tolerant database engine:

1. **Crash-Safe Persistent Storage Core:** Append-only Write-Ahead Log (WAL) with CRC32 checksums, in-memory MemTable, immutable on-disk SSTables, per-SSTable Bloom filters, and background compaction.
2. **Distributed 3-Node Consensus:** Custom length-prefixed binary TCP protocol + from-scratch Raft leader election, log replication, and snapshotting.
3. **AI-Ready Vector Search:** From-scratch Hierarchical Navigable Small World (HNSW) index supporting Cosine Similarity and Euclidean (L2) distance alongside metadata key-value filtering.
4. **Developer-First Interfaces:** Interactive CLI (`vexdb-cli`) and a lightweight Python Client SDK (`sdk/python`).

---

## System Architecture

```mermaid
flowchart TD
    CLI["CLI Tool (vexdb-cli)"] --> Proto["Custom Binary TCP Protocol"]
    SDK["Python Client SDK (sdk/python)"] --> Proto

    Proto --> Leader["Raft Leader Node"]
    Leader <-->|"Heartbeats & Log Replication"| F1["Raft Follower Node 1"]
    Leader <-->|"Heartbeats & Log Replication"| F2["Raft Follower Node 2"]

    Leader --> Engine["Hybrid Storage Engine"]
    Engine --> WAL["Write-Ahead Log (CRC32 Crash Recovery)"]
    Engine --> Mem["In-Memory MemTable + LRU/TTL Cache"]
    Mem -->|"Flush & Compaction"| SST["On-Disk SSTables (LSM-Tree + Bloom Filters)"]
    Engine --> Vec["From-Scratch HNSW Vector Index"]

    Bench["Benchmark & Chaos Testing Harness"] -.->|"Throughput, p99 Latency, Kill-9 Tests"| Leader
```

---

## Repository Structure

```text
vexdb/
├── cmd/
│   ├── vexdb-server/         # Main database server entrypoint
│   └── vexdb-cli/            # Interactive CLI client
├── internal/
│   ├── wal/                  # Write-Ahead Log (crash recovery & CRC32 checksums)
│   ├── storage/              # MemTable, SSTables, Bloom Filters, Compaction
│   ├── cache/                # Thread-safe LRU cache & TTL expiration
│   ├── protocol/             # Custom binary TCP framing & encoder/decoder
│   ├── raft/                 # Leader election, log replication, snapshots
│   └── vector/               # From-scratch HNSW vector index & Cosine/L2 distance
├── sdk/
│   └── python/               # Python client library
├── benchmarks/
│   ├── ycsb_runner/          # Throughput & p50/p95/p99 latency benchmark suite
│   ├── chaos/                # Randomized node-kill & network-partition tests
│   └── results/              # Reproducible CSVs + plotted PNG charts
├── docs/
│   ├── design-doc.md         # Master 1-page Design Doc
│   ├── website-blueprint.md  # Interactive 3D showcase design & architecture notes
│   └── adr/                  # Architecture Decision Records
├── web/                      # 3D interactive showcase & live VexDB sandbox (Vite + React + Three.js, deployed on Vercel)
├── deploy/
│   └── docker-compose.yml    # Local 3-node cluster setup
├── .github/workflows/ci.yml  # Automated test, race-detector & vet pipeline
└── Makefile                  # Build, test, benchmark & cluster targets
```

---

## Engineering Documentation

* **[Design Doc (`docs/design-doc.md`)](docs/design-doc.md)** — Goals, non-goals, architecture, trade-offs, and failure modes.
* **[ADR 001: LSM-Tree vs. B+Tree](docs/adr/001-lsm-vs-btree.md)** — Why VexDB uses an LSM-Tree storage engine.
* **[Website Blueprint (`docs/website-blueprint.md`)](docs/website-blueprint.md)** — Creative direction & architecture behind the [live interactive demo](https://vexdb-six.vercel.app/).

---

## Roadmap & Milestones

- [ ] **Phase 1 (`v0.1.0`) — Single-Node Persistent Storage Engine**
  - [x] Write-Ahead Log (WAL) with CRC32 checksums & crash-recovery tests
  - [x] In-memory MemTable (SkipList)
  - [ ] SSTable flush, Bloom filters, and background compaction
  - [ ] Interactive `vexdb-cli` (`PUT`, `GET`, `DELETE`, `SCAN`, `STATS`)
- [ ] **Phase 2 (`v0.5.0`) — Networking & Distributed Raft Cluster**
  - [ ] Custom binary TCP protocol & concurrent server
  - [ ] Raft leader election, log replication, and log snapshotting
  - [ ] 3-node Docker Compose cluster + chaos tests (leader kill & network partitions)
  - [ ] Python Client SDK with automatic leader redirection
- [ ] **Phase 3 (`v1.0.0`) — Vector Search, Caching & Benchmarks**
  - [ ] From-scratch HNSW vector index (Cosine & L2 distance)
  - [ ] Hybrid metadata + vector similarity queries
  - [ ] Thread-safe LRU cache with TTL expiration
  - [ ] Reproducible benchmarks (throughput, p50/p95/p99 latency, Recall@10)

---

## Quickstart (Local Development)

> **Prerequisites:** Go 1.22+ (for building & running tests).

```bash
# Run all unit tests with Go's race detector
make test

# Build server and CLI binaries into ./bin
make build

# Run the server
./bin/vexdb-server
```

---

## License

This project is licensed under the [MIT License](LICENSE).
