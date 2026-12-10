# VexDB Benchmarks & Chaos Tests

This directory houses reproducible performance and reliability suites:

- **`ycsb_runner/`** — Throughput (ops/sec) and p50/p95/p99 latency benchmarks comparing VexDB against SQLite, Redis, and FAISS.
- **`chaos/`** — Fault-injection harness (randomized `SIGKILL` leader crashes and simulated network partitions).
- **`results/`** — Raw CSV outputs and plotted charts referenced in the main README.
