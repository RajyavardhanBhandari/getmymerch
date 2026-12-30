"use client";

import { useLayoutEffect, useRef, useState } from "react";
import type { Product, Side } from "@/lib/catalog";
import { boundsOf, keepInside, type Layer } from "@/lib/design";
import { ProductPreview, areaTransform } from "../ProductPreview";

type Mode = "move" | "size" | "turn";
type Drag = { mode: Mode; start: Layer; px: number; py: number; pointer: number };


/** The product with its artwork, plus direct drag, resize and rotate. */
export function Stage({ product, colour, side, layers, selected, zoom, onSelect, onLive, onDone, onKey, nameOf }: {
  product: Product;
  colour: string;
  side: Side;
  layers: Layer[];
  selected: Layer | undefined;
  zoom: boolean;
  onSelect: (id: string | null) => void;
  /** While dragging: show the change without adding an undo step. */
  onLive: (layer: Layer) => void;
  onDone: () => void;
  onKey: (e: React.KeyboardEvent, layer: Layer) => void;
  nameOf: (layer: Layer) => string;
}) {
  const area = product.areas[side]!;
  // Millimetres. A pen or badge needs a finer grip than a T-shirt.
  const SNAP = Math.min(4, area.w * 0.03);
  const least = Math.min(8, area.h * 0.3);
  const group = useRef<SVGGElement>(null);
  const drag = useRef<Drag | null>(null);
  const [active, setActive] = useState<Mode | null>(null);
  const [mmPerPx, setMmPerPx] = useState(0.8);

  const pad = Math.max(40, Math.min(area.w, area.h) * area.scale * 0.15);
  const viewBox = zoom
    ? `${area.cx - (area.w * area.scale) / 2 - pad} ${area.top - pad} ${area.w * area.scale + pad * 2} ${area.h * area.scale + pad * 2}`
    : undefined;

  useLayoutEffect(() => {
    const svg = group.current?.ownerSVGElement;
    if (!svg) return;
    const measure = () => {
      const m = group.current?.getScreenCTM();
      if (m?.a) setMmPerPx(1 / m.a);
    };
    const watcher = new ResizeObserver(measure);
    watcher.observe(svg);
    measure();
    return () => watcher.disconnect();
  }, [viewBox, side]);

  const toMm = (e: React.PointerEvent) => {
    const m = group.current!.getScreenCTM()!.inverse();
    const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(m);
    return { px: p.x, py: p.y };
  };

  const begin = (e: React.PointerEvent, mode: Mode, layer: Layer) => {
    if (e.button !== 0) return;
    e.stopPropagation();
    onSelect(layer.id);
    drag.current = { mode, start: layer, ...toMm(e), pointer: e.pointerId };
    setActive(mode);
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const move = (e: React.PointerEvent) => {
    const d = drag.current;
    if (!d || d.pointer !== e.pointerId) return;
    const { px, py } = toMm(e);
    const s = d.start;
    if (d.mode === "move") {
      let x = s.x + px - d.px;
      let y = s.y + py - d.py;
      if (Math.abs(x - area.w / 2) < SNAP) x = area.w / 2;
      if (Math.abs(y - area.h / 2) < SNAP) y = area.h / 2;
      onLive(keepInside({ ...s, x, y }, area));
    } else if (d.mode === "size") {
      const ratio = Math.hypot(px - s.x, py - s.y) / Math.max(1, Math.hypot(d.px - s.x, d.py - s.y));
      const k = Math.max(ratio, least / Math.max(s.w, s.h));
      onLive(keepInside({ ...s, w: s.w * k, h: s.h * k }, area));
    } else {
      let angle = (Math.atan2(py - s.y, px - s.x) * 180) / Math.PI + 90;
      const quarter = Math.round(angle / 90) * 90;
      if (Math.abs(angle - quarter) < 4) angle = quarter;
      onLive(keepInside({ ...s, rotation: Math.round(((angle + 540) % 360) - 180) }, area));
    }
  };

  const end = (e: React.PointerEvent) => {
    if (drag.current?.pointer !== e.pointerId) return;
    drag.current = null;
    setActive(null);
    onDone();
  };

  const handlers = { onPointerMove: move, onPointerUp: end, onPointerCancel: end };
  const r = 9 * mmPerPx;
  const hit = 22 * mmPerPx;
  const line = { fill: "none", vectorEffect: "non-scaling-stroke" as const };
  const centredX = selected && Math.abs(selected.x - area.w / 2) < 0.1;
  const centredY = selected && Math.abs(selected.y - area.h / 2) < 0.1;

  const overlay = (
    <g transform={areaTransform(area)} ref={group}>
      <rect width={area.w} height={area.h} rx={area.round ? area.w / 2 : 0} {...line} stroke="#fff" strokeOpacity=".9" strokeWidth="3" pointerEvents="none" />
      <rect width={area.w} height={area.h} rx={area.round ? area.w / 2 : 0} {...line} stroke="#2563EB" strokeWidth="1.5" strokeDasharray="6 5" pointerEvents="none" />
      {active === "move" && centredX && <path d={`M${area.w / 2} 0V${area.h}`} {...line} stroke="#FF6B35" strokeWidth="2" />}
      {active === "move" && centredY && <path d={`M0 ${area.h / 2}H${area.w}`} {...line} stroke="#FF6B35" strokeWidth="2" />}
      {layers.map((layer) => {
        const b = boundsOf(layer);
        const padX = Math.max(0, hit - b.w / 2);
        const padY = Math.max(0, hit - b.h / 2);
        return (
          <g key={layer.id} transform={`translate(${layer.x} ${layer.y}) rotate(${layer.rotation})`}>
            <rect
              x={-layer.w / 2 - padX}
              y={-layer.h / 2 - padY}
              width={layer.w + padX * 2}
              height={layer.h + padY * 2}
              fill="transparent"
              className="cursor-move touch-none outline-none focus-visible:stroke-ink"
              strokeWidth="3"
              vectorEffect="non-scaling-stroke"
              tabIndex={0}
              role="button"
              aria-label={`${nameOf(layer)}. Arrow keys move it, plus and minus resize it, Delete removes it.`}
              aria-pressed={selected?.id === layer.id}
              onFocus={() => onSelect(layer.id)}
              onKeyDown={(e) => onKey(e, layer)}
              onPointerDown={(e) => begin(e, "move", layer)}
              {...handlers}
            />
          </g>
        );
      })}
      {selected && (
        <g transform={`translate(${selected.x} ${selected.y}) rotate(${selected.rotation})`}>
          <rect x={-selected.w / 2} y={-selected.h / 2} width={selected.w} height={selected.h} {...line} stroke="#2563EB" strokeWidth="2" pointerEvents="none" />
          <path d={`M0 ${-selected.h / 2}V${-selected.h / 2 - r * 3}`} {...line} stroke="#2563EB" strokeWidth="2" pointerEvents="none" />
          {[[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([sx, sy]) => (
            <g key={`${sx}${sy}`} transform={`translate(${(sx! * selected.w) / 2} ${(sy! * selected.h) / 2})`} className="touch-none" style={{ cursor: sx === sy ? "nwse-resize" : "nesw-resize" }} onPointerDown={(e) => begin(e, "size", selected)} {...handlers}>
              <circle r={Math.min(hit, Math.max(r, Math.min(selected.w, selected.h) / 2.5))} fill="transparent" />
              <circle r={r * 0.8} fill="#fff" stroke="#2563EB" strokeWidth="2.5" vectorEffect="non-scaling-stroke" />
            </g>
          ))}
          <g transform={`translate(0 ${-selected.h / 2 - r * 3.6})`} className="cursor-grab touch-none" onPointerDown={(e) => begin(e, "turn", selected)} {...handlers}>
            <circle r={r * 2} fill="transparent" />
            <circle r={r * 0.9} fill="#2563EB" stroke="#fff" strokeWidth="2.5" vectorEffect="non-scaling-stroke" />
          </g>
        </g>
      )}
    </g>
  );

  return (
    <div className="relative size-full" onPointerDown={() => onSelect(null)}>
      <ProductPreview product={product} colour={colour} side={side} layers={layers} viewBox={viewBox} overlay={overlay} className="absolute inset-0 size-full" />
    </div>
  );
}
