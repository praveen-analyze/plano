"use client";

import { useEffect, useRef } from "react";
import gsap from "gsap";
import { prefersReducedMotion } from "@/lib/motion/prefersReducedMotion";

export default function RevealText({ children, className, as = "span", delay = 0 }: {
  children: string; className?: string; as?: "span" | "h1" | "h2" | "h3"; delay?: number;
}) {
  const ref = useRef<HTMLElement>(null);
  const Tag = as as "span";

  useEffect(() => {
    const el = ref.current;
    if (!el || prefersReducedMotion()) return;
    const words = el.querySelectorAll<HTMLElement>(":scope > span > span");
    const tween = gsap.fromTo(words, { opacity: 0, yPercent: 100 }, {
      opacity: 1, yPercent: 0, duration: 0.6, delay, stagger: 0.045, ease: "power3.out",
    });
    return () => { tween.kill(); };
  }, [delay]);

  return (
    <Tag ref={ref as never} className={className}>
      {children.split(" ").map((word, i) => (
        <span key={i} style={{ display: "inline-block", overflow: "hidden", verticalAlign: "top" }}>
          <span style={{ display: "inline-block" }}>{word}{i < children.split(" ").length - 1 ? " " : ""}</span>
        </span>
      ))}
    </Tag>
  );
}
