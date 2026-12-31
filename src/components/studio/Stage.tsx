"use client";

import { useId, useLayoutEffect, useRef, useState } from "react";
import type { Product, Rect, Side } from "@/lib/catalog";
import { boundsOf, keepInside, surfaceOf, type Layer } from "@/lib/design";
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
  /** Part of the side to show, in millimetres. All of the product if empty. */
  zoom: Rect | null;
  onSelect: (id: string | null) => void;
  /** While dragging: show the change without adding an undo step. */
  onLive: (layer: Layer) => void;
  onDone: () => void;
  onKey: (e: React.KeyboardEvent, layer: Layer) => void;
  nameOf: (layer: Layer) => string;
}) {
  const area = product.areas[side]!;
  const surface = surfaceOf(area);
  const middle = { x: surface.x + surface.w / 2, y: surface.y + surface.h / 2 };
  /** Lines that artwork snaps to: the middle of the product, and of the usual print area. */
  const lines = { x: [middle.x, area.w / 2], y: [middle.y, area.h / 2] };
  // Millimetres. A pen or badge needs a finer grip than a T-shirt.
  const SNAP = Math.min(4, area.w * 0.03);
  const least = Math.min(8, area.h * 0.3);
  const group = useRef<SVGGElement>(null);
  const drag = useRef<Drag | null>(null);
  const [active, setActive] = useState<Mode | null>(null);
  const [mmPerPx, setMmPerPx] = useState(0.8);

  const pad = zoom ? Math.max(24, Math.min(zoom.w, zoom.h) * area.scale * 0.1) : 0;
  const viewBox = zoom
    ? `${area.cx + (zoom.x - area.w / 2) * area.scale - pad} ${area.top + zoom.y * area.scale - pad} ${zoom.w * area.scale + pad * 2} ${zoom.h * area.scale + pad * 2}`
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
      x = lines.x.find((v) => Math.abs(x - v) < SNAP) ?? x;
      y = lines.y.find((v) => Math.abs(y - v) < SNAP) ?? y;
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
  const onX = selected && lines.x.find((v) => Math.abs(selected.x - v) < 0.1);
  const onY = selected && lines.y.find((v) => Math.abs(selected.y - v) < 0.1);
  const hatch = useId();

  const overlay = (
    <g transform={areaTransform(area)} ref={group}>
      <pattern id={hatch} width={6 * mmPerPx} height={6 * mmPerPx} patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
        <rect width={6 * mmPerPx} height={6 * mmPerPx} fill="#fff" fillOpacity=".35" />
        <rect width={2 * mmPerPx} height={6 * mmPerPx} fill="#111" fillOpacity=".45" />
      </pattern>
      {(area.zones ?? []).filter((z) => !z.seam).map((z) => {
        const x = Math.max(z.x, surface.x), y = Math.max(z.y, surface.y);
        return <rect key={z.name + z.x} x={x} y={y} width={Math.min(z.x + z.w, surface.x + surface.w) - x} height={Math.min(z.y + z.h, surface.y + surface.h) - y} fill={`url(#${hatch})`} pointerEvents="none"><title>{`The ${z.name} cannot be printed`}</title></rect>;
      })}
      {([["#fff", 3, undefined], ["#2563EB", 1.5, "6 5"]] as const).map(([stroke, width, dash]) => (
        <rect key={stroke} x={surface.x} y={surface.y} width={surface.w} height={surface.h} rx={area.round ? surface.w / 2 : 0} {...line} stroke={stroke} strokeOpacity=".9" strokeWidth={width} strokeDasharray={dash} pointerEvents="none" />
      ))}
      {active === "move" && onX !== undefined && <path d={`M${onX} ${surface.y}v${surface.h}`} {...line} stroke="#FF6B35" strokeWidth="2" />}
      {active === "move" && onY !== undefined && <path d={`M${surface.x} ${onY}h${surface.w}`} {...line} stroke="#FF6B35" strokeWidth="2" />}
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
