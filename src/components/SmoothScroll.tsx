import React, { createContext, useContext, useEffect, useRef } from "react";
import Lenis from "lenis";
import { useLocation } from "react-router-dom";

interface SmoothScrollContextType {
  lenis: Lenis | null;
  scrollTo: (target: number | string | HTMLElement, options?: any) => void;
}

const SmoothScrollContext = createContext<SmoothScrollContextType>({
  lenis: null,
  scrollTo: () => {},
});

export const useSmoothScroll = () => useContext(SmoothScrollContext);

export function SmoothScroll({ children }: { children: React.ReactNode }) {
  const lenisRef = useRef<Lenis | null>(null);
  const location = useLocation();

  useEffect(() => {
    const isTouchOrReducedMotion =
      typeof window !== "undefined" &&
      (window.matchMedia("(pointer: coarse)").matches ||
        window.matchMedia("(prefers-reduced-motion: reduce)").matches);

    // On mobile/touch devices, native OS scroll is hardware-accelerated and far smoother on low-end phones
    if (isTouchOrReducedMotion) {
      return;
    }

    // Instantiate Lenis with weighted, silky smooth inertial scroll configuration on desktop
    const lenis = new Lenis({
      duration: 1.2,
      lerp: 0.085,
      easing: (t: number) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      orientation: "vertical",
      gestureOrientation: "vertical",
      smoothWheel: true,
      wheelMultiplier: 0.9,
      touchMultiplier: 1.2,
      infinite: false,
      autoRaf: false,
    });

    lenisRef.current = lenis;

    if (typeof window !== "undefined") {
      (window as any).lenis = lenis;
    }

    let animationFrameId: number;
    function onRaf(time: number) {
      lenis.raf(time);
      animationFrameId = requestAnimationFrame(onRaf);
    }
    animationFrameId = requestAnimationFrame(onRaf);

    return () => {
      cancelAnimationFrame(animationFrameId);
      lenis.destroy();
      lenisRef.current = null;
      if (typeof window !== "undefined") {
        delete (window as any).lenis;
      }
    };
  }, []);

  // When changing pages across any menu route, reset position to top
  useEffect(() => {
    if (lenisRef.current) {
      lenisRef.current.scrollTo(0, { immediate: true });
    } else if (typeof window !== "undefined") {
      window.scrollTo(0, 0);
    }
  }, [location.pathname]);

  const scrollTo = (target: number | string | HTMLElement, options?: any) => {
    if (lenisRef.current) {
      lenisRef.current.scrollTo(target, options);
    } else if (typeof target === "number" && typeof window !== "undefined") {
      window.scrollTo({ top: target, behavior: options?.immediate ? "auto" : "smooth" });
    }
  };

  return (
    <SmoothScrollContext.Provider value={{ lenis: lenisRef.current, scrollTo }}>
      {children}
    </SmoothScrollContext.Provider>
  );
}
