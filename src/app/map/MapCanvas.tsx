"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import type { WorldMap, Marker, Category, Cluster } from "@/lib/types";
import { BIOME_COLOR, ZONE_BORDER, ZONE_FILL } from "@/lib/map-data";

type Props = {
  worldMap: WorldMap;
  markersByCluster: Map<string, Marker[]>;
  categoryBySlug: Record<string, Category>;
  selectedClusterId: string | null;
  onSelectCluster: (id: string | null) => void;
};

const PADDING = 30;
const MIN_SCALE = 0.4;
const MAX_SCALE = 12;

// tamanho do "tile" de cada cluster em unidades do mapa-mundo
const TILE_SIZE = 14;
const CITY_TILE_SIZE = 20;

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
  const dragging = useRef<{
    x: number;
    y: number;
    tx: number;
    ty: number;
    moved: boolean;
  } | null>(null);
  const [hovered, setHovered] = useState<string | null>(null);

  // viewBox baseado nos bounds com padding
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

  // Wheel listener NÃO-PASSIVO para conseguir preventDefault e impedir scroll da página
  useEffect(() => {
    const el = svgRef.current;
    if (!el) return;
    function onWheel(e: WheelEvent) {
      e.preventDefault();
      const rect = el!.getBoundingClientRect();
      const cx = e.clientX - rect.left;
      const cy = e.clientY - rect.top;
      const factor = e.deltaY < 0 ? 1.18 : 1 / 1.18;
      setScale((prev) => {
        const next = Math.min(MAX_SCALE, Math.max(MIN_SCALE, prev * factor));
        const ratio = next / prev;
        setTx((tx) => cx - (cx - tx) * ratio);
        setTy((ty) => cy - (cy - ty) * ratio);
        return next;
      });
    }
    el.addEventListener("wheel", onWheel, { passive: false });
    return () => el.removeEventListener("wheel", onWheel);
  }, []);

  function handleMouseDown(e: React.MouseEvent) {
    if (e.button !== 0) return;
    dragging.current = {
      x: e.clientX,
      y: e.clientY,
      tx,
      ty,
      moved: false,
    };
  }

  function handleMouseMove(e: React.MouseEvent) {
    if (!dragging.current) return;
    const dx = e.clientX - dragging.current.x;
    const dy = e.clientY - dragging.current.y;
    if (Math.abs(dx) + Math.abs(dy) > 3) dragging.current.moved = true;
    setTx(dragging.current.tx + dx);
    setTy(dragging.current.ty + dy);
  }

  function handleMouseUp() {
    dragging.current = null;
  }

  function tileSize(c: Cluster) {
    return c.isCity ? CITY_TILE_SIZE : TILE_SIZE;
  }

  function tileFill(c: Cluster) {
    if (c.zone === "caerleon") return "#3a1f4a";
    if (c.isCity) return "#3a2a14";
    return BIOME_COLOR[c.biome ?? ""] ?? "#2a2a2a";
  }

  function tileStroke(c: Cluster) {
    if (selectedClusterId === c.id) return "#fbbf24";
    if (hovered === c.id) return "#fafafa";
    return ZONE_BORDER[c.zone] ?? "#52525b";
  }

  function tileStrokeWidth(c: Cluster) {
    if (selectedClusterId === c.id) return 1.4;
    if (hovered === c.id) return 1.2;
    return c.isCity ? 1.0 : 0.8;
  }

  // só mostra texto quando o tile renderizado tem tamanho >~ 14px na tela
  const showLabels = scale * TILE_SIZE > 18;
  const showAllLabels = scale * TILE_SIZE > 32;

  return (
    <div
      ref={containerRef}
      className="absolute inset-0 select-none overflow-hidden"
      onMouseLeave={handleMouseUp}
    >
      <svg
        ref={svgRef}
        className="h-full w-full cursor-grab active:cursor-grabbing"
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMove}
        onMouseUp={handleMouseUp}
        onClick={(e) => {
          if (dragging.current?.moved) return;
          if (e.target === svgRef.current) onSelectCluster(null);
        }}
      >
        <defs>
          {/* Fundo tipo "oceano/pergaminho" com ruído sutil */}
          <radialGradient id="bg-gradient" cx="50%" cy="50%" r="80%">
            <stop offset="0%" stopColor="#1a1d24" />
            <stop offset="100%" stopColor="#0b0d12" />
          </radialGradient>
          <pattern
            id="bg-noise"
            width="6"
            height="6"
            patternUnits="userSpaceOnUse"
          >
            <rect width="6" height="6" fill="url(#bg-gradient)" />
            <circle cx="1" cy="1" r="0.4" fill="#ffffff08" />
            <circle cx="4" cy="3" r="0.3" fill="#ffffff05" />
          </pattern>
          {/* Sombra suave dos tiles */}
          <filter id="tile-shadow" x="-20%" y="-20%" width="140%" height="140%">
            <feDropShadow
              dx="0"
              dy="0.4"
              stdDeviation="0.6"
              floodColor="#000"
              floodOpacity="0.5"
            />
          </filter>
        </defs>

        <rect width="100%" height="100%" fill="url(#bg-noise)" />

        <g transform={`translate(${tx} ${ty}) scale(${scale})`}>
          {/* Edges (estradas) */}
          <g
            stroke="#52525b"
            strokeWidth={1.2}
            strokeLinecap="round"
            opacity={0.55}
          >
            {worldMap.edges.map((e, i) => {
              const a = worldMap.clusters.find((c) => c.id === e.from);
              const b = worldMap.clusters.find((c) => c.id === e.to);
              if (!a || !b) return null;
              return <line key={i} x1={a.x} y1={a.y} x2={b.x} y2={b.y} />;
            })}
          </g>

          {/* Clusters - tiles */}
          {worldMap.clusters.map((c) => {
            const s = tileSize(c);
            const half = s / 2;
            const markers = markersByCluster.get(c.id) ?? [];
            const isSel = selectedClusterId === c.id;
            const isHov = hovered === c.id;

            return (
              <g
                key={c.id}
                transform={`translate(${c.x} ${c.y})`}
                onMouseEnter={() => setHovered(c.id)}
                onMouseLeave={() => setHovered(null)}
                onClick={(e) => {
                  e.stopPropagation();
                  if (dragging.current?.moved) return;
                  onSelectCluster(c.id);
                }}
                style={{ cursor: "pointer" }}
              >
                <rect
                  x={-half}
                  y={-half}
                  width={s}
                  height={s}
                  rx={c.isCity ? 2 : 1.5}
                  ry={c.isCity ? 2 : 1.5}
                  fill={tileFill(c)}
                  stroke={tileStroke(c)}
                  strokeWidth={tileStrokeWidth(c)}
                  filter="url(#tile-shadow)"
                />
                {/* indicador de zona PvP no canto superior-esquerdo */}
                <rect
                  x={-half + 0.6}
                  y={-half + 0.6}
                  width={2.2}
                  height={2.2}
                  rx={0.5}
                  fill={ZONE_FILL[c.zone] ?? "#52525b"}
                  opacity={0.95}
                />
                {/* contagem de marcadores no canto superior-direito */}
                {markers.length > 0 && (
                  <g transform={`translate(${half - 2.5} ${-half + 1.7})`}>
                    <circle
                      r={1.6}
                      fill="#fbbf24"
                      stroke="#000"
                      strokeWidth={0.3}
                    />
                    <text
                      textAnchor="middle"
                      dominantBaseline="central"
                      fontSize={2.2}
                      fontWeight="700"
                      fill="#000"
                      style={{ pointerEvents: "none" }}
                    >
                      {markers.length > 9 ? "9+" : markers.length}
                    </text>
                  </g>
                )}
                {/* Pontinhos das categorias dos marcadores na base */}
                {markers.length > 0 && (
                  <g transform={`translate(${-half + 1} ${half - 1.6})`}>
                    {markers.slice(0, 6).map((m, i) => {
                      const cat = categoryBySlug[m.category_slug];
                      return (
                        <rect
                          key={m.id}
                          x={i * 1.6}
                          width={1.2}
                          height={1.2}
                          rx={0.2}
                          fill={cat?.color ?? "#fff"}
                          stroke="#000"
                          strokeWidth={0.15}
                        />
                      );
                    })}
                  </g>
                )}
                {/* Nome */}
                {(showAllLabels ||
                  c.isCity ||
                  isHov ||
                  isSel ||
                  (showLabels && c.tier && c.tier >= 6)) && (
                  <text
                    y={c.isCity ? 0 : 0.5}
                    textAnchor="middle"
                    dominantBaseline="central"
                    fontSize={c.isCity ? 3 : 2.4}
                    fontWeight={c.isCity ? 700 : 500}
                    fill="#fafafa"
                    stroke="#000"
                    strokeWidth={0.4}
                    paintOrder="stroke"
                    style={{ pointerEvents: "none" }}
                  >
                    {c.name}
                  </text>
                )}
                {/* Tier abaixo do nome quando há espaço */}
                {showAllLabels && !c.isCity && c.tier && (
                  <text
                    y={3.5}
                    textAnchor="middle"
                    dominantBaseline="central"
                    fontSize={1.8}
                    fill="#fafafa"
                    stroke="#000"
                    strokeWidth={0.3}
                    paintOrder="stroke"
                    opacity={0.7}
                    style={{ pointerEvents: "none" }}
                  >
                    T{c.tier}
                  </text>
                )}
              </g>
            );
          })}
        </g>
      </svg>

      <div className="pointer-events-none absolute bottom-3 left-3 rounded-md bg-black/70 px-2 py-1 text-xs text-zinc-300 backdrop-blur-sm">
        {worldMap.clusters.length} zonas · {worldMap.edges.length} conexões ·
        zoom {(scale * 10).toFixed(0)}%
      </div>
      <div className="pointer-events-none absolute bottom-3 right-3 rounded-md bg-black/70 px-2 py-1 text-xs text-zinc-400 backdrop-blur-sm">
        Arraste para mover · scroll para zoom
      </div>
      <Legend />
    </div>
  );
}

