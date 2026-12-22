import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Sky } from '@react-three/drei';
import * as THREE from 'three';
import {
  BENCHES,
  CITY_BUILDINGS,
  CITY_TREES,
  ROAD_WIDTH,
  STREET_LIGHTS,
  TRAFFIC_SIGNALS,
  type BuildingDef,
} from './cityLayout';
import { useGameStore } from '@/store/gameStore';

function BuildingMesh({ b, isNight }: { b: BuildingDef; isNight: boolean }) {
  const windowRows = Math.max(2, Math.floor(b.height / 3.5));
  const windowCols = Math.max(2, Math.floor(b.width / 3.5));

  return (
    <group position={[b.x, 0, b.z]}>
      {/* Main structure */}
      <mesh position={[0, b.height / 2, 0]} castShadow receiveShadow>
        <boxGeometry args={[b.width, b.height, b.depth]} />
        <meshStandardMaterial
          color={b.color}
          roughness={b.kind === 'skyscraper' ? 0.25 : 0.7}
          metalness={b.kind === 'skyscraper' ? 0.6 : 0.15}
        />
      </mesh>

      {/* Rooftop / cornice accent */}
      <mesh position={[0, b.height + 0.25, 0]} castShadow>
        <boxGeometry args={[b.width + 0.4, 0.5, b.depth + 0.4]} />
        <meshStandardMaterial
          color={b.accentColor}
          emissive={b.accentColor}
          emissiveIntensity={isNight ? 0.9 : 0.2}
          roughness={0.3}
          metalness={0.5}
        />
      </mesh>

      {/* Gas station canopy */}
      {b.kind === 'gas_station' && (
        <group position={[0, 0, b.depth / 2 + 4.5]}>
          <mesh position={[0, 4.2, 0]} castShadow>
            <boxGeometry args={[b.width + 2, 0.5, 6]} />
            <meshStandardMaterial color="#dc2626" roughness={0.4} />
          </mesh>
          <mesh position={[-b.width / 2 + 1, 2.1, 0]} castShadow>
            <cylinderGeometry args={[0.25, 0.25, 4.2, 10]} />
            <meshStandardMaterial color="#cbd5e1" metalness={0.7} roughness={0.3} />
          </mesh>
          <mesh position={[b.width / 2 - 1, 2.1, 0]} castShadow>
            <cylinderGeometry args={[0.25, 0.25, 4.2, 10]} />
            <meshStandardMaterial color="#cbd5e1" metalness={0.7} roughness={0.3} />
          </mesh>
        </group>
      )}

      {/* Emissive window grid on front & back */}
      {Array.from({ length: Math.min(windowRows, 8) }).map((_, r) => {
        const y = 2.6 + r * ((b.height - 3.5) / Math.min(windowRows, 8));
        return Array.from({ length: Math.min(windowCols, 4) }).map((__, c) => {
          const x =
            -((Math.min(windowCols, 4) - 1) * 2.6) / 2 + c * 2.6;
          return (
            <mesh
              key={`w-${r}-${c}`}
              position={[x, y, b.depth / 2 + 0.05]}
            >
              <planeGeometry args={[1.5, 1.4]} />
              <meshStandardMaterial
                color={isNight ? '#fef08a' : '#7dd3fc'}
                emissive={isNight ? '#fbbf24' : '#0ea5e9'}
                emissiveIntensity={isNight ? 0.85 : 0.15}
                roughness={0.1}
                metalness={0.8}
              />
            </mesh>
          );
        });
      })}
    </group>
  );
}

function PalmTree({ x, z, scale }: { x: number; z: number; scale: number }) {
  return (
    <group position={[x, 0, z]} scale={scale}>
      <mesh position={[0, 3.2, 0]} rotation={[0.04, 0, 0.03]} castShadow>
        <cylinderGeometry args={[0.18, 0.34, 6.4, 8]} />
        <meshStandardMaterial color="#78350f" roughness={0.9} />
      </mesh>
      {[0, 1, 2, 3, 4, 5].map((i) => (
        <group
          key={i}
          position={[0, 6.3, 0]}
          rotation={[0.45, (i * Math.PI) / 3, 0]}
        >
          <mesh position={[0, 0, 1.4]} rotation={[0.25, 0, 0]} castShadow>
            <boxGeometry args={[0.7, 0.08, 2.8]} />
            <meshStandardMaterial color="#15803d" roughness={0.75} />
          </mesh>
        </group>
      ))}
    </group>
  );
}

