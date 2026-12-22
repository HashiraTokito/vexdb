import { useEffect, useMemo, useState } from "react";
import { motion } from "framer-motion";
import {
  Activity,
  Database,
  Flame,
  HardDrive,
  Network,
  Play,
  RotateCcw,
  Skull,
  Sparkles,
  Terminal,
} from "lucide-react";

type TabId = "storage" | "raft" | "vector";

interface WalEntry {
  seq: number;
  crc: string;
  op: "PUT" | "DEL";
  key: string;
  val: string;
}

interface SSTable {
  id: string;
  keys: string[];
  bloomBits: string;
}

interface RaftNode {
  id: string;
  role: "LEADER" | "FOLLOWER" | "DOWN";
  term: number;
  logIndex: number;
}

interface VecNode {
  id: string;
  label: string;
  tag: string;
  x: number;
  y: number;
}

const VECTOR_CORPUS: VecNode[] = [
  { id: "v1", label: "lsm-compaction", tag: "storage", x: 18, y: 24 },
  { id: "v2", label: "wal-crc32", tag: "storage", x: 28, y: 36 },
  { id: "v3", label: "bloom-filter", tag: "storage", x: 22, y: 54 },
  { id: "v4", label: "raft-election", tag: "consensus", x: 64, y: 22 },
  { id: "v5", label: "append-entries", tag: "consensus", x: 78, y: 34 },
  { id: "v6", label: "binary-tcp", tag: "consensus", x: 70, y: 50 },
  { id: "v7", label: "hnsw-layers", tag: "vector", x: 46, y: 74 },
  { id: "v8", label: "cosine-sim", tag: "vector", x: 60, y: 80 },
  { id: "v9", label: "ann-recall96", tag: "vector", x: 38, y: 86 },
];

