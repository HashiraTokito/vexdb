import { useCallback, useEffect, useRef, useState } from "react";
import Lenis from "lenis";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { VexScene3D } from "./components/VexScene3D";
import { Preloader } from "./components/Preloader";
import { Navbar } from "./components/Navbar";
import { CommandPalette } from "./components/CommandPalette";
import { ShowcaseChapters } from "./components/ShowcaseChapters";
import { VexSandbox } from "./components/VexSandbox";
import { MetricsAndFooter } from "./components/MetricsAndFooter";

gsap.registerPlugin(ScrollTrigger);

export function App() {
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [ready, setReady] = useState(false);
  const [sandboxTrigger, setSandboxTrigger] = useState<{
    type: "put" | "kill" | "vector";
    nonce: number;
  } | null>(null);
  const lenisRef = useRef<Lenis | null>(null);

  useEffect(() => {
    const lenis = new Lenis({
      duration: 1.15,
      easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      smoothWheel: true,
    });
    lenisRef.current = lenis;

    lenis.on("scroll", ScrollTrigger.update);

    const raf = (time: number) => {
      lenis.raf(time * 1000);
    };
    gsap.ticker.add(raf);
    gsap.ticker.lagSmoothing(0);

    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setPaletteOpen((prev) => !prev);
      }
    };
    window.addEventListener("keydown", onKeyDown);

    return () => {
      window.removeEventListener("keydown", onKeyDown);
      gsap.ticker.remove(raf);
      lenis.destroy();
    };
  }, []);

  const handleNavigate = useCallback((id: string) => {
    const el = document.getElementById(id);
    if (!el) return;
    if (lenisRef.current) {
      lenisRef.current.scrollTo(el, { offset: -20 });
    } else {
      el.scrollIntoView({ behavior: "smooth" });
    }
  }, []);

  const handleTriggerSandbox = useCallback((type: "put" | "kill" | "vector") => {
    setSandboxTrigger({ type, nonce: Date.now() });
  }, []);

  return (
    <div className="bg-grid-pattern relative min-h-screen bg-[#04060A] text-[#F4F7FB]">
      <Preloader onComplete={() => setReady(true)} />
      <VexScene3D />

      <Navbar
        onOpenPalette={() => setPaletteOpen(true)}
        onNavigate={handleNavigate}
      />

      <CommandPalette
        open={paletteOpen}
        onClose={() => setPaletteOpen(false)}
        onNavigate={handleNavigate}
        onTriggerSandbox={handleTriggerSandbox}
      />

      <main
        className={`relative z-10 transition-opacity duration-500 ${
          ready ? "opacity-100" : "opacity-90"
        }`}
      >
        <ShowcaseChapters onNavigate={handleNavigate} />
        <VexSandbox externalTrigger={sandboxTrigger} />
        <MetricsAndFooter onNavigate={handleNavigate} />
      </main>
    </div>
  );
}

export default App;
