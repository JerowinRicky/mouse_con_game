import { useFrame } from '@react-three/fiber';
import { useGameStore } from '@/store/gameStore';

export interface WorldInteractionPoint {
  id: string;
  label: string;
  description: string;
  x: number;
  z: number;
  color: string;
  kind: 'refuel' | 'rest' | 'bistro' | 'coastal_reward';
}

export const WORLD_INTERACTABLES: WorldInteractionPoint[] = [
  {
    id: 'int-fuel',
    label: 'Pulse Fuel Station',
    description: 'Refuel & repair vehicle',
    x: -56,
    z: 28,
    color: '#facc15',
    kind: 'refuel',
  },
  {
    id: 'int-bistro',
    label: 'Sunset Bistro',
    description: 'Restore stamina & energy',
    x: -20,
    z: 27,
    color: '#fb923c',
    kind: 'bistro',
  },
  {
    id: 'int-beach',
    label: 'Oceanview Pier',
    description: 'Collect coastal exploration bonus',
    x: -82,
    z: 0,
    color: '#22d3ee',
    kind: 'coastal_reward',
  },
  {
    id: 'int-park',
    label: 'Central Park Bench',
    description: 'Rest & recover stamina',
    x: 56,
    z: 58,
    color: '#34d399',
    kind: 'rest',
  },
];

export function InteractiveObjects({
  onNearbyChange,
}: {
  onNearbyChange: (item: WorldInteractionPoint | null) => void;
}) {
  useFrame(() => {
    const state = useGameStore.getState();
    if (state.screen !== 'playing' || state.isPaused) return;
    const [px, , pz] = state.player.position;

    let closest: WorldInteractionPoint | null = null;
    let bestDist = 4.5;
    for (const item of WORLD_INTERACTABLES) {
      const d = Math.hypot(item.x - px, item.z - pz);
      if (d < bestDist) {
        bestDist = d;
        closest = item;
      }
    }
    onNearbyChange(closest);
  });

  return (
    <>
      {WORLD_INTERACTABLES.map((item) => (
        <group key={item.id} position={[item.x, 0, item.z]}>
          <mesh position={[0, 0.05, 0]} rotation={[-Math.PI / 2, 0, 0]}>
            <ringGeometry args={[1.3, 1.55, 28]} />
            <meshStandardMaterial
              color={item.color}
              emissive={item.color}
              emissiveIntensity={1.4}
              transparent
              opacity={0.85}
            />
          </mesh>
          <mesh position={[0, 1.4, 0]}>
            <octahedronGeometry args={[0.28, 0]} />
            <meshStandardMaterial
              color={item.color}
              emissive={item.color}
              emissiveIntensity={1.6}
            />
          </mesh>
        </group>
      ))}
    </>
  );
}
