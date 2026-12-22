import { VEHICLE_SPECS, type VehicleInstance } from '@/game/vehicles/vehicleTypes';

function WheelMesh({
  x,
  y,
  z,
  spin,
  steer,
}: {
  x: number;
  y: number;
  z: number;
  spin: number;
  steer: number;
}) {
  return (
    <group position={[x, y, z]} rotation={[0, steer, 0]}>
      <mesh rotation={[spin, 0, Math.PI / 2]} castShadow>
        <cylinderGeometry args={[0.35, 0.35, 0.26, 16]} />
        <meshStandardMaterial color="#0f172a" roughness={0.85} />
      </mesh>
      <mesh rotation={[spin, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.2, 0.2, 0.27, 10]} />
        <meshStandardMaterial color="#cbd5e1" metalness={0.85} roughness={0.25} />
      </mesh>
    </group>
  );
}

export function VehicleMesh({
  vehicle,
  isNearby,
}: {
  vehicle: VehicleInstance;
  isNearby: boolean;
}) {
  const spec = VEHICLE_SPECS[vehicle.specId];
  const isSports = vehicle.specId === 'sports';
  const isSuv = vehicle.specId === 'suv';

  const cabinHeight = isSports ? 0.56 : isSuv ? 0.85 : 0.65;
  const bodyHeight = isSports ? 0.52 : isSuv ? 0.72 : 0.58;
  const wheelY = 0.35;
  const halfW = spec.width / 2 - 0.12;
  const halfL = spec.length / 2 - 0.68;

  return (
    <group
      position={vehicle.position}
      rotation={[vehicle.suspensionPitch, vehicle.rotationY, 0]}
    >
      {/* Lower Chassis */}
      <mesh position={[0, wheelY + bodyHeight / 2, 0]} castShadow receiveShadow>
        <boxGeometry args={[spec.width, bodyHeight, spec.length]} />
        <meshStandardMaterial
          color={vehicle.color}
          metalness={isSports ? 0.75 : 0.5}
          roughness={isSports ? 0.22 : 0.38}
        />
      </mesh>

      {/* Cabin / Greenhouse */}
      <mesh
        position={[0, wheelY + bodyHeight + cabinHeight / 2 - 0.04, -0.15]}
        castShadow
      >
        <boxGeometry args={[spec.width - 0.28, cabinHeight, spec.length * 0.52]} />
        <meshStandardMaterial
          color="#0f172a"
          metalness={0.9}
          roughness={0.12}
        />
      </mesh>

      {/* Sports Car Rear Wing & Twin Exhausts */}
      {isSports && (
        <>
          <mesh position={[0, wheelY + bodyHeight + 0.25, -spec.length / 2 + 0.25]} castShadow>
            <boxGeometry args={[spec.width - 0.1, 0.08, 0.35]} />
            <meshStandardMaterial color="#0f172a" metalness={0.8} roughness={0.3} />
          </mesh>
          <mesh position={[-0.45, wheelY + 0.08, -spec.length / 2 - 0.04]} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.07, 0.07, 0.16, 10]} />
            <meshStandardMaterial color="#94a3b8" metalness={0.9} roughness={0.2} />
          </mesh>
          <mesh position={[0.45, wheelY + 0.08, -spec.length / 2 - 0.04]} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.07, 0.07, 0.16, 10]} />
            <meshStandardMaterial color="#94a3b8" metalness={0.9} roughness={0.2} />
          </mesh>
        </>
      )}

      {/* SUV Roof Rack */}
      {isSuv && (
        <mesh position={[0, wheelY + bodyHeight + cabinHeight + 0.05, -0.2]} castShadow>
          <boxGeometry args={[spec.width - 0.45, 0.08, spec.length * 0.45]} />
          <meshStandardMaterial color="#334155" metalness={0.6} />
        </mesh>
      )}

      {/* Headlights (Front = +Z) */}
      <mesh position={[-spec.width * 0.34, wheelY + bodyHeight * 0.55, spec.length / 2 + 0.02]}>
        <boxGeometry args={[0.38, 0.14, 0.05]} />
        <meshStandardMaterial
          color="#fef9c3"
          emissive="#fef08a"
          emissiveIntensity={vehicle.headlightsOn ? 2.5 : 0.2}
        />
      </mesh>
      <mesh position={[spec.width * 0.34, wheelY + bodyHeight * 0.55, spec.length / 2 + 0.02]}>
        <boxGeometry args={[0.38, 0.14, 0.05]} />
        <meshStandardMaterial
          color="#fef9c3"
          emissive="#fef08a"
          emissiveIntensity={vehicle.headlightsOn ? 2.5 : 0.2}
        />
      </mesh>
      {vehicle.headlightsOn && (
        <pointLight
          position={[0, wheelY + bodyHeight * 0.6, spec.length / 2 + 1.4]}
          color="#fef9c3"
          intensity={10}
          distance={22}
          decay={2}
        />
      )}

      {/* Tail Lights (Rear = -Z) */}
      <mesh position={[-spec.width * 0.34, wheelY + bodyHeight * 0.6, -spec.length / 2 - 0.02]}>
        <boxGeometry args={[0.45, 0.14, 0.05]} />
        <meshStandardMaterial
          color="#ef4444"
          emissive="#ef4444"
          emissiveIntensity={vehicle.braking ? 3.0 : vehicle.engineOn ? 1.1 : 0.2}
        />
      </mesh>
      <mesh position={[spec.width * 0.34, wheelY + bodyHeight * 0.6, -spec.length / 2 - 0.02]}>
        <boxGeometry args={[0.45, 0.14, 0.05]} />
        <meshStandardMaterial
          color="#ef4444"
          emissive="#ef4444"
          emissiveIntensity={vehicle.braking ? 3.0 : vehicle.engineOn ? 1.1 : 0.2}
        />
      </mesh>

      {/* Boost Flame */}
      {vehicle.boostTimer > 0 && (
        <mesh position={[0, wheelY + 0.12, -spec.length / 2 - 0.35]} rotation={[Math.PI / 2, 0, 0]}>
          <coneGeometry args={[0.24, 0.8, 10]} />
          <meshStandardMaterial color="#38bdf8" emissive="#0ea5e9" emissiveIntensity={3} />
        </mesh>
      )}

      {/* Nearby Interaction Ring */}
      {isNearby && (
        <mesh position={[0, 0.06, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[spec.length * 0.62, spec.length * 0.68, 32]} />
          <meshStandardMaterial
            color="#22d3ee"
            emissive="#22d3ee"
            emissiveIntensity={1.6}
            transparent
            opacity={0.85}
          />
        </mesh>
      )}

      {/* 4 Wheels */}
      <WheelMesh x={-halfW} y={wheelY} z={halfL} spin={vehicle.wheelSpin} steer={vehicle.steeringAngle} />
      <WheelMesh x={halfW} y={wheelY} z={halfL} spin={vehicle.wheelSpin} steer={vehicle.steeringAngle} />
      <WheelMesh x={-halfW} y={wheelY} z={-halfL} spin={vehicle.wheelSpin} steer={0} />
      <WheelMesh x={halfW} y={wheelY} z={-halfL} spin={vehicle.wheelSpin} steer={0} />
    </group>
  );
}
