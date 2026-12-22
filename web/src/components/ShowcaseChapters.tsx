import { motion } from "framer-motion";
import {
  ArrowDown,
  Binary,
  ChevronRight,
  Cpu,
  Database,
  FileCode2,
  GitBranch,
  HardDrive,
  Layers,
  Network,
  ShieldCheck,
  Sparkles,
  Terminal,
  Zap,
} from "lucide-react";

interface ShowcaseChaptersProps {
  onNavigate: (id: string) => void;
}

const fadeUp = {
  hidden: { opacity: 0, y: 28 },
  visible: { opacity: 1, y: 0 },
};

export function ShowcaseChapters({ onNavigate }: ShowcaseChaptersProps) {
  return (
    <>
      {/* HERO SECTION */}
      <section
        id="hero"
        className="relative flex min-h-screen flex-col items-center justify-center px-4 pt-24 pb-16 text-center sm:px-8"
      >
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7, delay: 0.15 }}
          className="mb-6 inline-flex items-center gap-2 rounded-full border border-[#00F5A0]/30 bg-[#00F5A0]/10 px-4 py-1.5 font-mono-tech text-xs tracking-[0.18em] text-[#00F5A0] uppercase backdrop-blur-md"
        >
          <span className="h-2 w-2 animate-pulse rounded-full bg-[#00F5A0]" />
          Open-Source Systems Engine · Written in Go
        </motion.div>

        <motion.h1
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.85, delay: 0.25 }}
          className="max-w-5xl font-display text-5xl font-bold tracking-[0.06em] text-[#F4F7FB] uppercase sm:text-7xl lg:text-8xl"
        >
          VEX
          <span className="bg-gradient-to-r from-[#00F5A0] via-[#FFB020] to-[#A855F7] bg-clip-text text-transparent">
            DB
          </span>
        </motion.h1>

        <motion.p
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.85, delay: 0.38 }}
          className="mt-5 max-w-2xl text-base leading-relaxed text-slate-300 sm:text-lg"
        >
          A distributed hybrid{" "}
          <span className="font-semibold text-[#00F5A0]">Key-Value</span> &amp;{" "}
          <span className="font-semibold text-[#A855F7]">Vector</span> storage
          engine built from scratch—uniting an LSM-Tree storage core, Raft
          consensus, and an HNSW vector index in a single crash-safe binary.
        </motion.p>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.85, delay: 0.5 }}
          className="mt-9 flex flex-wrap items-center justify-center gap-4"
        >
          <motion.button
            whileHover={{ scale: 1.04 }}
            whileTap={{ scale: 0.97 }}
            onClick={() => onNavigate("sandbox")}
            className="flex items-center gap-2.5 rounded-full bg-[#00F5A0] px-7 py-3.5 font-display text-sm font-bold tracking-[0.14em] text-[#04060A] uppercase shadow-[0_0_32px_rgba(0,245,160,0.35)] transition hover:bg-[#34ffc0]"
          >
            <Terminal className="h-4 w-4" />
            Launch Live Sandbox
            <ChevronRight className="h-4 w-4" />
          </motion.button>

          <motion.a
            whileHover={{ scale: 1.04 }}
            whileTap={{ scale: 0.97 }}
            href="https://github.com/HashiraTokito/vexdb/blob/main/docs/design-doc.md"
            target="_blank"
            rel="noreferrer"
            className="glass-card flex items-center gap-2 rounded-full px-6 py-3.5 font-display text-sm font-semibold tracking-[0.14em] text-[#F4F7FB] uppercase transition hover:border-[#00F5A0]/40 hover:text-[#00F5A0]"
          >
            <FileCode2 className="h-4 w-4 text-[#FFB020]" />
            Read Design Doc
          </motion.a>
        </motion.div>

        {/* Live Telemetry Strip */}
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.9, delay: 0.65 }}
          className="mt-16 grid w-full max-w-4xl grid-cols-2 gap-3 sm:grid-cols-4"
        >
          {[
            {
              label: "CRC32 WAL RECOVERY",
              value: "100%",
              sub: "Zero committed loss",
              color: "text-[#00F5A0]",
            },
            {
              label: "TARGET FAILOVER",
              value: "<500ms",
              sub: "3-node Raft quorum",
              color: "text-[#FFB020]",
            },
            {
              label: "VECTOR RECALL@10",
              value: "96%+",
              sub: "From-scratch HNSW",
              color: "text-[#A855F7]",
            },
            {
              label: "RUNTIME FOOTPRINT",
              value: "1 Binary",
              sub: "Go + Python SDK",
              color: "text-[#F4F7FB]",
            },
          ].map((stat) => (
            <div
              key={stat.label}
              className="glass-card rounded-2xl px-4 py-4 text-left"
            >
              <div className="font-mono-tech text-[10px] tracking-[0.18em] text-slate-400">
                {stat.label}
              </div>
              <div className={`mt-1.5 font-display text-2xl font-bold ${stat.color}`}>
                {stat.value}
              </div>
              <div className="mt-0.5 text-xs text-slate-400">{stat.sub}</div>
            </div>
          ))}
        </motion.div>

        <button
          onClick={() => onNavigate("storage")}
          className="mt-14 flex flex-col items-center gap-2 font-mono-tech text-[10px] tracking-[0.3em] text-slate-400 uppercase transition hover:text-[#00F5A0]"
        >
          <span>SCROLL TO EXPLORE ARCHITECTURE</span>
          <ArrowDown className="h-4 w-4 animate-bounce text-[#00F5A0]" />
        </button>
      </section>

      {/* CHAPTER 01: STORAGE ENGINE (EDL-INSPIRED FLOATING PERSPECTIVE CARDS AROUND 3D LSM-TREE) */}
      <section
        id="storage"
        className="relative mx-auto flex min-h-screen max-w-7xl flex-col justify-center px-4 py-28 sm:px-8"
      >
        <motion.div
          variants={fadeUp}
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, amount: 0.25 }}
          transition={{ duration: 0.7 }}
          className="mb-14 max-w-2xl"
        >
          <div className="font-mono-tech text-xs tracking-[0.28em] text-[#00F5A0] uppercase">
            CHAPTER 01 // PERSISTENT STORAGE CORE
          </div>
          <h2 className="mt-3 font-display text-4xl font-bold tracking-wide text-[#F4F7FB] uppercase sm:text-5xl">
            Crash-Safe{" "}
            <span className="text-[#00F5A0]">LSM-Tree</span> &amp; WAL
          </h2>
          <p className="mt-4 text-slate-300">
            Every mutation is framed in binary, protected with an IEEE CRC32
            checksum, and flushed sequentially to disk—eliminating random I/O
            bottlenecks while surviving sudden <code className="font-mono-tech text-[#FFB020]">SIGKILL</code> crashes.
          </p>
        </motion.div>

        <div className="grid grid-cols-1 items-center gap-6 lg:grid-cols-3">
          {/* Left Floating Tilted Cards */}
          <div className="flex flex-col gap-6">
            <motion.div
              variants={fadeUp}
              initial="hidden"
              whileInView="visible"
              viewport={{ once: true }}
              className="glass-card glass-card-mint tilt-left rounded-2xl p-6"
            >
              <div className="flex items-center justify-between">
                <ShieldCheck className="h-6 w-6 text-[#00F5A0]" />
                <span className="rounded-full bg-[#00F5A0]/15 px-2.5 py-0.5 font-mono-tech text-[10px] text-[#00F5A0]">
                  SHIPPED IN v0.1
                </span>
              </div>
              <h3 className="mt-4 font-display text-xl font-semibold text-[#F4F7FB]">
                Write-Ahead Log + CRC32
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-300">
                13-byte binary headers with IEEE CRC32 checksums and tombstone
                support. Partial tail frames from power loss are safely
                truncated on replay.
              </p>
            </motion.div>

            <motion.div
              variants={fadeUp}
              initial="hidden"
              whileInView="visible"
              viewport={{ once: true }}
              transition={{ delay: 0.1 }}
              className="glass-card glass-card-amber tilt-left rounded-2xl p-6"
            >
              <Layers className="h-6 w-6 text-[#FFB020]" />
              <h3 className="mt-4 font-display text-xl font-semibold text-[#F4F7FB]">
                SkipList MemTable
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-300">
                O(log n) sorted in-memory writes that freeze cleanly at 4 MB
                thresholds and flush sequentially into immutable SSTables.
              </p>
            </motion.div>
          </div>

          {/* Center negative space lets the 3D LSM-Tree disks shine through! */}
          <div className="hidden h-80 flex-col items-center justify-end lg:flex">
            <div className="rounded-full border border-white/10 bg-[#04060A]/75 px-4 py-1.5 font-mono-tech text-[11px] tracking-[0.2em] text-slate-300 backdrop-blur-md">
              MEMTABLE → L0 → L1 → L2 COMPACTION
            </div>
          </div>

          {/* Right Floating Tilted Cards */}
          <div className="flex flex-col gap-6">
            <motion.div
              variants={fadeUp}
              initial="hidden"
              whileInView="visible"
              viewport={{ once: true }}
              className="glass-card glass-card-amber tilt-right rounded-2xl p-6"
            >
              <Zap className="h-6 w-6 text-[#FFB020]" />
              <h3 className="mt-4 font-display text-xl font-semibold text-[#F4F7FB]">
                Per-SSTable Bloom Filters
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-300">
                Reject missing keys in nanoseconds in RAM—slashing read
                amplification by skipping unnecessary disk seeks across older
                levels.
              </p>
            </motion.div>

            <motion.div
              variants={fadeUp}
              initial="hidden"
              whileInView="visible"
              viewport={{ once: true }}
              transition={{ delay: 0.1 }}
              className="glass-card glass-card-violet tilt-right rounded-2xl p-6"
            >
              <HardDrive className="h-6 w-6 text-[#A855F7]" />
              <h3 className="mt-4 font-display text-xl font-semibold text-[#F4F7FB]">
                Atomic Background Compaction
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-300">
                Merges overlapping SSTable runs, purges deleted tombstones, and
                swaps manifests atomically only after fsync succeeds.
              </p>
            </motion.div>
          </div>
        </div>
      </section>

      {/* CHAPTER 02: DISTRIBUTED RAFT & HNSW VECTOR */}
      <section
        id="raft"
        className="relative mx-auto flex min-h-screen max-w-7xl flex-col justify-center px-4 py-28 sm:px-8"
      >
        <motion.div
          variants={fadeUp}
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, amount: 0.25 }}
          transition={{ duration: 0.7 }}
          className="mb-14 ml-auto max-w-2xl text-left lg:text-right"
        >
          <div className="font-mono-tech text-xs tracking-[0.28em] text-[#FFB020] uppercase">
            CHAPTER 02 // CONSENSUS &amp; VECTOR INTELLIGENCE
          </div>
          <h2 className="mt-3 font-display text-4xl font-bold tracking-wide text-[#F4F7FB] uppercase sm:text-5xl">
            Raft Quorum +{" "}
            <span className="text-[#A855F7]">HNSW Search</span>
          </h2>
          <p className="mt-4 text-slate-300">
            Designed to scale from a single laptop binary into a fault-tolerant
            3-node Raft cluster with sub-10ms hybrid metadata + vector
            similarity queries.
          </p>
        </motion.div>

        <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-4">
          {[
            {
              icon: Network,
              accent: "glass-card-mint",
              iconColor: "text-[#00F5A0]",
              tag: "PHASE 2 · RAFT",
              title: "Leader Election & Replication",
              desc: "Randomized election timeouts, AppendEntries log replication, and log snapshotting built from scratch.",
            },
            {
              icon: Binary,
              accent: "glass-card-amber",
              iconColor: "text-[#FFB020]",
              tag: "PHASE 2 · NETWORK",
              title: "Custom Binary TCP Protocol",
              desc: "Length-prefixed wire frames and fine-grained RWMutex concurrency verified under Go's -race detector.",
            },
            {
              icon: Sparkles,
              accent: "glass-card-violet",
              iconColor: "text-[#A855F7]",
              tag: "PHASE 3 · AI INFRA",
              title: "From-Scratch HNSW Index",
              desc: "Multi-layer navigable small-world graph supporting Cosine Similarity and L2 Euclidean distance.",
            },
            {
              icon: Cpu,
              accent: "glass-card-mint",
              iconColor: "text-[#00F5A0]",
              tag: "DEVELOPER DX",
              title: "CLI + Python Client SDK",
              desc: "Interactive vexdb-cli plus a pip-installable Python SDK with automatic leader discovery and retries.",
            },
          ].map((card, i) => {
            const Icon = card.icon;
            return (
              <motion.div
                key={card.title}
                variants={fadeUp}
                initial="hidden"
                whileInView="visible"
                viewport={{ once: true }}
                transition={{ delay: i * 0.08 }}
                whileHover={{ y: -6 }}
                className={`glass-card ${card.accent} rounded-2xl p-6`}
              >
                <div className="flex items-center justify-between">
                  <Icon className={`h-6 w-6 ${card.iconColor}`} />
                  <span className="font-mono-tech text-[10px] tracking-[0.16em] text-slate-400">
                    {card.tag}
                  </span>
                </div>
                <h3 className="mt-5 font-display text-lg font-semibold text-[#F4F7FB]">
                  {card.title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-300">
                  {card.desc}
                </p>
              </motion.div>
            );
          })}
        </div>

        {/* Architecture quick callout */}
        <div className="mt-10 flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-white/10 bg-[#080C14]/80 px-6 py-4 backdrop-blur-md">
          <div className="flex items-center gap-3">
            <GitBranch className="h-5 w-5 text-[#00F5A0]" />
            <span className="font-mono-tech text-xs text-slate-300">
              Want to inspect the engineering trade-offs behind LSM vs. B+Tree?
            </span>
          </div>
          <a
            href="https://github.com/HashiraTokito/vexdb/blob/main/docs/adr/001-lsm-vs-btree.md"
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1.5 font-mono-tech text-xs font-semibold text-[#00F5A0] hover:underline"
          >
            Read ADR 001 on GitHub
            <Database className="h-3.5 w-3.5" />
          </a>
        </div>
      </section>
    </>
  );
}
