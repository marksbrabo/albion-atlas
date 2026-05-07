export type Category = {
  slug: string;
  label_pt: string;
  label_en: string;
  icon: string;
  color: string;
  group_name: string;
  sort_order: number;
};

export type Marker = {
  id: string;
  user_id: string;
  cluster_id: string;
  category_slug: string;
  title: string;
  description: string | null;
  rel_x: number;
  rel_y: number;
  is_public: boolean;
  created_at: string;
  updated_at: string;
};

export type Profile = {
  id: string;
  username: string;
  created_at: string;
  updated_at: string;
};

export type Cluster = {
  id: string;
  name: string;
  type: string;
  zone: string;
  biome: string | null;
  tier: number | null;
  x: number;
  y: number;
  exits: string[];
  isCity: boolean;
};

export type Edge = { from: string; to: string };

export type WorldMap = {
  version: number;
  generated: string;
  source: string;
  bounds: { minX: number; maxX: number; minY: number; maxY: number };
  clusters: Cluster[];
  edges: Edge[];
};
