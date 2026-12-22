import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { useGameStore } from '@/store/gameStore';

interface TrafficCar {
  id: string;
  axis: 'ns' | 'ew';
  laneCoord: number;
  posAlong: number;
  dir: 1 | -1;
  speed: number;
  color: string;
}

function createTrafficCars(): TrafficCar[] {
  return [
    { id: 'tr-1', axis: 'ns', laneCoord: -42.5, posAlong: -60, dir: 1, speed: 11, color: '#64748b' },
    { id: 'tr-2', axis: 'ns', laneCoord: 42.5, posAlong: 55, dir: -1, speed: 12, color: '#0ea5e9' },
    { id: 'tr-3', axis: 'ew', laneCoord: -42.5, posAlong: -50, dir: 1, speed: 10.5, color: '#f59e0b' },
    { id: 'tr-4', axis: 'ew', laneCoord: 42.5, posAlong: 45, dir: -1, speed: 11.5, color: '#10b981' },
    { id: 'tr-5', axis: 'ns', laneCoord: -74.5, posAlong: -30, dir: 1, speed: 9.5, color: '#e2e8f0' },
  ];
}

export function TrafficSystem() {
  const cars = useMemo(() => createTrafficCars(), []);
  const refs = useRef<Array<THREE.Group | null>>([]);

  useFrame((_, rawDelta) => {
    const dt = Math.min(rawDelta, 0.05);
    const state = useGameStore.getState();
    if (state.isPaused) return;

    const [px, , pz] = state.player.position;

    cars.forEach((c, idx) => {
      const worldX = c.axis === 'ns' ? c.laneCoord : c.posAlong;
      const worldZ = c.axis === 'ns' ? c.posAlong : c.laneCoord;

      // Yield if player or player vehicle is near the lane ahead
      const distToPlayer = Math.hypot(worldX - px, worldZ - pz);
      const speedMult = distToPlayer < 7.5 ? 0 : 1;

      c.posAlong += c.dir * c.speed * speedMult * dt;
      if (c.posAlong > 88) c.posAlong = -88;
      if (c.posAlong < -88) c.posAlong = 88;

      const group = refs.current[idx];
      if (group) {
        const nx = c.axis === 'ns' ? c.laneCoord : c.posAlong;
        const nz = c.axis === 'ns' ? c.posAlong : c.laneCoord;
        group.position.set(nx, 0, nz);
        group.rotation.y =
          c.axis === 'ns'
            ? c.dir === 1
              ? 0
              : Math.PI
            : c.dir === 1
              ? Math.PI / 2
              : -Math.PI / 2;
      }
    });
  });

  return (
    <>
      {cars.map((c, idx) => (
        <group
          key={c.id}
          ref={(el) => {
            refs.current[idx] = el;
          }}
        >
          <mesh position={[0, 0.62, 0]} castShadow receiveShadow>
            <boxGeometry args={[1.85, 0.6, 4.3]} />
            <meshStandardMaterial color={c.color} metalness={0.5} roughness={0.35} />
          </mesh>
          <mesh position={[0, 1.15, -0.15]} castShadow>
            <boxGeometry args={[1.55, 0.52, 2.2]} />
            <meshStandardMaterial color="#0f172a" metalness={0.85} roughness={0.15} />
          </mesh>
        </group>
      ))}
    </>
  );
}