function pseudoCRC32(str: string): string {
  let hash = 0x811c9dc5;
  for (let i = 0; i < str.length; i++) {
    hash ^= str.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  return "0x" + (hash >>> 0).toString(16).toUpperCase().padStart(8, "0");
}

interface VexSandboxProps {
  externalTrigger?: { type: "put" | "kill" | "vector"; nonce: number } | null;
}

export function VexSandbox({ externalTrigger }: VexSandboxProps) {
  const [activeTab, setActiveTab] = useState<TabId>("storage");

  // Storage Engine State
  const [cmdInput, setCmdInput] = useState('PUT user:42 "anikha"');
  const [cliLog, setCliLog] = useState<string[]>([
    "vexdb-cli v0.1.0 — connected to in-browser engine simulator",
    'Tip: try `PUT key value`, `GET key`, `DELETE key`, or click a preset below.',
  ]);
  const [wal, setWal] = useState<WalEntry[]>([
    {
      seq: 1,
      crc: pseudoCRC32("PUT:engine:vexdb"),
      op: "PUT",
      key: "engine",
      val: "vexdb",
    },
    {
      seq: 2,
      crc: pseudoCRC32("PUT:consensus:raft"),
      op: "PUT",
      key: "consensus",
      val: "raft",
    },
  ]);
  const [memTable, setMemTable] = useState<Record<string, string>>({
    engine: "vexdb",
    consensus: "raft",
  });
  const [sstables, setSstables] = useState<SSTable[]>([
    {
      id: "SST-0001.sst",
      keys: ["bloom:bits", "index:hnsw", "wal:crc32"],
      bloomBits: "101101011001",
    },
  ]);

  // Raft Cluster State
  const [raftTerm, setRaftTerm] = useState(4);
  const [raftLogIndex, setRaftLogIndex] = useState(12);
  const [raftStatusMsg, setRaftStatusMsg] = useState(
    "Quorum healthy (3/3) — Heartbeats every 50ms from node-1"
  );
  const [raftNodes, setRaftNodes] = useState<RaftNode[]>([
    { id: "node-1", role: "LEADER", term: 4, logIndex: 12 },
    { id: "node-2", role: "FOLLOWER", term: 4, logIndex: 12 },
    { id: "node-3", role: "FOLLOWER", term: 4, logIndex: 12 },
  ]);

  // HNSW Vector State
  const [queryPt, setQueryPt] = useState<{ x: number; y: number; name: string }>({
    x: 52,
    y: 72,
    name: "Hybrid Vector Search",
  });

  const executeCli = (raw: string) => {
    const trimmed = raw.trim();
    if (!trimmed) return;
    const parts = trimmed.split(/\s+/);
    const op = parts[0].toUpperCase();

    if (op === "PUT" && parts.length >= 3) {
      const key = parts[1];
      const val = parts.slice(2).join(" ").replace(/^"|"$/g, "");
      const crc = pseudoCRC32(`PUT:${key}:${val}`);
      setWal((prev) => [
        ...prev.slice(-7),
        { seq: prev.length + 1, crc, op: "PUT", key, val },
      ]);

      setMemTable((prev) => {
        const next = { ...prev, [key]: val };
        if (Object.keys(next).length >= 4) {
          // Auto-flush MemTable to immutable SSTable!
          const sortedKeys = Object.keys(next).sort();
          setSstables((s) => [
            {
              id: `SST-000${s.length + 1}.sst`,
              keys: sortedKeys,
              bloomBits: Math.floor(Math.random() * 4095)
                .toString(2)
                .padStart(12, "0"),
            },
            ...s.slice(0, 3),
          ]);
          setCliLog((l) => [
            ...l.slice(-7),
            `> ${trimmed}`,
            `OK [WAL crc=${crc} fsync=0.4ms]`,
            `⚡ MemTable hit 4-key threshold → Flushed immutable SSTable + Bloom Filter!`,
          ]);
          return {};
        }
        setCliLog((l) => [
          ...l.slice(-7),
          `> ${trimmed}`,
          `OK [WAL crc=${crc} fsync=0.4ms]`,
        ]);
        return next;
      });
      setRaftLogIndex((idx) => {
        const nextIdx = idx + 1;
        setRaftNodes((nodes) =>
          nodes.map((n) =>
            n.role !== "DOWN" ? { ...n, logIndex: nextIdx } : n
          )
        );
        return nextIdx;
      });
    } else if (op === "GET" && parts.length >= 2) {
      const key = parts[1];
      if (key in memTable) {
        setCliLog((l) => [
          ...l.slice(-7),
          `> ${trimmed}`,
          `"${memTable[key]}" (hit: MemTable · 0.08ms)`,
        ]);
      } else {
        const foundInSst = sstables.find((s) => s.keys.includes(key));
        if (foundInSst) {
          setCliLog((l) => [
            ...l.slice(-7),
            `> ${trimmed}`,
            `FOUND in ${foundInSst.id} (Bloom Filter: positive · 0.62ms)`,
          ]);
        } else {
          setCliLog((l) => [
            ...l.slice(-7),
            `> ${trimmed}`,
            `(nil) — Bloom Filter rejected disk read in 0.02ms`,
          ]);
        }
      }
    } else if (op === "DELETE" && parts.length >= 2) {
      const key = parts[1];
      const crc = pseudoCRC32(`DEL:${key}`);
      setWal((prev) => [
        ...prev.slice(-7),
        { seq: prev.length + 1, crc, op: "DEL", key, val: "<TOMBSTONE>" },
      ]);
      setMemTable((prev) => {
        const next = { ...prev };
        delete next[key];
        return next;
      });
      setCliLog((l) => [
        ...l.slice(-7),
        `> ${trimmed}`,
        `OK [WAL Tombstone crc=${crc}]`,
      ]);
    } else {
      setCliLog((l) => [
        ...l.slice(-7),
        `> ${trimmed}`,
        `Usage: PUT <key> <value> | GET <key> | DELETE <key>`,
      ]);
    }
  };

  const handleKillLeader = () => {
    const aliveFollowers = raftNodes.filter((n) => n.role === "FOLLOWER");
    if (aliveFollowers.length === 0) {
      setRaftStatusMsg("Quorum lost (<2 nodes alive). Revive a node to restore consensus.");
      return;
    }
    const nextTerm = raftTerm + 1;
    const newLeaderId = aliveFollowers[0].id;
    const killedLeader = raftNodes.find((n) => n.role === "LEADER")?.id ?? "node-1";

    setRaftTerm(nextTerm);
    setRaftNodes((nodes) =>
      nodes.map((n) => {
        if (n.role === "LEADER") return { ...n, role: "DOWN" };
        if (n.id === newLeaderId)
          return { ...n, role: "LEADER", term: nextTerm };
        if (n.role === "FOLLOWER") return { ...n, term: nextTerm };
        return n;
      })
    );
    setRaftStatusMsg(
      `⚡ SIGKILL on ${killedLeader} → Election timeout 312ms → ${newLeaderId} elected LEADER (Term ${nextTerm}, 0 writes lost!)`
    );
  };

  const handleReviveAll = () => {
    setRaftNodes((nodes) =>
      nodes.map((n, i) => ({
        ...n,
        role:
          n.role === "LEADER"
            ? "LEADER"
            : i === 0 && !nodes.some((x) => x.role === "LEADER")
              ? "LEADER"
              : "FOLLOWER",
        term: raftTerm,
        logIndex: raftLogIndex,
      }))
    );
    setRaftStatusMsg(
      `All 3 nodes synced to logIndex=${raftLogIndex} (Term ${raftTerm}). Quorum 3/3 healthy.`
    );
  };

  useEffect(() => {
    if (!externalTrigger) return;
    if (externalTrigger.type === "kill") {
      setActiveTab("raft");
      handleKillLeader();
    } else if (externalTrigger.type === "vector") {
      setActiveTab("vector");
      setQueryPt({ x: 66, y: 28, name: "Raft Log Consensus" });
    } else if (externalTrigger.type === "put") {
      setActiveTab("storage");
      executeCli('PUT benchmark:qps "125k"');
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [externalTrigger]);

  const nearestNeighbors = useMemo(() => {
    return [...VECTOR_CORPUS]
      .map((n) => {
        const dist = Math.hypot(n.x - queryPt.x, n.y - queryPt.y);
        const similarity = Math.max(0.45, +(1 - dist / 110).toFixed(3));
        return { ...n, dist, similarity };
      })
      .sort((a, b) => a.dist - b.dist)
      .slice(0, 3);
  }, [queryPt]);

  return (
    <section
      id="sandbox"
      className="relative mx-auto max-w-7xl px-4 py-24 sm:px-8"
    >
      <div className="mb-10 flex flex-col justify-between gap-6 md:flex-row md:items-end">
        <div>
          <div className="font-mono-tech text-xs tracking-[0.28em] text-[#00F5A0] uppercase">
            CHAPTER 03 // LIVE INTERACTIVE ENGINE PLAYGROUND
          </div>
          <h2 className="mt-3 font-display text-4xl font-bold tracking-wide text-[#F4F7FB] uppercase sm:text-5xl">
            Test <span className="text-[#00F5A0]">VexDB</span> In Real Time
          </h2>
          <p className="mt-3 max-w-2xl text-slate-300">
            Runs 100% in your browser. Write key-value pairs to see live CRC32
            WAL frames &amp; SSTable flushes, kill the Raft leader to watch
            failover, or query the HNSW vector graph.
          </p>
        </div>

        {/* Spring-physics Tabs */}
        <div className="inline-flex rounded-full border border-white/10 bg-[#080D16]/90 p-1.5 backdrop-blur-md">
          {(
            [
              { id: "storage", label: "LSM + WAL", icon: Database },
              { id: "raft", label: "RAFT CHAOS", icon: Network },
              { id: "vector", label: "HNSW VECTOR", icon: Sparkles },
            ] as const
          ).map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`relative flex items-center gap-2 rounded-full px-4 py-2 font-display text-xs font-semibold tracking-[0.12em] transition ${
                  active ? "text-[#04060A]" : "text-slate-300 hover:text-white"
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="sandbox-tab-pill"
                    transition={{ type: "spring", stiffness: 380, damping: 30 }}
                    className="absolute inset-0 rounded-full bg-[#00F5A0]"
                  />
                )}
                <Icon className="relative z-10 h-3.5 w-3.5" />
                <span className="relative z-10">{tab.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* TAB 1: LSM + WAL SANDBOX */}
      {activeTab === "storage" && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Left: Interactive CLI */}
          <div className="glass-card glass-card-mint flex flex-col rounded-2xl p-5 lg:col-span-6">
            <div className="flex items-center justify-between border-b border-white/10 pb-3">
              <div className="flex items-center gap-2 font-mono-tech text-xs text-[#00F5A0]">
                <Terminal className="h-4 w-4" />
                vexdb-cli (interactive)
              </div>
              <span className="font-mono-tech text-[10px] text-slate-400">
                AUTO-FLUSH @ 4 KEYS
              </span>
            </div>

            <div className="my-4 h-56 space-y-1.5 overflow-y-auto rounded-xl bg-[#04060A]/90 p-4 font-mono-tech text-xs">
              {cliLog.map((line, i) => (
                <div
                  key={i}
                  className={
                    line.startsWith(">")
                      ? "text-[#00F5A0]"
                      : line.startsWith("⚡")
                        ? "text-[#FFB020]"
                        : "text-slate-300"
                  }
                >
                  {line}
                </div>
              ))}
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                executeCli(cmdInput);
              }}
              className="flex gap-2"
            >
              <input
                value={cmdInput}
                onChange={(e) => setCmdInput(e.target.value)}
                className="w-full rounded-xl border border-white/10 bg-[#04060A] px-3.5 py-2.5 font-mono-tech text-xs text-[#F4F7FB] focus:border-[#00F5A0]/50 focus:outline-none"
                placeholder='PUT key "value"'
              />
              <motion.button
                whileTap={{ scale: 0.96 }}
                type="submit"
                className="flex items-center gap-1.5 rounded-xl bg-[#00F5A0] px-4 py-2.5 font-display text-xs font-bold text-[#04060A] hover:bg-[#34ffc0]"
              >
                <Play className="h-3.5 w-3.5" />
                RUN
              </motion.button>
            </form>

            {/* Quick Presets */}
            <div className="mt-3 flex flex-wrap gap-2">
              {[
                'PUT user:42 "anikha"',
                'PUT model:vec "[0.91,0.14]"',
                "GET user:42",
                "GET missing:key",
                "DELETE user:42",
              ].map((preset) => (
                <button
                  key={preset}
                  onClick={() => {
                    setCmdInput(preset);
                    executeCli(preset);
                  }}
                  className="rounded-lg border border-white/10 bg-white/5 px-2.5 py-1 font-mono-tech text-[11px] text-slate-300 transition hover:border-[#00F5A0]/40 hover:text-[#00F5A0]"
                >
                  {preset}
                </button>
              ))}
            </div>
          </div>

          {/* Right: Live WAL + MemTable + SSTables */}
          <div className="flex flex-col gap-5 lg:col-span-6">
            <div className="glass-card rounded-2xl p-5">
              <div className="mb-3 flex items-center justify-between">
                <span className="font-mono-tech text-xs font-semibold text-[#00F5A0]">
                  APPEND-ONLY WAL (CRC32 BINARY FRAMES)
                </span>
                <span className="font-mono-tech text-[10px] text-slate-400">
                  internal/wal/wal.go
                </span>
              </div>
              <div className="space-y-1.5 font-mono-tech text-[11px]">
                {wal.slice(-4).map((entry) => (
                  <div
                    key={entry.seq}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-white/5 bg-[#04060A]/80 px-3 py-1.5"
                  >
                    <span className="text-[#FFB020]">{entry.crc}</span>
                    <span
                      className={
                        entry.op === "PUT"
                          ? "text-[#00F5A0]"
                          : "text-rose-400"
                      }
                    >
                      {entry.op}
                    </span>
                    <span className="text-slate-200">
                      {entry.key} = {entry.val}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="glass-card rounded-2xl p-4">
                <div className="mb-2 flex items-center justify-between font-mono-tech text-xs text-[#FFB020]">
                  <span>ACTIVE MEMTABLE</span>
                  <span>{Object.keys(memTable).length}/4</span>
                </div>
                <div className="space-y-1 font-mono-tech text-[11px]">
                  {Object.keys(memTable).length === 0 ? (
                    <div className="text-slate-500">
                      Flushed! Waiting for writes...
                    </div>
                  ) : (
                    Object.entries(memTable)
                      .sort()
                      .map(([k, v]) => (
                        <div
                          key={k}
                          className="flex justify-between rounded bg-white/5 px-2.5 py-1"
                        >
                          <span className="text-[#00F5A0]">{k}</span>
                          <span className="text-slate-300">{v}</span>
                        </div>
                      ))
                  )}
                </div>
              </div>

              <div className="glass-card rounded-2xl p-4">
                <div className="mb-2 flex items-center gap-1.5 font-mono-tech text-xs text-[#A855F7]">
                  <HardDrive className="h-3.5 w-3.5" />
                  ON-DISK SSTABLES
                </div>
                <div className="space-y-2 font-mono-tech text-[11px]">
                  {sstables.map((sst) => (
                    <div
                      key={sst.id}
                      className="rounded-lg border border-[#A855F7]/20 bg-[#04060A]/75 p-2"
                    >
                      <div className="flex justify-between text-[#F4F7FB]">
                        <span>{sst.id}</span>
                        <span className="text-[10px] text-[#A855F7]">
                          Bloom:{sst.bloomBits.slice(0, 6)}..
                        </span>
                      </div>
                      <div className="mt-1 truncate text-[10px] text-slate-400">
                        [{sst.keys.join(", ")}]
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: RAFT CHAOS SIMULATOR */}
      {activeTab === "raft" && (
        <div className="glass-card glass-card-amber rounded-2xl p-6 sm:p-8">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/10 pb-5">
            <div>
              <div className="flex items-center gap-2 font-mono-tech text-xs text-[#FFB020]">
                <Activity className="h-4 w-4" />
                TERM #{raftTerm} · COMMITTED LOG INDEX #{raftLogIndex}
              </div>
              <p className="mt-1.5 font-mono-tech text-xs text-slate-300 sm:text-sm">
                {raftStatusMsg}
              </p>
            </div>

            <div className="flex flex-wrap gap-3">
              <motion.button
                whileHover={{ scale: 1.04 }}
                whileTap={{ scale: 0.95 }}
                onClick={handleKillLeader}
                className="flex items-center gap-2 rounded-full bg-[#FFB020] px-5 py-2.5 font-display text-xs font-bold tracking-[0.12em] text-[#04060A] uppercase shadow-[0_0_24px_rgba(255,176,32,0.35)]"
              >
                <Flame className="h-4 w-4" />
                Kill Raft Leader
              </motion.button>
              <motion.button
                whileHover={{ scale: 1.04 }}
                whileTap={{ scale: 0.95 }}
                onClick={handleReviveAll}
                className="flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-4 py-2.5 font-display text-xs font-semibold tracking-[0.12em] text-[#F4F7FB] uppercase hover:border-[#00F5A0]/40 hover:text-[#00F5A0]"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Revive Cluster
              </motion.button>
            </div>
          </div>

          <div className="mt-8 grid grid-cols-1 gap-5 md:grid-cols-3">
            {raftNodes.map((node) => {
              const isLeader = node.role === "LEADER";
              const isDown = node.role === "DOWN";
              return (
                <motion.div
                  key={node.id}
                  layout
                  className={`rounded-2xl border p-6 transition ${
                    isLeader
                      ? "border-[#00F5A0]/50 bg-[#00F5A0]/10 shadow-[0_0_32px_rgba(0,245,160,0.14)]"
                      : isDown
                        ? "border-rose-500/40 bg-rose-950/20 opacity-70"
                        : "border-white/10 bg-[#04060A]/80"
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="font-display text-lg font-bold text-[#F4F7FB]">
                      {node.id}
                    </span>
                    <span
                      className={`inline-flex items-center gap-1.5 rounded-full px-3 py-0.5 font-mono-tech text-[10px] font-semibold ${
                        isLeader
                          ? "bg-[#00F5A0] text-[#04060A]"
                          : isDown
                            ? "bg-rose-500/20 text-rose-300"
                            : "bg-white/10 text-slate-300"
                      }`}
                    >
                      {isDown && <Skull className="h-3 w-3" />}
                      {node.role}
                    </span>
                  </div>
                  <div className="mt-5 space-y-2 font-mono-tech text-xs text-slate-300">
                    <div className="flex justify-between">
                      <span className="text-slate-500">Current Term</span>
                      <span>{node.term}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-500">Replicated Index</span>
                      <span className="text-[#00F5A0]">#{node.logIndex}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-500">Heartbeat</span>
                      <span>
                        {isDown ? "UNREACHABLE" : isLeader ? "BROADCASTING" : "50ms OK"}
                      </span>
                    </div>
                  </div>
                </motion.div>
              );
            })}
          </div>
        </div>
      )}

      {/* TAB 3: HNSW VECTOR EXPLORER */}
      {activeTab === "vector" && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="glass-card glass-card-violet rounded-2xl p-5 lg:col-span-7">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <span className="font-mono-tech text-xs text-[#A855F7]">
                CLICK ANYWHERE IN VECTOR SPACE TO RUN ANN SEARCH
              </span>
              <span className="font-mono-tech text-[10px] text-slate-400">
                COSINE SIMILARITY · TOP-3
              </span>
            </div>

            <svg
              viewBox="0 0 100 100"
              onClick={(e) => {
                const rect = e.currentTarget.getBoundingClientRect();
                const x = Math.round(((e.clientX - rect.left) / rect.width) * 100);
                const y = Math.round(((e.clientY - rect.top) / rect.height) * 100);
                setQueryPt({ x, y, name: `Custom Query [${(x / 100).toFixed(2)}, ${(y / 100).toFixed(2)}]` });
              }}
              className="h-72 w-full cursor-crosshair rounded-xl border border-white/10 bg-[#04060A]/90"
            >
              {/* Faint graph edges */}
              {VECTOR_CORPUS.map((a, i) =>
                VECTOR_CORPUS.slice(i + 1).map((b) =>
                  Math.hypot(a.x - b.x, a.y - b.y) < 34 ? (
                    <line
                      key={`${a.id}-${b.id}`}
                      x1={a.x}
                      y1={a.y}
                      x2={b.x}
                      y2={b.y}
                      stroke="rgba(168,85,247,0.22)"
                      strokeWidth="0.4"
                    />
                  ) : null
                )
              )}

              {/* Active query-to-neighbor beams */}
              {nearestNeighbors.map((nn) => (
                <line
                  key={`q-${nn.id}`}
                  x1={queryPt.x}
                  y1={queryPt.y}
                  x2={nn.x}
                  y2={nn.y}
                  stroke="#00F5A0"
                  strokeWidth="0.7"
                  strokeDasharray="2 1"
                />
              ))}

              {/* Corpus nodes */}
              {VECTOR_CORPUS.map((node) => {
                const isHit = nearestNeighbors.some((nn) => nn.id === node.id);
                return (
                  <g key={node.id}>
                    <circle
                      cx={node.x}
                      cy={node.y}
                      r={isHit ? 2.4 : 1.5}
                      fill={isHit ? "#00F5A0" : "#A855F7"}
                    />
                    <text
                      x={node.x + 2.8}
                      y={node.y + 1}
                      fontSize="2.8"
                      fill={isHit ? "#F4F7FB" : "#94A3B8"}
                      fontFamily="JetBrains Mono, monospace"
                    >
                      {node.label}
                    </text>
                  </g>
                );
              })}

              {/* Query Vector */}
              <circle
                cx={queryPt.x}
                cy={queryPt.y}
                r="2.8"
                fill="#FFB020"
                stroke="#F4F7FB"
                strokeWidth="0.6"
              />
            </svg>

            <div className="mt-3 flex flex-wrap gap-2">
              {[
                { name: "Storage & WAL", x: 24, y: 34 },
                { name: "Raft Consensus", x: 70, y: 32 },
                { name: "Vector Embeddings", x: 50, y: 78 },
              ].map((preset) => (
                <button
                  key={preset.name}
                  onClick={() => setQueryPt(preset)}
                  className="rounded-lg border border-white/10 bg-white/5 px-3 py-1 font-mono-tech text-[11px] text-slate-300 hover:border-[#A855F7]/50 hover:text-[#A855F7]"
                >
                  Query: {preset.name}
                </button>
              ))}
            </div>
          </div>

          <div className="glass-card rounded-2xl p-6 lg:col-span-5">
            <div className="font-mono-tech text-xs text-[#FFB020]">
              ACTIVE QUERY VECTOR
            </div>
            <div className="mt-1 font-display text-xl font-bold text-[#F4F7FB]">
              {queryPt.name}
            </div>
            <div className="mt-1 font-mono-tech text-xs text-slate-400">
              [{((queryPt.x / 100) * 1).toFixed(2)}, {((queryPt.y / 100) * 1).toFixed(2)}] · Latency: 1.4ms · Hops: 3
            </div>

            <div className="mt-6 space-y-3">
              {nearestNeighbors.map((nn, idx) => (
                <div
                  key={nn.id}
                  className="rounded-xl border border-[#00F5A0]/20 bg-[#04060A]/80 p-3.5"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-mono-tech text-xs font-semibold text-[#F4F7FB]">
                      #{idx + 1} {nn.label}
                    </span>
                    <span className="rounded-full bg-[#00F5A0]/15 px-2.5 py-0.5 font-mono-tech text-[11px] text-[#00F5A0]">
                      cos = {nn.similarity}
                    </span>
                  </div>
                  <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-white/10">
                    <div
                      className="h-full bg-gradient-to-r from-[#A855F7] to-[#00F5A0]"
                      style={{ width: `${Math.round(nn.similarity * 100)}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