function OakTree({ x, z, scale }: { x: number; z: number; scale: number }) {
  return (
    <group position={[x, 0, z]} scale={scale}>
      <mesh position={[0, 1.6, 0]} castShadow>
        <cylinderGeometry args={[0.25, 0.4, 3.2, 8]} />
        <meshStandardMaterial color="#5c4033" roughness={0.9} />
      </mesh>
      <mesh position={[0, 4.1, 0]} castShadow>
        <dodecahedronGeometry args={[2.1, 1]} />
        <meshStandardMaterial color="#166534" roughness={0.85} />
      </mesh>
    </group>
  );
}

function OceanWater() {
  const waterRef = useRef<THREE.Mesh>(null);
  useFrame(({ clock }) => {
    if (waterRef.current) {
      waterRef.current.position.y =
        -0.35 + Math.sin(clock.getElapsedTime() * 1.1) * 0.08;
    }
  });

  return (
    <mesh
      ref={waterRef}
      position={[-185, -0.35, 0]}
      rotation={[-Math.PI / 2, 0, 0]}
      receiveShadow
    >
      <planeGeometry args={[170, 260, 24, 24]} />
      <meshStandardMaterial
        color="#0284c7"
        roughness={0.18}
        metalness={0.65}
        transparent
        opacity={0.92}
      />
    </mesh>
  );
}

