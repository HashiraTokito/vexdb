# VexDB Interactive Website — Creative & Architecture Blueprint

- **Status:** Saved (Phase 1 Complete — Ready for Phase 2 Build)
- **Target Hosting:** GitHub Pages (`https://hashiratokito.github.io/vexdb/`) via GitHub Actions from `vexdb/web/`
- **Budget:** \$0 (100% free, open-source, commercial-safe libraries)

---

## 1. Strategic Goal (Recruiter & Customer Impact)

Combine an Awwwards-caliber 3D WebGL scroll experience (inspired by `staging17.edl-inc.com`) with a **hands-on, in-browser VexDB engine playground** so recruiters, hiring managers, and developers visiting the GitHub Pages site see both:
1. **Product & UI Craft:** 3D WebGL scroll choreography, kinetic typography, and tactile micro-interactions.
2. **Real Systems Depth:** Visitors can run `PUT`, `GET`, `DELETE`, `SCAN`, and `VECTOR_SEARCH`, watch WAL CRC32 frames & SSTable flushes, and trigger a live **"Kill Raft Leader"** failover—then jump directly into `docs/design-doc.md`, ADRs, and Go source code.

---

## 2. Visual Direction & Unique Color Palette ("Obsidian Kinetic Systems")

- **Canvas:** Deep Obsidian Void (`#04060A`) & Elevated Graphite (`#0D1117`) with `1px` architectural glass borders (`rgba(255, 255, 255, 0.08)`), volumetric radial glows, and drifting 3D vector-space particles.
- **Semantic Subsystem Accents:**
  - **Bioluminescent Mint (`#00F5A0`):** WAL Durability & Healthy Raft Quorum
  - **Solar Amber (`#FFB020`):** LSM-Tree SSTable Flushes & Chaos/Failover Events
  - **Hyper Violet (`#A855F7`):** HNSW 3D Vector Space & Cosine Similarity Hops
  - **Crisp Ice White (`#F4F7FB`):** High-contrast headlines & telemetry
- **Typography (Google Fonts):**
  - Display / Headlines: `Chakra Petch` + `Space Grotesk`
  - Body: `Inter`
  - Technical / CLI / Hex Telemetry: `JetBrains Mono`

---

## 3. Free & Open-Source Tech Stack

- **Framework:** Vite + React + TypeScript (`vexdb/web/`)
- **Styling & Icons:** Tailwind CSS + shadcn/ui + Lucide React
- **3D & Motion:** Three.js (WebGL scroll-driven 3D camera & sculptures), GSAP + ScrollTrigger (with `gsap.matchMedia()` for mobile), Lenis (smooth momentum scrolling), Motion / Framer Motion (spring tap/hover physics)
- **Deployment:** Automated GitHub Actions workflow deploying `vexdb/web/dist` to GitHub Pages

---

## 4. Planned Page Flow & Interactive Features

1. **Preloader (`000 → 100`):** Numeric counter + thin progress rule + `INITIALIZING VEXDB ENGINE // LSM · RAFT · HNSW`.
2. **Sticky Glassmorphic Nav:** Persistent brand mark (shrinking from hero), smooth-scroll chapter links, `Cmd + K` Quick Command Palette, and GitHub CTA.
3. **Hero Section:** Rotating 3D metallic/wireframe VexDB Octahedron Core + orbiting vector nodes, kinetic typography, mouse-follow parallax, and `"Launch Live Sandbox"` CTA.
4. **Live Telemetry / Trust Bar:** Scroll-triggered counters & architectural highlights.
5. **Pinned 3D Scroll Chapters (GSAP ScrollTrigger + Three.js):**
   - *Chapter 1 — Storage Core:* 3D layered MemTable → SSTable sculpture + floating perspective-tilted glass cards (WAL + CRC32, SkipList, Bloom Filters, Compaction).
   - *Chapter 2 — Distributed Raft Cluster:* 3D orbiting 3-node ring with pulsing replication beams + floating cards (Leader Election, Binary TCP, Python SDK).
   - *Chapter 3 — HNSW Vector Engine:* 3D constellation graph illuminating nearest-neighbor search hops.
6. **Interactive VexDB Live Sandbox (Zero Backend Needed):**
   - Split-panel `vexdb-cli` terminal + live visualizer for WAL hex frames, MemTable/SSTable flushes, **"⚡ Kill Raft Leader"** chaos button, and interactive 2D/3D HNSW vector query playground.
7. **Deep-Dive & Conversion:** Roadmap milestones, benchmark comparison targets, links to `docs/design-doc.md` & ADRs, interactive FAQ accordion, and multi-column footer with "Back to Top".

---

## 5. Reference Inspiration Keywords

- **Awwwards:** `"developer tools dark"`, `"database infrastructure"`, `"interactive data visualization"`
- **Godly.website:** `"developer"` (Dark), `"ai infrastructure"`, `"saas dark mode"`
- **Dribbble:** `"database landing page dark"`, `"developer cli web ui"`, `"vector search dashboard dark"`
- **Land-book:** `"dev tools"`, `"cloud infrastructure"`, `"open source product"`
