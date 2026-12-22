import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  Copy,
  Database,
  ExternalLink,
  FileCode2,
  Flame,
  Network,
  Search,
  Sparkles,
  Terminal,
  X,
} from "lucide-react";

interface CommandPaletteProps {
  open: boolean;
  onClose: () => void;
  onNavigate: (id: string) => void;
  onTriggerSandbox?: (action: "put" | "kill" | "vector") => void;
}

export function CommandPalette({
  open,
  onClose,
  onNavigate,
  onTriggerSandbox,
}: CommandPaletteProps) {
  const [query, setQuery] = useState("");
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        if (open) onClose();
      } else if (e.key === "Escape" && open) {
        onClose();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, onClose]);

  const actions = [
    {
      label: "Jump to Live Interactive Sandbox",
      hint: "CLI · WAL · Raft · HNSW",
      icon: Terminal,
      run: () => onNavigate("sandbox"),
    },
    {
      label: "Run Chaos Test: Kill Raft Leader",
      hint: "Sandbox Action",
      icon: Flame,
      run: () => {
        onNavigate("sandbox");
        onTriggerSandbox?.("kill");
      },
    },
    {
      label: "Run HNSW Vector Similarity Query",
      hint: "Sandbox Action",
      icon: Sparkles,
      run: () => {
        onNavigate("sandbox");
        onTriggerSandbox?.("vector");
      },
    },
    {
      label: "Inspect Storage Engine (LSM-Tree + WAL)",
      hint: "Chapter 01",
      icon: Database,
      run: () => onNavigate("storage"),
    },
    {
      label: "Inspect Distributed Raft Cluster",
      hint: "Chapter 02",
      icon: Network,
      run: () => onNavigate("raft"),
    },
    {
      label: "Copy git clone Command",
      hint: copied ? "Copied!" : "github.com/HashiraTokito/vexdb",
      icon: Copy,
      run: () => {
        navigator.clipboard?.writeText(
          "git clone https://github.com/HashiraTokito/vexdb.git"
        );
        setCopied(true);
        setTimeout(() => setCopied(false), 1500);
      },
    },
    {
      label: "Open Master Design Doc on GitHub",
      hint: "docs/design-doc.md",
      icon: FileCode2,
      run: () =>
        window.open(
          "https://github.com/HashiraTokito/vexdb/blob/main/docs/design-doc.md",
          "_blank"
        ),
    },
    {
      label: "Open VexDB GitHub Repository",
      hint: "HashiraTokito/vexdb",
      icon: ExternalLink,
      run: () =>
        window.open("https://github.com/HashiraTokito/vexdb", "_blank"),
    },
  ];

  const filtered = actions.filter(
    (a) =>
      a.label.toLowerCase().includes(query.toLowerCase()) ||
      a.hint.toLowerCase().includes(query.toLowerCase())
  );

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
          className="fixed inset-0 z-[90] flex items-start justify-center bg-black/70 px-4 pt-24 backdrop-blur-md"
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: -12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: -8 }}
            transition={{ type: "spring", stiffness: 360, damping: 30 }}
            onClick={(e) => e.stopPropagation()}
            className="glass-card glass-card-mint w-full max-w-xl overflow-hidden rounded-2xl"
          >
            <div className="flex items-center gap-3 border-b border-white/10 px-4 py-3.5">
              <Search className="h-4 w-4 text-[#00F5A0]" />
              <input
                autoFocus
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Type a command or jump to a VexDB subsystem..."
                className="w-full bg-transparent font-mono-tech text-sm text-[#F4F7FB] placeholder:text-slate-500 focus:outline-none"
              />
              <button
                onClick={onClose}
                className="rounded-md p-1 text-slate-400 hover:bg-white/5 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="max-h-80 overflow-y-auto p-2">
              {filtered.map((item) => {
                const Icon = item.icon;
                return (
                  <button
                    key={item.label}
                    onClick={() => {
                      item.run();
                      if (!item.label.includes("Copy")) onClose();
                    }}
                    className="flex w-full items-center justify-between rounded-xl px-3.5 py-2.5 text-left transition hover:bg-[#00F5A0]/10"
                  >
                    <div className="flex items-center gap-3">
                      <Icon className="h-4 w-4 text-[#00F5A0]" />
                      <span className="text-sm font-medium text-[#F4F7FB]">
                        {item.label}
                      </span>
                    </div>
                    <span className="font-mono-tech text-[11px] text-slate-400">
                      {item.hint}
                    </span>
                  </button>
                );
              })}
              {filtered.length === 0 && (
                <div className="py-8 text-center font-mono-tech text-xs text-slate-500">
                  No matching VexDB command found.
                </div>
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
