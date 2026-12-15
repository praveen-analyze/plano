"use client";

import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";
import gsap from "gsap";
import { prefersReducedMotion } from "@/lib/motion/prefersReducedMotion";
import { PlanoMark } from "@/components/Icons";

// Circular wipe between screens, mirroring the reference reel: a dark-green
// circle sweeps in from the left edge (logo flashing at centre), then fades
// away to reveal the destination page. Pointer-events always off.
export default function PageTransition() {
  const pathname = usePathname();
  const circleRef = useRef<HTMLDivElement>(null);
  const logoRef = useRef<HTMLDivElement>(null);
  const tweenRef = useRef<gsap.core.Timeline | null>(null);

  useEffect(() => {
    const circle = circleRef.current;
    const logo = logoRef.current;
    if (!circle || !logo || prefersReducedMotion()) return;

    tweenRef.current?.kill();
    gsap.set(logo, { opacity: 0, scale: 0.85 });
    const tl = gsap.timeline();
    tl.fromTo(
      circle,
      { scale: 0, opacity: 1 },
      { scale: 3.2, duration: 0.38, ease: "power3.inOut" }
    )
      .to(logo, { opacity: 1, scale: 1, duration: 0.15, ease: "power2.out" }, "-=0.12")
      .to(logo, { opacity: 0, duration: 0.15, ease: "power1.in" }, "+=0.04")
      .to(circle, { opacity: 0, duration: 0.3, ease: "power2.out" }, "<")
      .set(circle, { opacity: 0, scale: 0 });
    tweenRef.current = tl;
    return () => {
      tl.kill();
    };
  }, [pathname]);

  return (
    <div aria-hidden="true" className="pointer-events-none fixed inset-0 z-[60] overflow-hidden">
      <div
        ref={circleRef}
        className="absolute left-0 top-1/2 h-[130vmax] w-[130vmax] -translate-x-1/2 -translate-y-1/2 rounded-full opacity-0"
        style={{
          background:
            "radial-gradient(circle at 35% 35%, #14503e 0%, #0a2e25 62%, #07231b 100%)",
        }}
      />
      <div
        ref={logoRef}
        className="absolute inset-0 flex items-center justify-center opacity-0"
      >
        <PlanoMark tone="on-dark" className="h-16 w-16 drop-shadow-[0_0_24px_rgba(143,245,200,0.45)]" />
      </div>
    </div>
  );
}
