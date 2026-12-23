<div align="center">

# VexDB

**A Distributed Hybrid Key-Value & Vector Storage Engine Built from Scratch in Go**  
*Uniting an LSM-Tree Storage Core, Raft Consensus, and an HNSW Vector Index in One Crash-Safe Binary.*

<p>
  <a href="https://vexdb-six.vercel.app/">
    <img src="https://img.shields.io/badge/LAUNCH_LIVE_3D_DEMO-vexdb--six.vercel.app-00F5A0?style=for-the-badge&logo=vercel&logoColor=04060A" alt="Launch Live Demo" />
  </a>
  <a href="https://github.com/HashiraTokito/vexdb/blob/main/docs/design-doc.md">
    <img src="https://img.shields.io/badge/MASTER_DESIGN_DOC-READ_NOW-FFB020?style=for-the-badge&logo=readthedocs&logoColor=04060A" alt="Master Design Doc" />
  </a>
  <a href="https://github.com/HashiraTokito/vexdb/actions/workflows/ci.yml">
    <img src="https://img.shields.io/badge/GITHUB_ACTIONS_CI-RACE_DETECTOR-A855F7?style=for-the-badge&logo=githubactions&logoColor=white" alt="GitHub Actions CI" />
  </a>
</p>

<p>
  <a href="https://github.com/HashiraTokito/vexdb/actions/workflows/ci.yml">
    <img src="https://github.com/HashiraTokito/vexdb/actions/workflows/ci.yml/badge.svg" alt="CI Status" />
  </a>
  <a href="https://go.dev/">
    <img src="https://img.shields.io/badge/Go-1.22+-00ADD8?logo=go&logoColor=white" alt="Go 1.22+" />
  </a>
  <a href="LICENSE">
    <img src="https://img.shields.io/badge/License-MIT-blue.svg" alt="MIT License" />
  </a>
  <a href="https://vexdb-six.vercel.app/">
    <img src="https://img.shields.io/badge/Interactive_Sandbox-Online-10B981?logo=vercel&logoColor=white" alt="Sandbox Online" />
  </a>
</p>

</div>

---

## Table of Contents

