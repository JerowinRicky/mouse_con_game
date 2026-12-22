export interface BuildingDef {
  id: string;
  x: number;
  z: number;
  width: number;
  depth: number;
  height: number;
  color: string;
  accentColor: string;
  kind: 'skyscraper' | 'commercial' | 'residential' | 'shop' | 'restaurant' | 'gas_station';
  label?: string;
}

export interface TreeDef {
  id: string;
  x: number;
  z: number;
  scale: number;
  kind: 'palm' | 'oak';
}

export interface StreetLightDef {
  id: string;
  x: number;
  z: number;
  rotationY: number;
}

export interface BenchDef {
  id: string;
  x: number;
  z: number;
  rotationY: number;
}

export interface TrafficSignalDef {
  id: string;
  x: number;
  z: number;
  rotationY: number;
}

export interface ColliderBox {
  id: string;
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
}

// Road network coordinates:
// Main N-S avenues at x = -40, 0, 40 (width 12)
// Main E-W streets at z = -40, 0, 40 (width 12)
// Coastal road at x = -72 (width 12), Beach from x = -80 to -105, Ocean from x = -105 to -260
export const ROAD_WIDTH = 12;
export const SIDEWALK_WIDTH = 3;

export const CITY_BUILDINGS: BuildingDef[] = [
  // Downtown Skyscrapers (NE & NW inner blocks)
  {
    id: 'b-sky-1',
    x: 20,
    z: -20,
    width: 16,
    depth: 16,
    height: 44,
    color: '#1e293b',
    accentColor: '#38bdf8',
    kind: 'skyscraper',
    label: 'Aether Tower',
  },
  {
    id: 'b-sky-2',
    x: -20,
    z: -20,
    width: 15,
    depth: 15,
    height: 36,
    color: '#334155',
    accentColor: '#22d3ee',
    kind: 'skyscraper',
    label: 'Horizon Plaza',
  },
  {
    id: 'b-comm-1',
    x: 20,
    z: 20,
    width: 16,
    depth: 14,
    height: 18,
    color: '#475569',
    accentColor: '#f59e0b',
    kind: 'commercial',
    label: 'Bayview Mall',
  },
  {
    id: 'b-shop-1',
    x: -20,
    z: 20,
    width: 12,
    depth: 10,
    height: 9,
    color: '#7c2d12',
    accentColor: '#fb923c',
    kind: 'restaurant',
    label: 'Sunset Bistro',
  },
  // Outer East Commercial & Residential
  {
    id: 'b-sky-3',
    x: 60,
    z: -20,
    width: 16,
    depth: 16,
    height: 32,
    color: '#0f172a',
    accentColor: '#60a5fa',
    kind: 'skyscraper',
  },
  {
    id: 'b-res-1',
    x: 60,
    z: 20,
    width: 14,
    depth: 14,
    height: 14,
    color: '#64748b',
    accentColor: '#a5f3fc',
    kind: 'residential',
  },
  {
    id: 'b-res-2',
    x: 20,
    z: 60,
    width: 15,
    depth: 13,
    height: 12,
    color: '#78716c',
    accentColor: '#fde68a',
    kind: 'residential',
  },
  {
    id: 'b-shop-2',
    x: -20,
    z: 60,
    width: 13,
    depth: 11,
    height: 8,
    color: '#1e3a8a',
    accentColor: '#38bdf8',
    kind: 'shop',
    label: 'Coastal Gear',
  },
  // Gas Station along coastal/south-west block
  {
    id: 'b-gas-1',
    x: -56,
    z: 20,
    width: 12,
    depth: 10,
    height: 5.5,
    color: '#991b1b',
    accentColor: '#facc15',
    kind: 'gas_station',
    label: 'Pulse Fuel',
  },
  // North-West coastal hotel
  {
    id: 'b-comm-2',
    x: -56,
    z: -20,
    width: 14,
    depth: 16,
    height: 22,
    color: '#3f3f46',
    accentColor: '#34d399',
    kind: 'commercial',
    label: 'Marina Hotel',
  },
];

