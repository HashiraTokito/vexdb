import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowUp,
  Check,
  ChevronDown,
  Copy,
  FileCode2,
  Github,
  Layers,
  Mail,
  Terminal,
} from "lucide-react";

interface MetricsAndFooterProps {
  onNavigate: (id: string) => void;
}

const FAQS = [
  {
    q: "Why build VexDB from scratch instead of wrapping RocksDB or FAISS?",
    a: "Wrapping existing engines hides the hardest systems problems: crash-safe WAL framing, compaction manifests, Raft leader election edge cases, and HNSW graph construction. Building each subsystem from first principles in Go proves deep understanding of storage engines and distributed consensus.",
  },
  {
    q: "How does VexDB guarantee zero data loss on sudden crashes?",
    a: "Every Put and Delete is appended to an on-disk Write-Ahead Log (internal/wal/wal.go) with a 13-byte header and IEEE CRC32 checksum followed by fsync before acknowledging the write. On restart, Recover() verifies every checksum and safely truncates incomplete tail frames.",
  },
  {
    q: "What is already shipped vs. on the 3-year roadmap?",
    a: "Phase 1 (v0.1.0) is in active development: the repository architecture, Master Design Doc, ADR 001, GitHub Actions CI (-race detector), and the crash-safe WAL with 6 unit & concurrency tests are live on GitHub. Next up: SkipList MemTable, SSTables, Raft cluster, and HNSW vector index.",
  },
  {
    q: "How can I run VexDB locally or inspect the Go code?",
    a: "Clone https://github.com/HashiraTokito/vexdb and run `go test -v -race ./...` or `make build`. Every design trade-off is documented in docs/design-doc.md and docs/adr/.",
  },
];

