import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { useGameStore } from '@/store/gameStore';

const DROP_COUNT = 350;

export function WeatherEffects() {
  const weather = useGameStore((s) => s.weather);
  const pointsRef = useRef<THREE.Points>(null);

  const positions = useMemo(() => {
    const arr = new Float32Array(DROP_COUNT * 3);
    for (let i = 0; i < DROP_COUNT; i++) {
      arr[i * 3] = (Math.random() - 0.5) * 60;
      arr[i * 3 + 1] = Math.random() * 22;
      arr[i * 3 + 2] = (Math.random() - 0.5) * 60;
    }
    return arr;
  }, []);

  useFrame((_, rawDelta) => {
    if (weather !== 'rain' || !pointsRef.current) return;
    const dt = Math.min(rawDelta, 0.05);
    const state = useGameStore.getState();
    const [px, , pz] = state.player.position;
    pointsRef.current.position.set(px, 0, pz);

    const attr = pointsRef.current.geometry.attributes.position as THREE.BufferAttribute;
    const arr = attr.array as Float32Array;
    for (let i = 0; i < DROP_COUNT; i++) {
      arr[i * 3 + 1] -= 24 * dt;
      if (arr[i * 3 + 1] < 0) {
        arr[i * 3 + 1] = 22;
      }
    }
    attr.needsUpdate = true;
  });

  if (weather !== 'rain') return null;

  return (
    <points ref={pointsRef}>
      <bufferGeometry>
        <bufferAttribute
          attach="attributes-position"
          count={DROP_COUNT}
          array={positions}
          itemSize={3}
        />
      </bufferGeometry>
      <pointsMaterial color="#bae6fd" size={0.14} transparent opacity={0.65} />
    </points>
  );
}
