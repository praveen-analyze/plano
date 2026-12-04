"use client";

import { useEffect, useRef } from "react";
import gsap from "gsap";
import { prefersReducedMotion } from "@/lib/motion/prefersReducedMotion";

export default function CountUp({ value, className }: { value: number; className?: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  const prev = useRef(0);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (prefersReducedMotion()) {
      el.textContent = String(value);
      prev.current = value;
      return;
    }
    const obj = { val: prev.current };
    const tween = gsap.to(obj, {
      val: value, duration: 0.6, ease: "power2.out",
      onUpdate: () => { el.textContent = String(Math.round(obj.val)); },
    });
    prev.current = value;
    return () => { tween.kill(); };
  }, [value]);

  return <span ref={ref} className={className}>0</span>;
}
