"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import type { Category, Marker, WorldMap, Cluster } from "@/lib/types";
import MapCanvas from "./MapCanvas";
import CategoryFilter, { type ViewMode } from "./CategoryFilter";
import ClusterPanel from "./ClusterPanel";
import TopBar from "./TopBar";
import MarkerForm from "./MarkerForm";

type Props = {
  worldMap: WorldMap;
  categories: Category[];
  initialMarkers: Marker[];
  currentUserId: string;
  username: string;
};

export default function MapView({
  worldMap,
  categories,
  initialMarkers,
  currentUserId,
  username,
}: Props) {
  const router = useRouter();
  const [selectedClusterId, setSelectedClusterId] = useState<string | null>(
    null
  );
  const [activeCategories, setActiveCategories] = useState<Set<string>>(
    () => new Set(categories.map((c) => c.slug))
  );
  const [viewMode, setViewMode] = useState<ViewMode>("all");
  const [editingMarker, setEditingMarker] = useState<Marker | null>(null);
  const [creatingForCluster, setCreatingForCluster] = useState<string | null>(
    null
  );

  const filteredMarkers = useMemo(() => {
    return initialMarkers.filter((m) => {
      if (!activeCategories.has(m.category_slug)) return false;
      if (viewMode === "mine" && m.user_id !== currentUserId) return false;
      if (viewMode === "community" && m.user_id === currentUserId) return false;
      if (viewMode === "community" && !m.is_public) return false;
      return true;
    });
  }, [initialMarkers, activeCategories, viewMode, currentUserId]);

  const markersByCluster = useMemo(() => {
    const map = new Map<string, Marker[]>();
    for (const m of filteredMarkers) {
      const arr = map.get(m.cluster_id) ?? [];
      arr.push(m);
      map.set(m.cluster_id, arr);
    }
    return map;
  }, [filteredMarkers]);

  const categoryBySlug = useMemo(
    () => Object.fromEntries(categories.map((c) => [c.slug, c])),
    [categories]
  );

  const selectedCluster: Cluster | null = useMemo(() => {
    if (!selectedClusterId) return null;
    return worldMap.clusters.find((c) => c.id === selectedClusterId) ?? null;
  }, [selectedClusterId, worldMap]);

  const selectedClusterMarkers = useMemo(() => {
    if (!selectedClusterId) return [];
    return initialMarkers.filter((m) => m.cluster_id === selectedClusterId);
  }, [selectedClusterId, initialMarkers]);

  function refreshAfterMutation() {
    router.refresh();
  }

  return (
    <div className="flex flex-1 flex-col">
      <TopBar username={username} />
      <div className="flex flex-1 overflow-hidden">
        <CategoryFilter
          categories={categories}
          active={activeCategories}
          onToggle={(slug) =>
            setActiveCategories((prev) => {
              const next = new Set(prev);
              if (next.has(slug)) next.delete(slug);
              else next.add(slug);
              return next;
            })
          }
          onSetAll={(all) =>
            setActiveCategories(
              all ? new Set(categories.map((c) => c.slug)) : new Set()
            )
          }
          viewMode={viewMode}
          onViewModeChange={setViewMode}
          totalShown={filteredMarkers.length}
          totalAll={initialMarkers.length}
        />
        <div className="relative flex-1 bg-zinc-900">
          <MapCanvas
            worldMap={worldMap}
            markersByCluster={markersByCluster}
            categoryBySlug={categoryBySlug}
            selectedClusterId={selectedClusterId}
            onSelectCluster={setSelectedClusterId}
          />
        </div>
        {selectedCluster && (
          <ClusterPanel
            cluster={selectedCluster}
            markers={selectedClusterMarkers}
            categoryBySlug={categoryBySlug}
            currentUserId={currentUserId}
            onClose={() => setSelectedClusterId(null)}
            onAddMarker={() => setCreatingForCluster(selectedCluster.id)}
            onEditMarker={(m) => setEditingMarker(m)}
            onAfterDelete={refreshAfterMutation}
          />
        )}
      </div>
      {creatingForCluster && (
        <MarkerForm
          mode="create"
          clusterId={creatingForCluster}
          categories={categories}
          onClose={() => setCreatingForCluster(null)}
          onSaved={() => {
            setCreatingForCluster(null);
            refreshAfterMutation();
          }}
        />
      )}
      {editingMarker && (
        <MarkerForm
          mode="edit"
          marker={editingMarker}
          clusterId={editingMarker.cluster_id}
          categories={categories}
          onClose={() => setEditingMarker(null)}
          onSaved={() => {
            setEditingMarker(null);
            refreshAfterMutation();
          }}
        />
      )}
    </div>
  );
}
