"use client";

import { useEffect, useRef, type ReactNode } from "react";
import gsap from "gsap";
import { prefersReducedMotion } from "@/lib/motion/prefersReducedMotion";

export default function MagneticButton({ children, className, strength = 10 }: {
  children: ReactNode; className?: string; strength?: number;
}) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el || prefersReducedMotion()) return;
    function onMove(e: PointerEvent) {
      const rect = el!.getBoundingClientRect();
      const x = ((e.clientX - rect.left) / rect.width - 0.5) * strength;
      const y = ((e.clientY - rect.top) / rect.height - 0.5) * strength;
      gsap.to(el, { x, y, duration: 0.3, ease: "power2.out" });
    }
    function onLeave() {
      gsap.to(el, { x: 0, y: 0, duration: 0.4, ease: "power3.out" });
    }
    el.addEventListener("pointermove", onMove);
    el.addEventListener("pointerleave", onLeave);
    return () => {
      el.removeEventListener("pointermove", onMove);
      el.removeEventListener("pointerleave", onLeave);
    };
  }, [strength]);

  return <div ref={ref} className={className}>{children}</div>;
}
