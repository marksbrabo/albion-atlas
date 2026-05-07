import fs from 'node:fs';
import path from 'node:path';

const SRC = path.join(import.meta.dirname, '../ao-bin-dumps/cluster/world.json');
const OUT_DIR = path.join(import.meta.dirname, '../src/data');
fs.mkdirSync(OUT_DIR, { recursive: true });

const data = JSON.parse(fs.readFileSync(SRC, 'utf8'));
const all = data.world.clusters.cluster;

// File suffix → biome (5 reinos + Caerleon center)
const BIOME = {
  SW: 'swamp',      // Thetford / Pântano
  ST: 'steppe',     // Bridgewatch / Estepe
  HL: 'highland',   // Martlock / Highland
  FR: 'forest',     // Lymhurst / Floresta
  MN: 'mountain',   // Fort Sterling / Montanha
  HE: 'hellgate',   // Hellgate (ignorar)
  HL_DEAD: 'dead',
};

const TYPE_TO_ZONE = {
  OPENPVP_YELLOW: 'yellow',
  OPENPVP_RED: 'red',
  SAFEAREA: 'blue',
  STARTINGCITY: 'starter',
  PLAYERCITY_SAFEAREA_01: 'city',
  PLAYERCITY_SAFEAREA_02: 'city',
  PLAYERCITY_SAFEAREA_NOFURNITURE: 'city',
  SAFEAREA_TUTORIAL: 'tutorial',
  TUNNEL_ROYAL: 'tunnel',
  TUNNEL_ROYAL_RED: 'tunnel-red',
  PLAYERCITY_BLACK_ROYAL: 'caerleon',
  PLAYERCITY_BLACK_ROYAL_NOFURNITURE: 'caerleon',
};

function parseFile(file) {
  const m = file?.match(/^(.+?)_(WRL|CTY|STT|HBS|TNL)_([A-Z]{2})_[A-Z]+_T(\d)_([A-Z]{3})(?:_([A-Z]{3}))?\.cluster\.xml$/);
  if (!m) return null;
  return {
    biomeCode: m[3],
    tier: parseInt(m[4]),
    factionCode: m[5],
    suffix: m[6] || null,
  };
}

function parsePos(s) {
  if (!s) return null;
  const [x, y] = s.split(/\s+/).map(parseFloat);
  return { x, y };
}

// Pass 1: classify
const royalIds = new Set();
const cityIds = new Set();
const tunnelIds = new Set();

for (const c of all) {
  const file = c['@file'] || '';
  const meta = parseFile(file);
  const type = c['@type'];

  // Royal Continent open-world: _ROY suffix
  if (file.endsWith('_ROY.cluster.xml')) {
    royalIds.add(c['@id']);
  }
  // Royal cities (capitals, starter zones, Caerleon)
  if (
    type === 'STARTINGCITY' ||
    type === 'PLAYERCITY_SAFEAREA_01' ||
    type === 'PLAYERCITY_SAFEAREA_02' ||
    type === 'PLAYERCITY_BLACK_ROYAL' ||
    type === 'PLAYERCITY_BLACK_ROYAL_NOFURNITURE'
  ) {
    cityIds.add(c['@id']);
  }
  if (type === 'TUNNEL_ROYAL' || type === 'TUNNEL_ROYAL_RED') {
    tunnelIds.add(c['@id']);
  }
}

const keepIds = new Set([...royalIds, ...cityIds]);

// Pass 2: build clusters payload
const clusters = [];
for (const c of all) {
  if (!keepIds.has(c['@id'])) continue;
  const file = c['@file'] || '';
  const meta = parseFile(file) || {};
  const pos = parsePos(c['@worldmapposition']);
  if (!pos) continue; // skip if no world map position

  const exitsRaw = c.exits?.exit
    ? Array.isArray(c.exits.exit) ? c.exits.exit : [c.exits.exit]
    : [];

  const exits = [];
  for (const e of exitsRaw) {
    if (e['@targettype'] !== 'Cluster') continue;
    const t = e['@targetid'];
    if (!t || !t.includes('@')) continue;
    const target = t.split('@')[1];
    exits.push(target);
  }

  clusters.push({
    id: c['@id'],
    name: c['@displayname'] || c['@id'],
    type: c['@type'],
    zone: TYPE_TO_ZONE[c['@type']] || 'unknown',
    biome: BIOME[meta.biomeCode] || meta.biomeCode || null,
    tier: meta.tier ?? null,
    x: pos.x,
    y: pos.y,
    exits,
    isCity: cityIds.has(c['@id']),
  });
}

// Filter exits to only those that are in keepIds (avoid dangling refs to outlands)
const idSet = new Set(clusters.map(c => c.id));
for (const c of clusters) {
  c.exits = [...new Set(c.exits.filter(e => idSet.has(e)))];
}

// Build edge list (deduped, undirected)
const edgeSet = new Set();
const edges = [];
for (const c of clusters) {
  for (const t of c.exits) {
    const key = [c.id, t].sort().join('|');
    if (edgeSet.has(key)) continue;
    edgeSet.add(key);
    edges.push({ from: c.id, to: t });
  }
}

// Bounds for rendering
const xs = clusters.map(c => c.x);
const ys = clusters.map(c => c.y);
const bounds = {
  minX: Math.min(...xs), maxX: Math.max(...xs),
  minY: Math.min(...ys), maxY: Math.max(...ys),
};

const outFile = path.join(OUT_DIR, 'royal-map.json');
fs.writeFileSync(outFile, JSON.stringify({
  version: 1,
  generated: new Date().toISOString(),
  source: 'ao-data/ao-bin-dumps cluster/world.json',
  bounds,
  clusters,
  edges,
}, null, 0));

console.log(`Wrote ${outFile}`);
console.log(` clusters: ${clusters.length}`);
console.log(`   cities: ${clusters.filter(c => c.isCity).length}`);
console.log(`    edges: ${edges.length}`);
console.log(`   bounds: x[${bounds.minX}..${bounds.maxX}] y[${bounds.minY}..${bounds.maxY}]`);
console.log(` size: ${(fs.statSync(outFile).size / 1024).toFixed(1)} KB`);
console.log('\nSample cities:');
clusters.filter(c => c.isCity).forEach(c => console.log(' -', c.id, '|', c.name, '| biome:', c.biome, '| zone:', c.zone));
