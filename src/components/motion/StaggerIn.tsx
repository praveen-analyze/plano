"use client";

import { useEffect, useRef, type ReactNode } from "react";
import gsap from "gsap";
import { prefersReducedMotion } from "@/lib/motion/prefersReducedMotion";

export default function StaggerIn({
  children,
  className,
  replayKey,
}: {
  children: ReactNode;
  className?: string;
  replayKey?: string | number;
}) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el || !el.children.length || prefersReducedMotion()) return;
    const tween = gsap.fromTo(
      el.children,
      { opacity: 0, y: 12 },
      {
        opacity: 1,
        y: 0,
        stagger: 0.04,
        duration: 0.35,
        ease: "power3.out",
        clearProps: "transform,opacity",
      }
    );
    return () => {
      tween.kill();
    };
  }, [replayKey]);

  return (
    <div ref={ref} className={className}>
      {children}
    </div>
  );
}
