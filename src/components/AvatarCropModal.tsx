/* eslint-disable @next/next/no-img-element */
"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { CloseIcon } from "@/components/Icons";

const CROP_DIAMETER = 240;
const OUTPUT_SIZE = 256;

function clamp(val: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, val));
}

function CropModalBody({
  src,
  isSaving,
  onCancel,
  onSave,
}: {
  src: string;
  isSaving: boolean;
  onCancel: () => void;
  onSave: (croppedDataUrl: string) => void;
}) {
  const imgRef = useRef<HTMLImageElement>(null);
  const dragRef = useRef<{
    startX: number;
    startY: number;
    originX: number;
    originY: number;
  } | null>(null);

  const [naturalSize, setNaturalSize] = useState<{ w: number; h: number } | null>(null);
  const [zoom, setZoom] = useState(1);
  const [offset, setOffset] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [dragging, setDragging] = useState(false);

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape" && !isSaving) onCancel();
    }
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [isSaving, onCancel]);

  const baseScale = naturalSize
    ? Math.max(CROP_DIAMETER / naturalSize.w, CROP_DIAMETER / naturalSize.h)
    : 1;
  const drawW = naturalSize ? naturalSize.w * baseScale * zoom : CROP_DIAMETER;
  const drawH = naturalSize ? naturalSize.h * baseScale * zoom : CROP_DIAMETER;
  const maxOffsetX = Math.max(0, (drawW - CROP_DIAMETER) / 2);
  const maxOffsetY = Math.max(0, (drawH - CROP_DIAMETER) / 2);

  function updateZoom(nextZoomRaw: number) {
    const nextZoom = clamp(Math.round(nextZoomRaw * 100) / 100, 1, 3);
    setZoom(nextZoom);
    if (naturalSize) {
      const nextW = naturalSize.w * baseScale * nextZoom;
      const nextH = naturalSize.h * baseScale * nextZoom;
      const nextMaxX = Math.max(0, (nextW - CROP_DIAMETER) / 2);
      const nextMaxY = Math.max(0, (nextH - CROP_DIAMETER) / 2);
      setOffset((prev) => ({
        x: clamp(prev.x, -nextMaxX, nextMaxX),
        y: clamp(prev.y, -nextMaxY, nextMaxY),
      }));
    }
  }

  function handlePointerDown(e: React.PointerEvent<HTMLDivElement>) {
    if (!naturalSize) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    setDragging(true);
    dragRef.current = {
      startX: e.clientX,
      startY: e.clientY,
      originX: offset.x,
      originY: offset.y,
    };
  }

  function handlePointerMove(e: React.PointerEvent<HTMLDivElement>) {
    if (!dragRef.current) return;
    const dx = e.clientX - dragRef.current.startX;
    const dy = e.clientY - dragRef.current.startY;
    setOffset({
      x: clamp(dragRef.current.originX + dx, -maxOffsetX, maxOffsetX),
      y: clamp(dragRef.current.originY + dy, -maxOffsetY, maxOffsetY),
    });
  }

  function handlePointerUp() {
    dragRef.current = null;
    setDragging(false);
  }

  function handleWheel(e: React.WheelEvent<HTMLDivElement>) {
    e.preventDefault();
    const delta = e.deltaY < 0 ? 0.1 : -0.1;
    updateZoom(zoom + delta);
  }

  function handleSaveCrop() {
    const imgEl = imgRef.current;
    if (!imgEl || !naturalSize) return;
    const canvas = document.createElement("canvas");
    canvas.width = OUTPUT_SIZE;
    canvas.height = OUTPUT_SIZE;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const ratio = OUTPUT_SIZE / CROP_DIAMETER;
    const destW = drawW * ratio;
    const destH = drawH * ratio;
    const destX = (OUTPUT_SIZE - destW) / 2 + offset.x * ratio;
    const destY = (OUTPUT_SIZE - destH) / 2 + offset.y * ratio;

    ctx.drawImage(imgEl, destX, destY, destW, destH);
    const webp = canvas.toDataURL("image/webp", 0.88);
    if (webp.startsWith("data:image/webp")) {
      onSave(webp);
      return;
    }
    onSave(canvas.toDataURL("image/jpeg", 0.88));
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="crop-avatar-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#101828]/55 backdrop-blur-[2px]"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget && !isSaving) onCancel();
      }}
    >
      <div className="ta-card w-full max-w-md p-5 sm:p-6 space-y-5 shadow-2xl">
        <div className="flex items-start justify-between gap-3 pb-3 border-b border-[var(--ta-border-subtle)]">
          <div>
            <h3 id="crop-avatar-title" className="text-base font-semibold text-[var(--ta-ink)]">
              Adjust Profile Picture
            </h3>
            <p className="text-xs text-[var(--ta-ink-muted)] mt-0.5">
              Drag to reposition and adjust zoom inside the circle.
            </p>
          </div>
          <button
            type="button"
            disabled={isSaving}
            onClick={onCancel}
            aria-label="Close photo editor"
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-[var(--ta-ink-muted)] hover:bg-[var(--ta-surface-subtle)] hover:text-[var(--ta-ink)] cursor-pointer disabled:opacity-50"
          >
            <CloseIcon className="h-4 w-4" />
          </button>
        </div>

        {/* Interactive Drag & Zoom Stage */}
        <div
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
          onWheel={handleWheel}
          className={`relative mx-auto h-[272px] w-full max-w-[320px] rounded-2xl border border-[var(--ta-border)] bg-[var(--ta-canvas)] overflow-hidden select-none touch-none ${
            dragging ? "cursor-grabbing" : "cursor-grab"
          }`}
        >
          <img
            ref={imgRef}
            src={src}
            alt="Profile crop preview"
            draggable={false}
            onLoad={(e) => {
              const target = e.currentTarget;
              if (target.naturalWidth > 0 && target.naturalHeight > 0) {
                setNaturalSize({ w: target.naturalWidth, h: target.naturalHeight });
                setZoom(1);
                setOffset({ x: 0, y: 0 });
              }
            }}
            style={{
              position: "absolute",
              left: "50%",
              top: "50%",
              width: `${drawW}px`,
              height: `${drawH}px`,
              maxWidth: "none",
              transform: `translate(calc(-50% + ${offset.x}px), calc(-50% + ${offset.y}px))`,
            }}
          />

          {/* Circular Crop Cutout Mask */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 rounded-full ring-2 ring-white/90 shadow-[0_0_0_9999px_rgba(16,24,40,0.52)]"
            style={{ width: `${CROP_DIAMETER}px`, height: `${CROP_DIAMETER}px` }}
          />
        </div>

        {/* Zoom Slider & Reset */}
        <div className="space-y-2">
          <div className="flex items-center justify-between text-xs">
            <span className="font-medium text-[var(--ta-ink-secondary)]">
              Zoom <span className="font-mono text-[var(--ta-ink-muted)] ml-1">{zoom.toFixed(1)}x</span>
            </span>
            <button
              type="button"
              onClick={() => {
                setZoom(1);
                setOffset({ x: 0, y: 0 });
              }}
              className="text-xs font-medium text-[var(--ta-brand)] hover:underline cursor-pointer"
            >
              Reset position
            </button>
          </div>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              aria-label="Zoom out"
              onClick={() => updateZoom(zoom - 0.15)}
              className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[var(--ta-border)] bg-[var(--ta-surface)] text-sm font-semibold text-[var(--ta-ink-secondary)] hover:bg-[var(--ta-surface-subtle)] cursor-pointer"
            >
              -
            </button>
            <input
              type="range"
              aria-label="Zoom level"
              min={1}
              max={3}
              step={0.05}
              value={zoom}
              onChange={(e) => updateZoom(Number(e.target.value))}
              className="flex-1 accent-[var(--ta-brand)] cursor-pointer"
            />
            <button
              type="button"
              aria-label="Zoom in"
              onClick={() => updateZoom(zoom + 0.15)}
              className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[var(--ta-border)] bg-[var(--ta-surface)] text-sm font-semibold text-[var(--ta-ink-secondary)] hover:bg-[var(--ta-surface-subtle)] cursor-pointer"
            >
              +
            </button>
          </div>
        </div>

        <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-[var(--ta-border-subtle)]">
          <button
            type="button"
            disabled={isSaving}
            onClick={onCancel}
            className="rounded-lg border border-[var(--ta-border)] bg-[var(--ta-surface)] px-4 py-2 text-xs font-medium text-[var(--ta-ink-secondary)] hover:bg-[var(--ta-surface-subtle)] cursor-pointer disabled:opacity-50"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={isSaving || !naturalSize}
            onClick={handleSaveCrop}
            className="rounded-lg bg-[var(--ta-brand)] px-4 py-2 text-xs font-medium text-white hover:bg-[var(--ta-brand-hover)] disabled:opacity-50 cursor-pointer"
          >
            {isSaving ? "Saving..." : "Save Photo"}
          </button>
        </div>
      </div>
    </div>
  );
}

export default function AvatarCropModal({
  src,
  isSaving,
  onCancel,
  onSave,
}: {
  src: string | null;
  isSaving: boolean;
  onCancel: () => void;
  onSave: (croppedDataUrl: string) => void;
}) {
  if (!src || typeof document === "undefined") return null;

  return createPortal(
    <CropModalBody src={src} isSaving={isSaving} onCancel={onCancel} onSave={onSave} />,
    document.body
  );
}

