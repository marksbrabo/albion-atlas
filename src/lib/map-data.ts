import royal from "@/data/royal-map.json";
import type { WorldMap, Cluster } from "./types";

export const worldMap = royal as WorldMap;

export const clustersById: Record<string, Cluster> = Object.fromEntries(
  worldMap.clusters.map((c) => [c.id, c])
);

export function getCluster(id: string): Cluster | undefined {
  return clustersById[id];
}

// Biome -> tom de "terreno" pro fundo do tile
export const BIOME_COLOR: Record<string, string> = {
  swamp: "#3f4a2e", // pântano (Thetford) - verde-musgo escuro
  steppe: "#8a6a3a", // estepe (Bridgewatch) - terra/dourado
  highland: "#4a5a6a", // highland (Martlock) - azul-acinzentado
  forest: "#2f5a3a", // floresta (Lymhurst) - verde escuro
  mountain: "#6a6f7a", // montanha (Fort Sterling) - cinza azulado
  hellgate: "#5a1a1a",
  dead: "#3a3a3a",
};

// Zone -> cor da borda (segurança PvP)
export const ZONE_BORDER: Record<string, string> = {
  yellow: "#facc15",
  red: "#dc2626",
  blue: "#3b82f6",
  starter: "#22c55e",
  city: "#fbbf24",
  caerleon: "#a855f7",
  unknown: "#52525b",
};

// Zone -> tom para overlay quando não tem biome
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
