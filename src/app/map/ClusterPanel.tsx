"use client";

import { useState } from "react";
import type { Cluster, Marker, Category } from "@/lib/types";
import { ZONE_LABEL_PT } from "@/lib/map-data";
import { deleteMarker } from "./actions";

type Props = {
  cluster: Cluster;
  markers: Marker[];
  categoryBySlug: Record<string, Category>;
  currentUserId: string;
  onClose: () => void;
  onAddMarker: () => void;
  onEditMarker: (m: Marker) => void;
  onAfterDelete: () => void;
};

export default function ClusterPanel({
  cluster,
  markers,
  categoryBySlug,
  currentUserId,
  onClose,
  onAddMarker,
  onEditMarker,
  onAfterDelete,
}: Props) {
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function handleDelete(id: string) {
    if (!confirm("Excluir este marcador?")) return;
    setBusyId(id);
    setError(null);
    const res = await deleteMarker(id);
    setBusyId(null);
    if (!res.ok) setError(res.error);
    else onAfterDelete();
  }

  // Visíveis: meus + públicos
  const myMarkers = markers.filter((m) => m.user_id === currentUserId);
  const publicMarkers = markers.filter(
    (m) => m.user_id !== currentUserId && m.is_public
  );

  return (
    <aside className="flex w-80 shrink-0 flex-col overflow-hidden border-l border-zinc-800 bg-zinc-950">
      <div className="flex items-start justify-between gap-2 border-b border-zinc-800 p-3">
        <div>
          <h2 className="text-base font-semibold">{cluster.name}</h2>
          <p className="text-xs text-zinc-500">
            {ZONE_LABEL_PT[cluster.zone] ?? cluster.zone}
            {cluster.tier ? ` · T${cluster.tier}` : ""}
            {cluster.biome ? ` · ${cluster.biome}` : ""}
          </p>
        </div>
        <button
          onClick={onClose}
          className="rounded-md border border-zinc-800 px-2 py-1 text-xs text-zinc-400 hover:bg-zinc-900"
          aria-label="Fechar"
        >
          ✕
        </button>
      </div>

      <div className="border-b border-zinc-800 p-3">
        <button
          onClick={onAddMarker}
          className="w-full rounded-md bg-amber-500 px-3 py-2 text-sm font-medium text-zinc-950 hover:bg-amber-400 transition"
        >
          + Adicionar marcador aqui
        </button>
        {error && (
          <p className="mt-2 rounded-md bg-red-500/10 px-2 py-1 text-xs text-red-400">
            {error}
          </p>
        )}
      </div>

      <div className="flex-1 overflow-y-auto p-3 space-y-4">
        <Section
          title="Meus marcadores"
          markers={myMarkers}
          categoryBySlug={categoryBySlug}
          mine
          busyId={busyId}
          onEdit={onEditMarker}
          onDelete={handleDelete}
        />
        <Section
          title="Da comunidade"
          markers={publicMarkers}
          categoryBySlug={categoryBySlug}
        />
      </div>
    </aside>
  );
}

function Section({
  title,
  markers,
  categoryBySlug,
  mine,
  busyId,
  onEdit,
  onDelete,
}: {
  title: string;
  markers: Marker[];
  categoryBySlug: Record<string, Category>;
  mine?: boolean;
  busyId?: string | null;
  onEdit?: (m: Marker) => void;
  onDelete?: (id: string) => void;
}) {
  return (
    <div>
      <h3 className="mb-2 text-[10px] font-semibold uppercase tracking-wider text-zinc-500">
        {title} · {markers.length}
      </h3>
      {markers.length === 0 ? (
        <p className="text-xs text-zinc-600">
          {mine ? "Nenhum marcador ainda. Adicione o primeiro." : "Vazio."}
        </p>
      ) : (
        <ul className="space-y-2">
          {markers.map((m) => {
            const cat = categoryBySlug[m.category_slug];
            return (
              <li
                key={m.id}
                className="rounded-md border border-zinc-800 bg-zinc-900/40 p-2"
              >
                <div className="flex items-start gap-2">
                  <span
                    className="mt-1 h-2.5 w-2.5 shrink-0 rounded-sm"
                    style={{ backgroundColor: cat?.color ?? "#666" }}
                  />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium">{m.title}</p>
                    <p className="text-[10px] text-zinc-500">
                      {cat?.label_pt ?? m.category_slug}
                      {m.is_public && (
                        <span className="ml-1 rounded-sm bg-amber-500/20 px-1 text-amber-400">
                          público
                        </span>
                      )}
                    </p>
                    {m.description && (
                      <p className="mt-1 whitespace-pre-wrap text-xs text-zinc-300">
                        {m.description}
                      </p>
                    )}
                  </div>
                </div>
                {mine && onEdit && onDelete && (
                  <div className="mt-2 flex justify-end gap-2 text-xs">
                    <button
                      onClick={() => onEdit(m)}
                      className="text-zinc-400 hover:text-amber-400"
                    >
                      editar
                    </button>
                    <button
                      onClick={() => onDelete(m.id)}
                      disabled={busyId === m.id}
                      className="text-zinc-400 hover:text-red-400 disabled:opacity-50"
                    >
                      {busyId === m.id ? "..." : "excluir"}
                    </button>
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
