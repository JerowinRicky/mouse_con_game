import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { useGameStore } from '@/store/gameStore';

interface PedestrianAgent {
  id: string;
  waypoints: Array<[number, number]>;
  wpIndex: number;
  x: number;
  z: number;
  rotY: number;
  speed: number;
  shirtColor: string;
  pantsColor: string;
  phase: number;
}

const SHIRT_COLORS = ['#0284c7', '#e11d48', '#d97706', '#059669', '#7c3aed', '#f8fafc'];
const PANTS_COLORS = ['#1e293b', '#334155', '#475569', '#0f172a'];

function createPedestrians(): PedestrianAgent[] {
  const routes: Array<Array<[number, number]>> = [
    [[-8, -28], [-8, 28], [8, 28], [8, -28]],
    [[8, 28], [8, -28], [-8, -28], [-8, 28]],
    [[-32, -8], [32, -8], [32, 8], [-32, 8]],
    [[-79, -35], [-79, 35]],
    [[-79, 35], [-79, -35]],
    [[52, 52], [68, 52], [68, 68], [52, 68]],
    [[-48, -28], [-48, 28]],
    [[32, -32], [32, 32]],
    [[-32, 32], [-32, -32]],
    [[48, -24], [48, 24]],
  ];

  return routes.map((waypoints, i) => ({
    id: `ped-${i}`,
    waypoints,
    wpIndex: 1 % waypoints.length,
    x: waypoints[0][0],
    z: waypoints[0][1],
    rotY: 0,
    speed: 1.35 + (i % 3) * 0.25,
    shirtColor: SHIRT_COLORS[i % SHIRT_COLORS.length],
    pantsColor: PANTS_COLORS[i % PANTS_COLORS.length],
    phase: i * 1.1,
  }));
}

function PedestrianMesh({
  agent,
  meshRef,
}: {
  agent: PedestrianAgent;
  meshRef: (el: THREE.Group | null) => void;
}) {
  return (
    <group ref={meshRef} position={[agent.x, 0, agent.z]}>
      <mesh position={[0, 1.18, 0]} castShadow>
        <boxGeometry args={[0.42, 0.56, 0.24]} />
        <meshStandardMaterial color={agent.shirtColor} roughness={0.75} />
      </mesh>
      <mesh position={[0, 1.62, 0]} castShadow>
        <sphereGeometry args={[0.16, 10, 10]} />
        <meshStandardMaterial color="#e2b49a" roughness={0.65} />
      </mesh>
      <mesh position={[-0.11, 0.45, 0]} castShadow>
        <boxGeometry args={[0.16, 0.85, 0.18]} />
        <meshStandardMaterial color={agent.pantsColor} roughness={0.85} />
      </mesh>
      <mesh position={[0.11, 0.45, 0]} castShadow>
        <boxGeometry args={[0.16, 0.85, 0.18]} />
        <meshStandardMaterial color={agent.pantsColor} roughness={0.85} />
      </mesh>
    </group>
  );
}

export function PedestrianSystem() {
  const agents = useMemo(() => createPedestrians(), []);
  const refs = useRef<Array<THREE.Group | null>>([]);

  useFrame(({ clock }, rawDelta) => {
    const dt = Math.min(rawDelta, 0.05);
    const state = useGameStore.getState();
    if (state.isPaused) return;

    const [px, , pz] = state.player.position;
    const activeVeh = state.vehicles.find((v) => v.id === state.activeVehicleId);

    agents.forEach((a, idx) => {
      const target = a.waypoints[a.wpIndex];
      const dx = target[0] - a.x;
      const dz = target[1] - a.z;
      const dist = Math.hypot(dx, dz);

      if (dist < 0.6) {
        a.wpIndex = (a.wpIndex + 1) % a.waypoints.length;
      } else {
        let dirX = dx / dist;
        let dirZ = dz / dist;

        // Basic pedestrian avoidance from player & active vehicle
        const distPlayer = Math.hypot(a.x - px, a.z - pz);
        const distVeh = activeVeh
          ? Math.hypot(a.x - activeVeh.position[0], a.z - activeVeh.position[2])
          : 999;

        let moveMult = 1;
        if (distPlayer < 2.2) {
          const awayX = (a.x - px) / Math.max(0.1, distPlayer);
          const awayZ = (a.z - pz) / Math.max(0.1, distPlayer);
          dirX = dirX * 0.4 + awayX * 0.6;
          dirZ = dirZ * 0.4 + awayZ * 0.6;
        }
        if (distVeh < 4.5) {
          moveMult = 0.25;
        }

        a.x += dirX * a.speed * moveMult * dt;
        a.z += dirZ * a.speed * moveMult * dt;
        a.rotY = Math.atan2(dirX, dirZ);
      }

      const group = refs.current[idx];
      if (group) {
        group.position.set(
          a.x,
          Math.abs(Math.sin(clock.getElapsedTime() * 6 + a.phase)) * 0.04,
          a.z
        );
        group.rotation.y = a.rotY;
      }
    });
  });

  return (
    <>
      {agents.map((a, i) => (
        <PedestrianMesh
          key={a.id}
          agent={a}
          meshRef={(el) => {
            refs.current[i] = el;
          }}
        />
      ))}
    </>
  );
}
