"use client";

import { useEffect, useId, useRef, useState } from "react";
import { createPortal } from "react-dom";
import gsap from "gsap";
import { CheckIcon, ChevronDownIcon } from "@/components/Icons";
import { prefersReducedMotion } from "@/lib/motion/prefersReducedMotion";

export interface SelectOption {
  value: string;
  label: string;
  hint?: string;
  dotColor?: string;
}

export default function SelectMenu({
  id,
  name,
  value,
  onChange,
  options,
  disabled = false,
  title,
  ariaLabel,
  size = "md",
  className = "",
}: {
  id?: string;
  name?: string;
  value: string;
  onChange: (value: string) => void;
  options: SelectOption[];
  disabled?: boolean;
  title?: string;
  ariaLabel?: string;
  size?: "sm" | "md";
  className?: string;
}) {
  const [open, setOpen] = useState(false);
  const [coords, setCoords] = useState<{ top: number; left: number; width: number; flipUp: boolean }>({
    top: 0,
    left: 0,
    width: 180,
    flipUp: false,
  });
  const triggerRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const listboxId = useId();

  const selected = options.find((o) => o.value === value) ?? options[0];

  function updatePosition() {
    const el = triggerRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const estimatedHeight = Math.min(options.length * 38 + 16, 260);
    const spaceBelow = window.innerHeight - rect.bottom;
    const flipUp = spaceBelow < estimatedHeight && rect.top > estimatedHeight;
    setCoords({
      top: flipUp ? rect.top - 6 : rect.bottom + 6,
      left: rect.left,
      width: Math.max(rect.width, 168),
      flipUp,
    });
  }

  function handleToggle() {
    if (disabled) return;
    if (!open) {
      updatePosition();
      setOpen(true);
    } else {
      setOpen(false);
    }
  }

  useEffect(() => {
    if (!open) return;

    function handlePointerDown(e: MouseEvent) {
      const target = e.target as Node;
      if (triggerRef.current?.contains(target) || menuRef.current?.contains(target)) {
        return;
      }
      setOpen(false);
    }

    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") {
        setOpen(false);
        triggerRef.current?.focus();
      }
    }

    function handleScrollOrResize() {
      updatePosition();
    }

    document.addEventListener("mousedown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    window.addEventListener("resize", handleScrollOrResize);
    window.addEventListener("scroll", handleScrollOrResize, true);
    return () => {
      document.removeEventListener("mousedown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
      window.removeEventListener("resize", handleScrollOrResize);
      window.removeEventListener("scroll", handleScrollOrResize, true);
    };
  });

  useEffect(() => {
    if (!open || prefersReducedMotion()) return;
    const yFrom = coords.flipUp ? 6 : -6;
    gsap.fromTo(menuRef.current, { opacity: 0, y: yFrom }, { opacity: 1, y: 0, duration: 0.15, ease: "power2.out" });
  }, [open, coords.flipUp]);

  const heightClasses =
    size === "sm"
      ? "h-9 px-3 text-xs rounded-lg"
      : "h-10 px-3.5 text-sm rounded-lg";

  return (
    <>
      {name && <input type="hidden" name={name} value={value} />}
      <button
        ref={triggerRef}
        id={id}
        type="button"
        role="combobox"
        aria-expanded={open}
        aria-controls={listboxId}
        aria-haspopup="listbox"
        aria-label={ariaLabel}
        disabled={disabled}
        title={title}
        onClick={handleToggle}
        className={`w-full inline-flex items-center justify-between gap-2 border transition-all text-left ${heightClasses} ${
          open
            ? "border-[var(--ta-brand)] bg-[var(--ta-surface)] ring-3 ring-[var(--ta-brand)]/15"
            : "border-[var(--ta-border-strong)] bg-[var(--ta-surface)] hover:border-[var(--ta-ink-muted)]"
        } ${
          disabled
            ? "opacity-60 bg-[var(--ta-surface-subtle)] cursor-not-allowed"
            : "cursor-pointer"
        } ${className}`}
      >
        <span className="flex items-center gap-2 min-w-0">
          {selected?.dotColor && (
            <span
              aria-hidden="true"
              className="h-2 w-2 rounded-full shrink-0"
              style={{ backgroundColor: selected.dotColor }}
            />
          )}
          <span className="truncate font-medium text-[var(--ta-ink)]">
            {selected?.label ?? ""}
          </span>
        </span>
        <ChevronDownIcon
          className={`h-4 w-4 shrink-0 text-[var(--ta-ink-muted)] transition-transform duration-150 ${
            open ? "rotate-180 text-[var(--ta-brand)]" : ""
          }`}
        />
      </button>

      {open &&
        typeof document !== "undefined" &&
        createPortal(
          <div
            ref={menuRef}
            id={listboxId}
            role="listbox"
            style={{
              position: "fixed",
              top: coords.top,
              left: coords.left,
              minWidth: coords.width,
              maxWidth: "min(320px, calc(100vw - 24px))",
              transform: coords.flipUp ? "translateY(-100%)" : undefined,
              zIndex: 9999,
            }}
            className="max-h-64 overflow-y-auto rounded-xl border border-[var(--ta-border)] bg-[var(--ta-surface)] p-1.5 shadow-[0_12px_32px_-8px_rgba(16,24,40,0.2)]"
          >
            {options.map((opt) => {
              const isSelected = opt.value === value;
              return (
                <button
                  key={opt.value}
                  type="button"
                  role="option"
                  aria-selected={isSelected}
                  onClick={() => {
                    onChange(opt.value);
                    setOpen(false);
                    triggerRef.current?.focus();
                  }}
                  className={`w-full flex items-center justify-between gap-2.5 rounded-lg px-2.5 py-2 text-left text-xs sm:text-sm transition-colors cursor-pointer ${
                    isSelected
                      ? "bg-[var(--ta-brand-wash)] text-[var(--ta-brand)] font-semibold"
                      : "text-[var(--ta-ink)] hover:bg-[var(--ta-surface-subtle)]"
                  }`}
                >
                  <span className="flex items-center gap-2 min-w-0">
                    {opt.dotColor && (
                      <span
                        aria-hidden="true"
                        className="h-2 w-2 rounded-full shrink-0"
                        style={{ backgroundColor: opt.dotColor }}
                      />
                    )}
                    <span className="min-w-0">
                      <span className="block truncate">{opt.label}</span>
                      {opt.hint && (
                        <span className="block text-[11px] font-normal text-[var(--ta-ink-muted)] truncate">
                          {opt.hint}
                        </span>
                      )}
                    </span>
                  </span>
                  {isSelected && <CheckIcon className="h-3.5 w-3.5 shrink-0 text-[var(--ta-brand)]" />}
                </button>
              );
            })}
          </div>,
          document.body
        )}
    </>
  );
}

