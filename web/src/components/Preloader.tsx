import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";

interface PreloaderProps {
  onComplete: () => void;
}

export function Preloader({ onComplete }: PreloaderProps) {
  const [count, setCount] = useState(0);
  const [visible, setVisible] = useState(true);

  useEffect(() => {
    const start = performance.now();
    const duration = 1250;
    let frame = 0;

    const tick = (now: number) => {
      const progress = Math.min((now - start) / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      setCount(Math.round(eased * 100));

      if (progress < 1) {
        frame = requestAnimationFrame(tick);
      } else {
        setTimeout(() => {
          setVisible(false);
          onComplete();
        }, 220);
      }
    };

    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [onComplete]);

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          initial={{ opacity: 1 }}
          exit={{ opacity: 0, y: -24 }}
          transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
          className="fixed inset-0 z-[100] flex flex-col items-center justify-center bg-[#04060A] px-6"
        >
          <div className="w-full max-w-md text-center">
            <div className="font-mono-tech text-xs tracking-[0.35em] text-[#00F5A0]/80 uppercase">
              VEXDB // ENGINE BOOTSTRAP
            </div>

            <div className="mt-4 font-display text-7xl font-semibold tracking-tight text-[#F4F7FB] sm:text-8xl">
              {String(count).padStart(3, "0")}
            </div>

            <div className="mt-6 h-[1px] w-full overflow-hidden bg-white/10">
              <motion.div
                className="h-full bg-gradient-to-r from-[#00F5A0] via-[#FFB020] to-[#A855F7]"
                style={{ width: `${count}%` }}
              />
            </div>

            <div className="mt-4 flex items-center justify-between font-mono-tech text-[10px] tracking-[0.25em] text-slate-400 uppercase">
              <span>LSM-TREE · WAL</span>
              <span>RAFT QUORUM</span>
              <span>HNSW VECTOR</span>
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