// Central Park is at x: 52..72, z: 48..72 (or we can place park at x: -56, z: -60)
export const CITY_TREES: TreeDef[] = [
  // Coastal palm trees along x = -64 and beach edge
  ...[-60, -48, -32, -16, 16, 32, 48, 60].map((z, i) => ({
    id: `palm-coast-${i}`,
    x: -64,
    z,
    scale: 0.9 + (i % 3) * 0.15,
    kind: 'palm' as const,
  })),
  // Park oaks around (60, 60)
  { id: 'oak-1', x: 52, z: 52, scale: 1.1, kind: 'oak' },
  { id: 'oak-2', x: 66, z: 53, scale: 1.0, kind: 'oak' },
  { id: 'oak-3', x: 54, z: 66, scale: 1.2, kind: 'oak' },
  { id: 'oak-4', x: 67, z: 65, scale: 0.95, kind: 'oak' },
  // Boulevard palms along x = -8 and x = 8
  { id: 'palm-blvd-1', x: -8.5, z: -14, scale: 1.0, kind: 'palm' },
  { id: 'palm-blvd-2', x: 8.5, z: -14, scale: 1.0, kind: 'palm' },
  { id: 'palm-blvd-3', x: -8.5, z: 14, scale: 1.05, kind: 'palm' },
  { id: 'palm-blvd-4', x: 8.5, z: 14, scale: 0.95, kind: 'palm' },
];

export const STREET_LIGHTS: StreetLightDef[] = [
  { id: 'sl-1', x: -7.5, z: -26, rotationY: Math.PI / 2 },
  { id: 'sl-2', x: 7.5, z: -26, rotationY: -Math.PI / 2 },
  { id: 'sl-3', x: -7.5, z: 26, rotationY: Math.PI / 2 },
  { id: 'sl-4', x: 7.5, z: 26, rotationY: -Math.PI / 2 },
  { id: 'sl-5', x: -32, z: -7.5, rotationY: 0 },
  { id: 'sl-6', x: 32, z: 7.5, rotationY: Math.PI },
  { id: 'sl-7', x: -64, z: -10, rotationY: Math.PI / 2 },
  { id: 'sl-8', x: -64, z: 10, rotationY: Math.PI / 2 },
];

export const BENCHES: BenchDef[] = [
  { id: 'bench-1', x: 56, z: 58, rotationY: 0 },
  { id: 'bench-2', x: 63, z: 58, rotationY: Math.PI },
  { id: 'bench-3', x: -79, z: -8, rotationY: -Math.PI / 2 },
  { id: 'bench-4', x: -79, z: 8, rotationY: -Math.PI / 2 },
];

export const TRAFFIC_SIGNALS: TrafficSignalDef[] = [
  { id: 'ts-1', x: 7.2, z: 7.2, rotationY: 0 },
  { id: 'ts-2', x: -7.2, z: -7.2, rotationY: Math.PI },
  { id: 'ts-3', x: 7.2, z: -7.2, rotationY: -Math.PI / 2 },
  { id: 'ts-4', x: -7.2, z: 7.2, rotationY: Math.PI / 2 },
];

export const BUILDING_COLLIDERS: ColliderBox[] = CITY_BUILDINGS.map((b) => ({
  id: b.id,
  minX: b.x - b.width / 2,
  maxX: b.x + b.width / 2,
  minZ: b.z - b.depth / 2,
  maxZ: b.z + b.depth / 2,
}));

export function resolveCircleRectCollision(
  x: number,
  z: number,
  radius: number,
  colliders: ColliderBox[] = BUILDING_COLLIDERS
): { x: number; z: number } {
  let outX = x;
  let outZ = z;

  for (const box of colliders) {
    const closestX = Math.max(box.minX, Math.min(outX, box.maxX));
    const closestZ = Math.max(box.minZ, Math.min(outZ, box.maxZ));
    const dx = outX - closestX;
    const dz = outZ - closestZ;
    const distSq = dx * dx + dz * dz;

    if (distSq < radius * radius) {
      const dist = Math.sqrt(distSq);
      if (dist > 0.0001) {
        const push = radius - dist;
        outX += (dx / dist) * push;
        outZ += (dz / dist) * push;
      } else {
        // Inside box center fallback: push out along nearest axis
        const dLeft = Math.abs(outX - box.minX);
        const dRight = Math.abs(box.maxX - outX);
        const dTop = Math.abs(outZ - box.minZ);
        const dBottom = Math.abs(box.maxZ - outZ);
        const m = Math.min(dLeft, dRight, dTop, dBottom);
        if (m === dLeft) outX = box.minX - radius;
        else if (m === dRight) outX = box.maxX + radius;
        else if (m === dTop) outZ = box.minZ - radius;
        else outZ = box.maxZ + radius;
      }
    }
  }

  // Keep within playable city + beach bounds
  outX = Math.max(-95, Math.min(90, outX));
  outZ = Math.max(-90, Math.min(90, outZ));

  return { x: outX, z: outZ };
}
