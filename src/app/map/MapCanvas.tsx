"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import type { WorldMap, Marker, Category, Cluster } from "@/lib/types";
import { ZONE_FILL } from "@/lib/map-data";

type Props = {
  worldMap: WorldMap;
  markersByCluster: Map<string, Marker[]>;
  categoryBySlug: Record<string, Category>;
  selectedClusterId: string | null;
  onSelectCluster: (id: string | null) => void;
};

const PADDING = 30;
const MIN_SCALE = 0.5;
const MAX_SCALE = 8;

export default function MapCanvas({
  worldMap,
  markersByCluster,
  categoryBySlug,
  selectedClusterId,
  onSelectCluster,
}: Props) {
  const containerRef = useRef<HTMLDivElement>(null);
  const svgRef = useRef<SVGSVGElement>(null);
  const [scale, setScale] = useState(1);
  const [tx, setTx] = useState(0);
  const [ty, setTy] = useState(0);
  const [size, setSize] = useState({ w: 800, h: 600 });
  const dragging = useRef<{ x: number; y: number; tx: number; ty: number } | null>(
    null
  );
  const [hovered, setHovered] = useState<string | null>(null);

  // viewBox baseado nos bounds (com padding)
  const view = useMemo(() => {
    const { minX, maxX, minY, maxY } = worldMap.bounds;
    return {
      x: minX - PADDING,
      y: minY - PADDING,
      w: maxX - minX + 2 * PADDING,
      h: maxY - minY + 2 * PADDING,
    };
  }, [worldMap.bounds]);

  // Observa tamanho do container
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const ro = new ResizeObserver((entries) => {
      for (const entry of entries) {
        setSize({
          w: entry.contentRect.width,
          h: entry.contentRect.height,
        });
      }
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // Inicial: encaixa no container preservando aspect
  useEffect(() => {
    const sX = size.w / view.w;
    const sY = size.h / view.h;
    const s = Math.min(sX, sY);
    setScale(s);
    setTx((size.w - view.w * s) / 2 - view.x * s);
    setTy((size.h - view.h * s) / 2 - view.y * s);
  }, [size.w, size.h, view.w, view.h, view.x, view.y]);

  function handleWheel(e: React.WheelEvent) {
    e.preventDefault();
    const rect = svgRef.current?.getBoundingClientRect();
    if (!rect) return;
    const cx = e.clientX - rect.left;
    const cy = e.clientY - rect.top;
    const factor = e.deltaY < 0 ? 1.15 : 1 / 1.15;
    const next = Math.min(MAX_SCALE, Math.max(MIN_SCALE, scale * factor));
    const ratio = next / scale;
    setTx(cx - (cx - tx) * ratio);
    setTy(cy - (cy - ty) * ratio);
    setScale(next);
  }

  function handleMouseDown(e: React.MouseEvent) {
    if (e.button !== 0) return;
    dragging.current = { x: e.clientX, y: e.clientY, tx, ty };
  }

  function handleMouseMove(e: React.MouseEvent) {
    if (!dragging.current) return;
    setTx(dragging.current.tx + (e.clientX - dragging.current.x));
    setTy(dragging.current.ty + (e.clientY - dragging.current.y));
  }

  function handleMouseUp() {
    dragging.current = null;
  }

  // Tamanho de cluster: cidade > yellow > red etc
  function clusterRadius(c: Cluster) {
    if (c.zone === "city" || c.zone === "caerleon") return 9;
    if (c.zone === "starter") return 6.5;
    return 5;
  }

  function clusterFill(c: Cluster) {
    return ZONE_FILL[c.zone] ?? "#52525b";
  }

  function clusterStroke(c: Cluster) {
    if (selectedClusterId === c.id) return "#fbbf24";
    if (hovered === c.id) return "#f4f4f5";
    return "#18181b";
  }

  return (
    <div
      ref={containerRef}
      className="absolute inset-0 select-none"
      onMouseLeave={handleMouseUp}
    >
      <svg
        ref={svgRef}
        className="h-full w-full cursor-grab active:cursor-grabbing"
        onWheel={handleWheel}
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMove}
        onMouseUp={handleMouseUp}
        onClick={(e) => {
          // click no fundo deseleciona
          if (e.target === svgRef.current) onSelectCluster(null);
        }}
      >
        <defs>
          <pattern
            id="bg-grid"
            width="20"
            height="20"
            patternUnits="userSpaceOnUse"
          >
            <rect width="20" height="20" fill="#0c0c0e" />
            <circle cx="10" cy="10" r="0.6" fill="#1f1f23" />
          </pattern>
        </defs>
        <rect width="100%" height="100%" fill="url(#bg-grid)" />
        <g transform={`translate(${tx} ${ty}) scale(${scale})`}>
          {/* Edges */}
          <g stroke="#3f3f46" strokeWidth={0.6} strokeLinecap="round">
            {worldMap.edges.map((e, i) => {
              const a = worldMap.clusters.find((c) => c.id === e.from);
              const b = worldMap.clusters.find((c) => c.id === e.to);
              if (!a || !b) return null;
              return (
                <line
                  key={i}
                  x1={a.x}
                  y1={a.y}
                  x2={b.x}
                  y2={b.y}
                />
              );
            })}
          </g>

          {/* Clusters */}
          {worldMap.clusters.map((c) => {
            const r = clusterRadius(c);
            const markers = markersByCluster.get(c.id) ?? [];
            return (
              <g
                key={c.id}
                transform={`translate(${c.x} ${c.y})`}
                onMouseEnter={() => setHovered(c.id)}
                onMouseLeave={() => setHovered(null)}
                onClick={(e) => {
                  e.stopPropagation();
                  onSelectCluster(c.id);
                }}
                style={{ cursor: "pointer" }}
              >
                <circle
                  r={r}
                  fill={clusterFill(c)}
                  stroke={clusterStroke(c)}
                  strokeWidth={selectedClusterId === c.id ? 1.6 : 0.8}
                  opacity={
                    c.zone === "yellow" ||
                    c.zone === "city" ||
                    c.zone === "caerleon" ||
                    c.zone === "starter"
                      ? 0.95
                      : 0.85
                  }
                />
                {/* marcadores como pequenos pontos coloridos em volta */}
                {markers.slice(0, 8).map((m, i) => {
                  const cat = categoryBySlug[m.category_slug];
                  const angle = (i / 8) * Math.PI * 2;
                  const dist = r + 2.2;
                  return (
                    <circle
                      key={m.id}
                      cx={Math.cos(angle) * dist}
                      cy={Math.sin(angle) * dist}
                      r={1.4}
                      fill={cat?.color ?? "#fff"}
                      stroke="#000"
                      strokeWidth={0.25}
                    />
                  );
                })}
                {markers.length > 8 && (
                  <text
                    y={r + 5}
                    textAnchor="middle"
                    fontSize={2.4}
                    fill="#fafafa"
                    style={{ pointerEvents: "none" }}
                  >
                    +{markers.length - 8}
                  </text>
                )}
                {(c.isCity || hovered === c.id || selectedClusterId === c.id) && (
                  <text
                    y={-r - 1.6}
                    textAnchor="middle"
                    fontSize={c.isCity ? 3.2 : 2.6}
                    fill="#fafafa"
                    stroke="#000"
                    strokeWidth={0.4}
                    paintOrder="stroke"
                    style={{ pointerEvents: "none" }}
                  >
                    {c.name}
                  </text>
                )}
              </g>
            );
          })}
        </g>
      </svg>
      <div className="pointer-events-none absolute bottom-3 left-3 rounded-md bg-black/60 px-2 py-1 text-xs text-zinc-300 backdrop-blur-sm">
        {worldMap.clusters.length} zonas · {worldMap.edges.length} conexões ·
        zoom {(scale * 10).toFixed(0)}%
      </div>
      <div className="pointer-events-none absolute bottom-3 right-3 rounded-md bg-black/60 px-2 py-1 text-xs text-zinc-400 backdrop-blur-sm">
        Arraste para mover · scroll para zoom
      </div>
    </div>
  );
}