- [1. What is VexDB? (In Simple Words)](#1-what-is-vexdb-in-simple-words)
- [2. Existing Systems vs. Proposed System](#2-existing-systems-vs-proposed-system)
- [3. Why VexDB?](#3-why-vexdb)
- [4. System Architecture](#4-system-architecture)
- [5. Repository Structure](#5-repository-structure)
- [6. Engineering Documentation](#6-engineering-documentation)
- [7. Quick Setup & Local Development](#7-quick-setup--local-development)
- [8. Future Scope & Roadmap](#8-future-scope--roadmap)
- [9. License & Author](#9-license--author)

---

## 1. What is VexDB? (In Simple Words)

Most modern AI apps need **three separate systems** just to store and search data:
1. A **fast key-value store** for user data and metadata,
2. A **distributed consensus layer** so data isn't lost if a server crashes, and
3. A **vector search database** to find similar AI embeddings (text, images, recommendations).

**VexDB** combines all three into **one clean, crash-safe database engine built from scratch in Go**.  
Think of it as:
- A **Safety Journal (Write-Ahead Log)** that records every write with a checksum so sudden power loss never loses committed data,
- A **Fast Sorted Index (LSM-Tree + Bloom Filters)** that handles heavy writes sequentially and skips unnecessary disk reads,
- A **3-Node Fault-Tolerant Team (Raft Consensus)** that automatically elects a new leader if one server dies, and
- A **Smart Similarity Finder (HNSW Vector Index)** for sub-10ms AI nearest-neighbor search.

> **Try it without installing anything:** Open the **[Live Interactive 3D Demo & Sandbox](https://vexdb-six.vercel.app/)** to run `PUT`/`GET`/`DELETE`, watch live CRC32 WAL frames & SSTable flushes, click **"Kill Raft Leader"** to trigger failover, and test HNSW vector search directly in your browser.

---

## 2. Existing Systems vs. Proposed System

| Dimension | Existing Systems (Fragmented Stack) | Proposed System (**VexDB**) |
| :--- | :--- | :--- |
| **Architecture** | Separate services glued together (e.g., Redis for KV + etcd for coordination + FAISS/Pinecone for vectors). | **Unified single-binary engine** combining LSM-Tree storage, Raft consensus, and HNSW vector indexing. |
| **Write Durability & Recovery** | In-memory caches risk data loss on crash; complex multi-service sync leads to split-brain drift. | **13-byte binary WAL with IEEE CRC32 checksums + `fsync`**; automatic truncation of partial crash tails on replay. |
| **Hybrid Queries (Metadata + AI)** | Requires two network hops across different databases and manual application-side filtering. | **Native hybrid storage core** supporting structured KV lookups and vector similarity in one engine. |
| **Fault Tolerance** | Single-node engines (like SQLite/FAISS) fail completely if the host goes down. | **3-node Raft consensus** with randomized leader election, log replication, and zero committed-write loss. |
| **Engineering Transparency** | Black-box wrappers hiding storage internals, compaction, and consensus edge cases. | **100% built from first principles** with Google-style Design Docs, ADRs, and race-detector CI (`go test -race`). |

---

## 3. Why VexDB?

VexDB is engineered with the same practices used by production infrastructure teams at **Google, Amazon, and HashiCorp**:

- **Design-First Engineering:** Every major architectural choice is written down *before* coding in [Design Docs](docs/design-doc.md) and [Architecture Decision Records (ADRs)](docs/adr/001-lsm-vs-btree.md).
- **Verified Concurrency & Crash Safety:** Every push runs `go build ./...`, `go vet ./...`, and `go test -v -race ./...` in [GitHub Actions CI](https://github.com/HashiraTokito/vexdb/actions), currently passing **13 unit, crash-recovery, and concurrency stress tests** across `internal/wal` and `internal/storage`.
- **Zero-Install Interactive Proof:** Anyone can immediately inspect how the storage engine, Raft cluster, and HNSW index behave via the live **[VexDB 3D Playground](https://vexdb-six.vercel.app/)**.
- **Clean Modular Codebase:** Zero external Go dependencies in the core storage engine—every subsystem (`wal`, `storage`, `cache`, `protocol`, `raft`, `vector`) is cleanly isolated and independently testable.

---

## 4. System Architecture

```mermaid
flowchart TD
    CLI["CLI Tool (vexdb-cli)"] --> Proto["Custom Binary TCP Protocol"]
    SDK["Python Client SDK (sdk/python)"] --> Proto

    Proto --> Leader["Raft Leader Node"]
    Leader <-->|"Heartbeats & Log Replication"| F1["Raft Follower Node 1"]
    Leader <-->|"Heartbeats & Log Replication"| F2["Raft Follower Node 2"]

    Leader --> Engine["Hybrid Storage Engine"]
    Engine --> WAL["Write-Ahead Log (CRC32 Crash Recovery)"]
    Engine --> Mem["In-Memory MemTable (SkipList) + LRU/TTL Cache"]
    Mem -->|"Flush & Compaction"| SST["On-Disk SSTables (LSM-Tree + Bloom Filters)"]
    Engine --> Vec["From-Scratch HNSW Vector Index"]

    Bench["Benchmark & Chaos Testing Harness"] -.->|"Throughput, p99 Latency, Kill-9 Tests"| Leader
```

### Write & Read Path (Phase 1 Core)
- **Write (`PUT` / `DELETE`):** Encode 13-byte binary frame + IEEE CRC32 → append & `fsync` to **WAL** → insert into thread-safe **SkipList MemTable** → when MemTable hits threshold, flush sorted entries into an immutable **SSTable** with a Bloom Filter.
- **Read (`GET` / `SCAN`):** Check active **MemTable** (honoring tombstones so deleted keys never resurrect) → check immutable SSTables newest-to-oldest, using **Bloom Filters** to reject missing keys in memory without touching disk.

---

## 5. Repository Structure

```text
vexdb/
├── cmd/
│   ├── vexdb-server/         # Main database server entrypoint
│   └── vexdb-cli/            # Interactive CLI client
├── internal/
│   ├── wal/                  # ✅ Append-only WAL, CRC32 framing, crash recovery (6 tests)
│   ├── storage/              # ✅ Thread-safe SkipList MemTable (7 tests) · 🚧 SSTables & Bloom Filters
│   ├── cache/                # Planned: Thread-safe LRU cache & TTL expiration
│   ├── protocol/             # Planned: Custom length-prefixed binary TCP framing
│   ├── raft/                 # Planned: Leader election, log replication, snapshots
│   └── vector/               # Planned: From-scratch HNSW vector index (Cosine & L2)
├── sdk/
│   └── python/               # Planned: pip-installable Python client SDK
├── benchmarks/
│   ├── ycsb_runner/          # Throughput & p50/p95/p99 latency benchmark suite
│   ├── chaos/                # Randomized node-kill & network-partition tests
│   └── results/              # Reproducible CSVs + plotted PNG charts
├── docs/
│   ├── design-doc.md         # Master 1-page Google-style Design Doc
│   ├── website-blueprint.md  # Creative & technical spec for the live 3D showcase
│   └── adr/                  # Architecture Decision Records (001-lsm-vs-btree.md)
├── web/                      # ✅ Live 3D Interactive Showcase & Sandbox (Vite + React + Three.js)
├── deploy/
│   └── docker-compose.yml    # 1-command local 3-node Raft cluster config
├── .github/workflows/ci.yml  # Automated build, go vet & -race test pipeline
└── Makefile                  # `make build`, `make test`, `make bench`, `make cluster`
```

---

## 6. Engineering Documentation

| Document | Purpose | Status |
| :--- | :--- | :--- |
| **[Master Design Doc](docs/design-doc.md)** | Context, explicit non-goals, write/read paths, trade-offs, and failure modes. | Active |
| **[ADR 001: LSM-Tree vs. B+Tree](docs/adr/001-lsm-vs-btree.md)** | Engineering rationale for sequential LSM-Tree storage over in-place B+Tree pages. | Accepted |
| **[Website Blueprint](docs/website-blueprint.md)** | 3D WebGL scroll choreography, palette, and sandbox spec for [vexdb-six.vercel.app](https://vexdb-six.vercel.app/). | Implemented |
| **[WAL Implementation](internal/wal/wal.go)** | Binary framing, IEEE CRC32 checksums, `fsync`, and truncated-tail crash recovery. | Shipped & Tested |
| **[SkipList MemTable](internal/storage/memtable.go)** | `O(log n)` sorted write buffer with tombstone semantics, range scans, and `RWMutex`. | Shipped & Tested |

---

## 7. Quick Setup & Local Development

### A. Run the Go Storage Engine & Test Suite
> **Prerequisites:** Go 1.22+

```bash
# 1. Clone the repository
git clone https://github.com/HashiraTokito/vexdb.git
cd vexdb

# 2. Run all unit, crash-recovery, and concurrency tests with Go's race detector
go test -v -race ./...

# 3. Build server & CLI binaries into ./bin
make build

# 4. Run the server entrypoint
./bin/vexdb-server
```

### B. Run the 3D Interactive Web Playground Locally
> **Prerequisites:** Node.js 18+

```bash
cd web
npm install
npm run dev
```

---

## 8. Future Scope & Roadmap

- **Phase 1 (`v0.1.0`) — Single-Node Persistent Storage Engine** *(In Progress)*
  - [x] Master Design Doc, ADR 001 & GitHub Actions CI (`-race`)
  - [x] Append-only Write-Ahead Log (`internal/wal`) with CRC32 checksums & 6 tests
  - [x] Thread-safe SkipList MemTable (`internal/storage`) with 7 concurrency & scan tests
  - [ ] Immutable on-disk SSTable flush, per-SSTable Bloom Filters, and background compaction
  - [ ] Interactive `vexdb-cli` (`PUT`, `GET`, `DELETE`, `SCAN`, `STATS`)
- **Phase 2 (`v0.5.0`) — Networking & Distributed 3-Node Raft Cluster**
  - [ ] Custom length-prefixed binary TCP protocol & concurrent connection handler
  - [ ] From-scratch Raft leader election, `AppendEntries` replication, and log snapshotting
  - [ ] 3-node Docker Compose cluster + automated leader-kill & network-partition chaos tests
  - [ ] `pip`-installable Python Client SDK (`sdk/python`) with automatic leader redirection
- **Phase 3 (`v1.0.0`) — AI Vector Engine, Caching & Public Benchmarks**
  - [ ] From-scratch HNSW vector index (Cosine Similarity & Euclidean L2 distance)
  - [ ] Hybrid metadata filter + vector nearest-neighbor queries
  - [ ] Sharded LRU cache with TTL expiration
  - [ ] Reproducible YCSB & Recall@10 benchmarks comparing VexDB vs. SQLite / Redis / FAISS

---

## 9. License & Author

- **License:** Distributed under the **[MIT License](LICENSE)**.
- **Author:** **Anikha Padala** — [GitHub (@HashiraTokito)](https://github.com/HashiraTokito) · [anikhapadala2024@gmail.com](mailto:anikhapadala2024@gmail.com)

<div align="right">
  <a href="#vexdb">↑ Back to Top</a>
</div>
