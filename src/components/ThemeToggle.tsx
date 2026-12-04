"use client";

import { useRef, useSyncExternalStore } from "react";
import gsap from "gsap";
import { MoonIcon, SunIcon } from "@/components/Icons";
import { prefersReducedMotion } from "@/lib/motion/prefersReducedMotion";

const THEME_EVENT = "plano-theme-change";

function subscribe(callback: () => void) {
  window.addEventListener(THEME_EVENT, callback);
  window.addEventListener("storage", callback);
  return () => {
    window.removeEventListener(THEME_EVENT, callback);
    window.removeEventListener("storage", callback);
  };
}

function getSnapshot() {
  return document.documentElement.classList.contains("dark");
}

function getServerSnapshot() {
  return false;
}

export default function ThemeToggle() {
  const dark = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
  const iconRef = useRef<HTMLSpanElement>(null);

  function toggleTheme() {
    const next = !dark;
    const icon = iconRef.current;
    if (icon && !prefersReducedMotion()) {
      gsap.timeline()
        .to(icon, { opacity: 0, rotate: -90, scale: 0.6, duration: 0.15, ease: "power1.in" })
        .call(() => {
          document.documentElement.classList.toggle("dark", next);
          try {
            localStorage.setItem("plano-theme", next ? "dark" : "light");
          } catch {
            // Ignore storage failures in restricted contexts
          }
          window.dispatchEvent(new Event(THEME_EVENT));
        })
        .fromTo(icon, { opacity: 0, rotate: 90, scale: 0.6 }, { opacity: 1, rotate: 0, scale: 1, duration: 0.2, ease: "power2.out" });
      return;
    }
    document.documentElement.classList.toggle("dark", next);
    try {
      localStorage.setItem("plano-theme", next ? "dark" : "light");
    } catch {
      // Ignore storage failures in restricted contexts
    }
    window.dispatchEvent(new Event(THEME_EVENT));
  }

  return (
    <button
      type="button"
      onClick={toggleTheme}
      aria-label={dark ? "Switch to light mode" : "Switch to dark mode"}
      title={dark ? "Switch to light mode" : "Switch to dark mode"}
      className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-[var(--ta-border)] bg-[var(--ta-surface)] text-[var(--ta-ink-secondary)] hover:bg-[var(--ta-surface-subtle)] hover:text-[var(--ta-ink)] transition-colors cursor-pointer"
    >
      <span ref={iconRef} className="inline-flex">
        {dark ? <SunIcon className="h-4 w-4" /> : <MoonIcon className="h-4 w-4" />}
      </span>
    </button>
  );
}