export function MetricsAndFooter({ onNavigate }: MetricsAndFooterProps) {
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const [copied, setCopied] = useState(false);

  const handleCopyClone = () => {
    navigator.clipboard?.writeText(
      "git clone https://github.com/HashiraTokito/vexdb.git"
    );
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  return (
    <>
      {/* BENCHMARKS & ROADMAP SECTION */}
      <section
        id="benchmarks"
        className="relative mx-auto max-w-7xl px-4 py-24 sm:px-8"
      >
        <div className="mb-12 max-w-2xl">
          <div className="font-mono-tech text-xs tracking-[0.28em] text-[#A855F7] uppercase">
            CHAPTER 04 // ENGINEERING TARGETS &amp; MILESTONES
          </div>
          <h2 className="mt-3 font-display text-4xl font-bold tracking-wide text-[#F4F7FB] uppercase sm:text-5xl">
            Built Like A{" "}
            <span className="text-[#FFB020]">Production</span> Engine
          </h2>
          <p className="mt-3 text-slate-300">
            Transparent engineering roadmap tracking what is shipped today vs.
            upcoming Raft and HNSW benchmarks—documented with Google-style
            Design Docs and ADRs.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          {[
            {
              phase: "PHASE 1 · v0.1.0",
              status: "IN PROGRESS",
              badgeColor: "bg-[#00F5A0]/15 text-[#00F5A0]",
              title: "Single-Node LSM Core",
              items: [
                { text: "Master Design Doc & ADR 001", done: true },
                { text: "GitHub Actions CI (go test -race)", done: true },
                { text: "Append-Only WAL + CRC32 + 6 Tests", done: true },
                { text: "SkipList MemTable + 7 Race-Safe Tests", done: true },
                { text: "SSTable Flush, Bloom Filters & CLI", done: false },
              ],
            },
            {
              phase: "PHASE 2 · v0.5.0",
              status: "PLANNED",
              badgeColor: "bg-[#FFB020]/15 text-[#FFB020]",
              title: "3-Node Raft Cluster",
              items: [
                { text: "Custom Binary TCP Wire Protocol", done: false },
                { text: "Raft Leader Election & Heartbeats", done: false },
                { text: "AppendEntries Replication & Snapshots", done: false },
                { text: "Docker Compose 3-Node Chaos Harness", done: false },
                { text: "pip-Installable Python Client SDK", done: false },
              ],
            },
            {
              phase: "PHASE 3 · v1.0.0",
              status: "PLANNED",
              badgeColor: "bg-[#A855F7]/15 text-[#A855F7]",
              title: "HNSW Vector & Launch",
              items: [
                { text: "From-Scratch HNSW Graph Index", done: false },
                { text: "Hybrid Metadata + Cosine/L2 Queries", done: false },
                { text: "Sharded LRU Cache + TTL Eviction", done: false },
                { text: "YCSB & Recall@10 vs. SQLite/Redis/FAISS", done: false },
                { text: "Public v1.0.0 Binaries & Docs Site", done: false },
              ],
            },
          ].map((col) => (
            <div key={col.phase} className="glass-card rounded-2xl p-6">
              <div className="flex items-center justify-between">
                <span className="font-mono-tech text-xs text-slate-400">
                  {col.phase}
                </span>
                <span
                  className={`rounded-full px-2.5 py-0.5 font-mono-tech text-[10px] font-semibold ${col.badgeColor}`}
                >
                  {col.status}
                </span>
              </div>
              <h3 className="mt-3 font-display text-2xl font-bold text-[#F4F7FB]">
                {col.title}
              </h3>
              <ul className="mt-5 space-y-2.5 text-sm">
                {col.items.map((item) => (
                  <li key={item.text} className="flex items-start gap-2.5">
                    <span
                      className={`mt-1 flex h-4 w-4 shrink-0 items-center justify-center rounded-full border text-[10px] ${
                        item.done
                          ? "border-[#00F5A0] bg-[#00F5A0]/20 text-[#00F5A0]"
                          : "border-white/15 text-slate-600"
                      }`}
                    >
                      {item.done ? "✓" : ""}
                    </span>
                    <span
                      className={
                        item.done ? "text-[#F4F7FB]" : "text-slate-400"
                      }
                    >
                      {item.text}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        {/* FAQ ACCORDION */}
        <div className="mt-20">
          <div className="mb-8 flex items-center gap-2 font-mono-tech text-xs tracking-[0.25em] text-[#00F5A0] uppercase">
            <Layers className="h-4 w-4" />
            TECHNICAL FAQ
          </div>
          <div className="space-y-3">
            {FAQS.map((faq, idx) => {
              const isOpen = openFaq === idx;
              return (
                <div
                  key={faq.q}
                  className="glass-card overflow-hidden rounded-2xl"
                >
                  <button
                    onClick={() => setOpenFaq(isOpen ? null : idx)}
                    className="flex w-full items-center justify-between px-6 py-4 text-left"
                  >
                    <span className="font-heading text-base font-medium text-[#F4F7FB]">
                      {faq.q}
                    </span>
                    <ChevronDown
                      className={`h-4 w-4 shrink-0 text-[#00F5A0] transition-transform duration-300 ${
                        isOpen ? "rotate-180" : ""
                      }`}
                    />
                  </button>
                  <AnimatePresence initial={false}>
                    {isOpen && (
                      <motion.div
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: "auto", opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        transition={{ duration: 0.25 }}
                        className="overflow-hidden"
                      >
                        <div className="border-t border-white/5 px-6 pt-3 pb-5 text-sm leading-relaxed text-slate-300">
                          {faq.a}
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* FINALE CONVERSION CTA (EDL-INSPIRED MINIMALIST HIGH-IMPACT FINALE) */}
      <section className="relative mx-auto max-w-5xl px-4 py-24 text-center sm:px-8">
        <div className="glass-card glass-card-mint rounded-3xl px-6 py-16 sm:px-14">
          <div className="font-mono-tech text-xs tracking-[0.3em] text-[#00F5A0] uppercase">
            OPEN SOURCE · MIT LICENSED
          </div>
          <h2 className="mt-4 font-display text-4xl font-bold tracking-wide text-[#F4F7FB] uppercase sm:text-6xl">
            Inspect The Engine.
          </h2>
          <p className="mx-auto mt-4 max-w-xl text-slate-300">
            Browse the Go storage core, read the Design Doc &amp; ADRs, or clone
            the repo and run the race-detector test suite in seconds.
          </p>

          <div className="mx-auto mt-8 flex max-w-lg items-center justify-between gap-2 rounded-full border border-white/12 bg-[#04060A]/90 px-5 py-2.5 font-mono-tech text-xs text-slate-200">
            <span className="truncate">
              git clone https://github.com/HashiraTokito/vexdb.git
            </span>
            <button
              onClick={handleCopyClone}
              className="flex shrink-0 items-center gap-1 rounded-full bg-white/10 px-3 py-1 text-[11px] text-[#00F5A0] hover:bg-white/15"
            >
              {copied ? (
                <>
                  <Check className="h-3.5 w-3.5" /> Copied
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5" /> Copy
                </>
              )}
            </button>
          </div>

          <div className="mt-8 flex flex-wrap items-center justify-center gap-4">
            <a
              href="https://github.com/HashiraTokito/vexdb"
              target="_blank"
              rel="noreferrer"
              className="flex items-center gap-2 rounded-full bg-[#F4F7FB] px-7 py-3.5 font-display text-sm font-bold tracking-[0.14em] text-[#04060A] uppercase transition hover:bg-[#00F5A0]"
            >
              <Github className="h-4 w-4" />
              Star on GitHub
            </a>
            <a
              href="mailto:anikhapadala2024@gmail.com"
              className="flex items-center gap-2 rounded-full border border-white/15 px-7 py-3.5 font-display text-sm font-semibold tracking-[0.14em] text-[#F4F7FB] uppercase transition hover:border-[#00F5A0]/50 hover:text-[#00F5A0]"
            >
              <Mail className="h-4 w-4" />
              Contact Author
            </a>
          </div>
        </div>
      </section>

      {/* PROFESSIONAL MULTI-COLUMN FOOTER */}
      <footer className="relative border-t border-white/10 bg-[#04060A]/90 backdrop-blur-xl">
        <div className="mx-auto grid max-w-7xl grid-cols-1 gap-10 px-4 py-14 sm:px-8 md:grid-cols-4">
          <div className="md:col-span-2">
            <div className="flex items-center gap-2.5">
              <span className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#00F5A0]/40 bg-[#00F5A0]/10 font-display text-xs font-bold text-[#00F5A0]">
                VX
              </span>
              <span className="font-display text-lg font-bold tracking-[0.16em] text-[#F4F7FB]">
                VEXDB
              </span>
            </div>
            <p className="mt-3 max-w-md text-sm leading-relaxed text-slate-400">
              Distributed hybrid Key-Value &amp; Vector storage engine built
              from scratch in Go by Anikha Padala. Designed for crash safety,
              Raft fault tolerance, and sub-10ms HNSW similarity search.
            </p>
          </div>

          <div>
            <div className="font-mono-tech text-xs tracking-[0.2em] text-slate-400 uppercase">
              Navigation
            </div>
            <ul className="mt-4 space-y-2.5 text-sm text-slate-300">
              {[
                { id: "storage", label: "LSM-Tree & WAL" },
                { id: "raft", label: "Raft & HNSW" },
                { id: "sandbox", label: "Live Sandbox" },
                { id: "benchmarks", label: "Roadmap & FAQ" },
              ].map((link) => (
                <li key={link.id}>
                  <button
                    onClick={() => onNavigate(link.id)}
                    className="transition hover:text-[#00F5A0]"
                  >
                    {link.label}
                  </button>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <div className="font-mono-tech text-xs tracking-[0.2em] text-slate-400 uppercase">
              Engineering Docs
            </div>
            <ul className="mt-4 space-y-2.5 text-sm text-slate-300">
              <li>
                <a
                  href="https://github.com/HashiraTokito/vexdb/blob/main/docs/design-doc.md"
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 hover:text-[#00F5A0]"
                >
                  <FileCode2 className="h-3.5 w-3.5" /> Master Design Doc
                </a>
              </li>
              <li>
                <a
                  href="https://github.com/HashiraTokito/vexdb/blob/main/docs/adr/001-lsm-vs-btree.md"
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 hover:text-[#00F5A0]"
                >
                  <Terminal className="h-3.5 w-3.5" /> ADR 001: LSM vs B+Tree
                </a>
              </li>
              <li>
                <a
                  href="https://github.com/HashiraTokito/vexdb/actions"
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 hover:text-[#00F5A0]"
                >
                  <Github className="h-3.5 w-3.5" /> GitHub Actions CI
                </a>
              </li>
            </ul>
          </div>
        </div>

        <div className="border-t border-white/5">
          <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-4 py-5 text-xs text-slate-500 sm:px-8">
            <span>© {new Date().getFullYear()} VexDB · MIT License</span>
            <button
              onClick={() => onNavigate("hero")}
              className="inline-flex items-center gap-1.5 font-mono-tech text-slate-400 transition hover:text-[#00F5A0]"
            >
              BACK TO TOP <ArrowUp className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </footer>
    </>
  );
}