export function CoastalCity() {
  const timeOfDay = useGameStore((s) => s.timeOfDay);
  const weather = useGameStore((s) => s.weather);
  const graphicsPreset = useGameStore((s) => s.graphicsPreset);
  const advanceTime = useGameStore((s) => s.advanceTime);
  const setFps = useGameStore((s) => s.setFps);

  const frameCounter = useRef({ frames: 0, elapsed: 0 });

  useFrame((_, delta) => {
    // Advance day-night cycle gently (1 full day ~ 12 minutes)
    advanceTime(delta * 0.033);

    frameCounter.current.frames += 1;
    frameCounter.current.elapsed += delta;
    if (frameCounter.current.elapsed >= 0.5) {
      setFps(Math.round(frameCounter.current.frames / frameCounter.current.elapsed));
      frameCounter.current.frames = 0;
      frameCounter.current.elapsed = 0;
    }
  });

  // Compute sun position & lighting from timeOfDay (0..24)
  const { sunPos, sunVisualPos, sunIntensity, ambientIntensity, isNight, isSunset, fogColor } = useMemo(() => {
    const angle = ((timeOfDay - 6) / 24) * Math.PI * 2;
    const sunY = Math.sin(angle) * 110;
    const sunX = Math.cos(angle) * 110;
    const night = timeOfDay < 5.5 || timeOfDay > 19.2;
    const sunset =
      (timeOfDay >= 5.5 && timeOfDay <= 7.5) ||
      (timeOfDay >= 16.5 && timeOfDay <= 19.2);

    const intensity = night ? 0.55 : sunset ? 1.85 : 2.6;
    const amb = night ? 0.6 : sunset ? 0.85 : 1.05;
    const fColor = night
      ? '#0f172a'
      : weather === 'fog'
        ? '#94a3b8'
        : sunset
          ? '#64748b'
          : '#7dd3fc';

    return {
      sunPos: [sunX, Math.max(-20, sunY), 40] as [number, number, number],
      sunVisualPos: [sunX * 1.8, sunY * 1.8, 60] as [number, number, number],
      sunIntensity: intensity,
      ambientIntensity: amb,
      isNight: night,
      isSunset: sunset,
      fogColor: fColor,
    };
  }, [timeOfDay, weather]);

  const shadowMapSize =
    graphicsPreset === 'ultra'
      ? 2048
      : graphicsPreset === 'high'
        ? 1024
        : 512;

  const roadCoords = [-40, 0, 40];

  return (
    <>
      <color attach="background" args={[fogColor]} />
      <fog
        attach="fog"
        args={[fogColor, weather === 'fog' ? 18 : 65, weather === 'fog' ? 95 : 220]}
      />

      {!isNight && (
        <>
          <Sky
            distance={1500}
            sunPosition={sunPos}
            inclination={0.49}
            azimuth={0.25}
          />
          {/* Visible 3D Sun Orb & Atmospheric Halo */}
          <group position={sunVisualPos}>
            <mesh>
              <sphereGeometry args={[8.5, 24, 24]} />
              <meshBasicMaterial
                color={isSunset ? '#fde047' : '#fffbeb'}
                fog={false}
              />
            </mesh>
            <mesh>
              <sphereGeometry args={[13, 24, 24]} />
              <meshBasicMaterial
                color={isSunset ? '#fb923c' : '#fef08a'}
                transparent
                opacity={0.35}
                depthWrite={false}
                fog={false}
              />
            </mesh>
            <mesh>
              <sphereGeometry args={[20, 24, 24]} />
              <meshBasicMaterial
                color={isSunset ? '#f97316' : '#fde68a'}
                transparent
                opacity={0.14}
                depthWrite={false}
                fog={false}
              />
            </mesh>
          </group>
        </>
      )}

      <ambientLight intensity={ambientIntensity} color={isNight ? '#60a5fa' : '#ffffff'} />
      <hemisphereLight
        args={[isNight ? '#1e3a8a' : '#bae6fd', '#334155', isNight ? 0.35 : 0.5]}
      />
      <directionalLight
        position={sunPos}
        intensity={sunIntensity}
        color={timeOfDay > 16.2 && timeOfDay < 19.2 ? '#fb923c' : '#fffbeb'}
        castShadow={graphicsPreset !== 'low'}
        shadow-mapSize={[shadowMapSize, shadowMapSize]}
        shadow-camera-left={-90}
        shadow-camera-right={90}
        shadow-camera-top={90}
        shadow-camera-bottom={-90}
        shadow-camera-near={1}
        shadow-camera-far={260}
      />

      {/* Base City Ground (Concrete / Sidewalk base) */}
      <mesh position={[5, -0.05, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[175, 220]} />
        <meshStandardMaterial color="#334155" roughness={0.9} />
      </mesh>

      {/* Sandy Beach */}
      <mesh position={[-91, -0.1, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[24, 220]} />
        <meshStandardMaterial color="#e7d3a3" roughness={0.95} />
      </mesh>

      {/* Animated Coastal Ocean */}
      <OceanWater />

      {/* Central Park Grass (around 60, 60) */}
      <mesh position={[60, 0.01, 60]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[26, 26]} />
        <meshStandardMaterial color="#15803d" roughness={0.95} />
      </mesh>

      {/* North-South Roads (-40, 0, 40) + Coastal Boulevard (-72) */}
      {[...roadCoords, -72].map((rx) => (
        <group key={`ns-${rx}`}>
          <mesh position={[rx, 0.02, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
            <planeGeometry args={[ROAD_WIDTH, 200]} />
            <meshStandardMaterial
              color="#1e293b"
              roughness={weather === 'rain' ? 0.2 : 0.85}
              metalness={weather === 'rain' ? 0.35 : 0.05}
            />
          </mesh>
          {/* Center dashed line */}
          {Array.from({ length: 24 }).map((_, i) => (
            <mesh
              key={`dash-ns-${rx}-${i}`}
              position={[rx, 0.03, -92 + i * 8]}
              rotation={[-Math.PI / 2, 0, 0]}
            >
              <planeGeometry args={[0.25, 3.5]} />
              <meshStandardMaterial color="#facc15" roughness={0.6} />
            </mesh>
          ))}
        </group>
      ))}

      {/* East-West Roads (-40, 0, 40) */}
      {roadCoords.map((rz) => (
        <group key={`ew-${rz}`}>
          <mesh position={[4, 0.025, rz]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
            <planeGeometry args={[170, ROAD_WIDTH]} />
            <meshStandardMaterial
              color="#1e293b"
              roughness={weather === 'rain' ? 0.2 : 0.85}
              metalness={weather === 'rain' ? 0.35 : 0.05}
            />
          </mesh>
          {Array.from({ length: 20 }).map((_, i) => (
            <mesh
              key={`dash-ew-${rz}-${i}`}
              position={[-72 + i * 8, 0.035, rz]}
              rotation={[-Math.PI / 2, 0, 0]}
            >
              <planeGeometry args={[3.5, 0.25]} />
              <meshStandardMaterial color="#facc15" roughness={0.6} />
            </mesh>
          ))}
        </group>
      ))}

      {/* City Buildings */}
      {CITY_BUILDINGS.map((b) => (
        <BuildingMesh key={b.id} b={b} isNight={isNight} />
      ))}

      {/* Trees */}
      {CITY_TREES.map((t) =>
        t.kind === 'palm' ? (
          <PalmTree key={t.id} x={t.x} z={t.z} scale={t.scale} />
        ) : (
          <OakTree key={t.id} x={t.x} z={t.z} scale={t.scale} />
        )
      )}

      {/* Street Lights */}
      {STREET_LIGHTS.map((sl) => (
        <group key={sl.id} position={[sl.x, 0, sl.z]} rotation={[0, sl.rotationY, 0]}>
          <mesh position={[0, 2.8, 0]} castShadow>
            <cylinderGeometry args={[0.08, 0.12, 5.6, 8]} />
            <meshStandardMaterial color="#64748b" metalness={0.7} roughness={0.3} />
          </mesh>
          <mesh position={[0.6, 5.5, 0]}>
            <boxGeometry args={[1.3, 0.12, 0.25]} />
            <meshStandardMaterial color="#475569" metalness={0.6} />
          </mesh>
          <mesh position={[1.0, 5.4, 0]}>
            <boxGeometry args={[0.45, 0.08, 0.22]} />
            <meshStandardMaterial
              color="#fef08a"
              emissive="#fbbf24"
              emissiveIntensity={isNight ? 2.2 : 0.1}
            />
          </mesh>
          {isNight && (
            <pointLight
              position={[1.0, 5.1, 0]}
              color="#fde68a"
              intensity={8}
              distance={18}
              decay={2}
            />
          )}
        </group>
      ))}

      {/* Benches */}
      {BENCHES.map((bench) => (
        <group
          key={bench.id}
          position={[bench.x, 0, bench.z]}
          rotation={[0, bench.rotationY, 0]}
        >
          <mesh position={[0, 0.48, 0]} castShadow>
            <boxGeometry args={[1.8, 0.1, 0.6]} />
            <meshStandardMaterial color="#92400e" roughness={0.8} />
          </mesh>
          <mesh position={[0, 0.85, -0.25]} castShadow>
            <boxGeometry args={[1.8, 0.55, 0.08]} />
            <meshStandardMaterial color="#92400e" roughness={0.8} />
          </mesh>
          <mesh position={[-0.75, 0.24, 0]} castShadow>
            <boxGeometry args={[0.1, 0.48, 0.5]} />
            <meshStandardMaterial color="#1e293b" metalness={0.6} />
          </mesh>
          <mesh position={[0.75, 0.24, 0]} castShadow>
            <boxGeometry args={[0.1, 0.48, 0.5]} />
            <meshStandardMaterial color="#1e293b" metalness={0.6} />
          </mesh>
        </group>
      ))}

      {/* Traffic Signals */}
      {TRAFFIC_SIGNALS.map((ts) => (
        <group key={ts.id} position={[ts.x, 0, ts.z]} rotation={[0, ts.rotationY, 0]}>
          <mesh position={[0, 2.2, 0]} castShadow>
            <cylinderGeometry args={[0.09, 0.12, 4.4, 8]} />
            <meshStandardMaterial color="#334155" metalness={0.7} />
          </mesh>
          <mesh position={[0, 4.1, 0]}>
            <boxGeometry args={[0.42, 1.1, 0.35]} />
            <meshStandardMaterial color="#0f172a" roughness={0.5} />
          </mesh>
          <mesh position={[0, 4.4, 0.19]}>
            <sphereGeometry args={[0.1, 10, 10]} />
            <meshStandardMaterial color="#ef4444" emissive="#ef4444" emissiveIntensity={1.5} />
          </mesh>
          <mesh position={[0, 4.1, 0.19]}>
            <sphereGeometry args={[0.1, 10, 10]} />
            <meshStandardMaterial color="#f59e0b" emissive="#f59e0b" emissiveIntensity={0.2} />
          </mesh>
          <mesh position={[0, 3.8, 0.19]}>
            <sphereGeometry args={[0.1, 10, 10]} />
            <meshStandardMaterial color="#22c55e" emissive="#22c55e" emissiveIntensity={1.2} />
          </mesh>
        </group>
      ))}
    </>
  );
}
