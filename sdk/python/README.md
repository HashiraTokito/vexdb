# VexDB Python Client SDK

> **Planned for Phase 2 (`v0.5.0`)**

Lightweight Python client library (`pip install vexdb`) providing:
- Connection pooling over VexDB's binary TCP protocol
- Automatic Raft leader discovery & transparent failover retries
- Simple KV (`put`, `get`, `delete`, `scan`) and hybrid vector search (`upsert_vector`, `search`) APIs
