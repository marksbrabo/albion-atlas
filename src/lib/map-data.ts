import royal from "@/data/royal-map.json";
import type { WorldMap, Cluster } from "./types";

export const worldMap = royal as WorldMap;

export const clustersById: Record<string, Cluster> = Object.fromEntries(
  worldMap.clusters.map((c) => [c.id, c])
);

export function getCluster(id: string): Cluster | undefined {
  return clustersById[id];
}

export const BIOME_COLOR: Record<string, string> = {
  swamp: "#8b6f47",
  steppe: "#d4a373",
  highland: "#6b8e9b",
  forest: "#5b8c5a",
  mountain: "#a8a8a8",
};

export const ZONE_FILL: Record<string, string> = {
  yellow: "#facc15",
  red: "#dc2626",
  blue: "#3b82f6",
  starter: "#22c55e",
  city: "#fbbf24",
  caerleon: "#a855f7",
};

export const ZONE_LABEL_PT: Record<string, string> = {
  yellow: "PvP Amarelo",
  red: "PvP Vermelho",
  blue: "Zona Azul",
  starter: "Zona Inicial",
  city: "Capital",
  caerleon: "Caerleon",
  unknown: "Desconhecido",
};