function Legend() {
  const items = [
    { color: "#3f4a2e", label: "Pântano", zone: "Thetford" },
    { color: "#2f5a3a", label: "Floresta", zone: "Lymhurst" },
    { color: "#8a6a3a", label: "Estepe", zone: "Bridgewatch" },
    { color: "#4a5a6a", label: "Highland", zone: "Martlock" },
    { color: "#6a6f7a", label: "Montanha", zone: "Fort Sterling" },
    { color: "#3a1f4a", label: "Caerleon", zone: "Black Market" },
  ];
  return (
    <div className="pointer-events-none absolute right-3 top-3 rounded-md border border-zinc-800 bg-black/75 p-2 text-[10px] text-zinc-300 backdrop-blur-sm">
      <div className="mb-1 font-semibold text-zinc-400">Biomas</div>
      <div className="space-y-0.5">
        {items.map((i) => (
          <div key={i.label} className="flex items-center gap-1.5">
            <span
              className="h-2.5 w-2.5 rounded-sm border border-black/40"
              style={{ backgroundColor: i.color }}
            />
            <span className="text-zinc-200">{i.label}</span>
            <span className="text-zinc-500">· {i.zone}</span>
          </div>
        ))}
      </div>
      <div className="mt-2 mb-1 font-semibold text-zinc-400">Segurança</div>
      <div className="flex flex-wrap gap-2">
        <span className="flex items-center gap-1">
          <span className="h-2 w-2 rounded-sm bg-amber-400" />
          amarelo
        </span>
        <span className="flex items-center gap-1">
          <span className="h-2 w-2 rounded-sm bg-red-600" />
          vermelho
        </span>
        <span className="flex items-center gap-1">
          <span className="h-2 w-2 rounded-sm bg-blue-500" />
          azul
        </span>
      </div>
    </div>
  );
}
