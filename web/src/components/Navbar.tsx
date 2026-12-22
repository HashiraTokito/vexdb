import { useEffect, useState } from "react";
import { Command, Github, Terminal } from "lucide-react";
import { motion } from "framer-motion";

interface NavbarProps {
  onOpenPalette: () => void;
  onNavigate: (id: string) => void;
}

const NAV_ITEMS = [
  { id: "storage", label: "STORAGE" },
  { id: "raft", label: "RAFT" },
  { id: "sandbox", label: "SANDBOX" },
  { id: "benchmarks", label: "METRICS" },
];

export function Navbar({ onOpenPalette, onNavigate }: NavbarProps) {
  const [scrollPct, setScrollPct] = useState(0);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => {
      const max = Math.max(
        document.documentElement.scrollHeight - window.innerHeight,
        1
      );
      setScrollPct(Math.min(100, (window.scrollY / max) * 100));
      setScrolled(window.scrollY > 40);
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <header className="fixed inset-x-0 top-0 z-50">
      {/* Scrubbed scroll progress hairline */}
      <div className="h-[2px] w-full bg-white/5">
        <div
          className="h-full bg-gradient-to-r from-[#00F5A0] via-[#FFB020] to-[#A855F7] transition-[width] duration-75"
          style={{ width: `${scrollPct}%` }}
        />
      </div>

      <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-4 sm:px-8">
        {/* Brand mark */}
        <motion.button
          whileHover={{ scale: 1.03 }}
          whileTap={{ scale: 0.97 }}
          onClick={() => onNavigate("hero")}
          className="flex items-center gap-2.5 text-left"
        >
          <span className="flex h-9 w-9 items-center justify-center rounded-lg border border-[#00F5A0]/40 bg-[#00F5A0]/10 font-display text-sm font-bold text-[#00F5A0] shadow-[0_0_20px_rgba(0,245,160,0.2)]">
            VX
          </span>
          <div>
            <div className="font-display text-base font-semibold tracking-[0.18em] text-[#F4F7FB]">
              VEXDB
            </div>
            <div className="font-mono-tech text-[9px] tracking-[0.22em] text-slate-400">
              HYBRID ENGINE v0.1
            </div>
          </div>
        </motion.button>

        {/* EDL-inspired central dark-glass pill navigation */}
        <nav
          className={`hidden items-center gap-1 rounded-full border px-2 py-1.5 transition-all duration-300 md:flex ${
            scrolled
              ? "border-white/12 bg-[#070B12]/85 shadow-[0_12px_36px_rgba(0,0,0,0.6)] backdrop-blur-xl"
              : "border-white/10 bg-[#070B12]/55 backdrop-blur-md"
          }`}
        >
          {NAV_ITEMS.map((item, idx) => (
            <div key={item.id} className="flex items-center">
              <button
                onClick={() => onNavigate(item.id)}
                className="rounded-full px-3.5 py-1.5 font-display text-xs font-medium tracking-[0.18em] text-slate-300 transition-colors hover:bg-white/5 hover:text-[#00F5A0]"
              >
                {item.label}
              </button>
              {idx < NAV_ITEMS.length - 1 && (
                <span className="h-3 w-[1px] bg-white/10" />
              )}
            </div>
          ))}
        </nav>

        {/* Right actions: Cmd+K + GitHub */}
        <div className="flex items-center gap-2.5">
          <motion.button
            whileHover={{ scale: 1.03 }}
            whileTap={{ scale: 0.96 }}
            onClick={onOpenPalette}
            className="flex items-center gap-2 rounded-full border border-white/12 bg-[#0B101A]/80 px-3 py-1.5 font-mono-tech text-xs text-slate-300 backdrop-blur-md transition hover:border-[#00F5A0]/40 hover:text-[#00F5A0]"
            title="Open Command Palette (Ctrl+K / Cmd+K)"
          >
            <Command className="h-3.5 w-3.5 text-[#00F5A0]" />
            <span className="hidden sm:inline">CMD+K</span>
          </motion.button>

          <motion.button
            whileHover={{ scale: 1.04 }}
            whileTap={{ scale: 0.96 }}
            onClick={() => onNavigate("sandbox")}
            className="hidden items-center gap-1.5 rounded-full border border-[#00F5A0]/40 bg-[#00F5A0]/15 px-3.5 py-1.5 font-display text-xs font-semibold tracking-[0.14em] text-[#00F5A0] transition hover:bg-[#00F5A0]/25 sm:flex"
          >
            <Terminal className="h-3.5 w-3.5" />
            TRY LIVE
          </motion.button>

          <motion.a
            whileHover={{ scale: 1.04 }}
            whileTap={{ scale: 0.96 }}
            href="https://github.com/HashiraTokito/vexdb"
            target="_blank"
            rel="noreferrer"
            className="flex items-center gap-1.5 rounded-full bg-[#F4F7FB] px-3.5 py-1.5 font-display text-xs font-semibold tracking-[0.12em] text-[#04060A] transition hover:bg-[#00F5A0]"
          >
            <Github className="h-3.5 w-3.5" />
            <span>GITHUB</span>
          </motion.a>
        </div>
      </div>
    </header>
  );
}
