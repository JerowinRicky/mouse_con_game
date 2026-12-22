import { resolveCircleRectCollision } from '@/game/world/cityLayout';
import {
  VEHICLE_SPECS,
  type VehicleGear,
  type VehicleInstance,
} from '@/game/vehicles/vehicleTypes';

export interface VehicleControlInput {
  throttle: number; // 0..1
  brake: number; // 0..1 (also reverses when stopped)
  steer: number; // -1 (left) .. +1 (right)
  handbrake: boolean;
}

function computeGear(speed: number): VehicleGear {
  if (speed < -0.5) return 'R';
  if (Math.abs(speed) <= 0.3) return 'N';
  const kmh = speed * 3.6;
  if (kmh < 28) return '1';
  if (kmh < 55) return '2';
  if (kmh < 90) return '3';
  if (kmh < 130) return '4';
  return '5';
}

export function stepVehiclePhysics(
  v: VehicleInstance,
  input: VehicleControlInput,
  deltaSec: number
): VehicleInstance {
  const dt = Math.min(deltaSec, 0.05);
  const spec = VEHICLE_SPECS[v.specId];

  let speed = v.speed;
  const boostMult = v.boostTimer > 0 ? 1.45 : 1.0;
  const maxFwd = spec.maxSpeedMs * boostMult;
  const hasFuel = v.fuel > 0;

  if (v.engineOn && hasFuel) {
    if (input.throttle > 0.02) {
      speed += spec.acceleration * boostMult * input.throttle * dt;
    }
    if (input.brake > 0.02) {
      if (speed > 0.8) {
        speed -= spec.braking * input.brake * dt;
      } else {
        // Reverse
        speed -= spec.acceleration * 0.65 * input.brake * dt;
      }
    }
  }

  // Handbrake & rolling tire friction
  if (input.handbrake) {
    const hbDecel = spec.braking * 1.15 * dt;
    if (Math.abs(speed) <= hbDecel) speed = 0;
    else speed -= Math.sign(speed) * hbDecel;
  } else if (input.throttle <= 0.02 && input.brake <= 0.02) {
    const drag = spec.tireFriction * dt;
    if (Math.abs(speed) <= drag) speed = 0;
    else speed -= Math.sign(speed) * drag;
  }

  speed = Math.max(-spec.reverseMaxSpeedMs, Math.min(maxFwd, speed));

  // Steering (smoothly interpolate steering angle, turn proportional to speed)
  const targetSteer = -input.steer * 0.55;
  const steeringAngle = v.steeringAngle + (targetSteer - v.steeringAngle) * Math.min(1, dt * 10);

  let rotationY = v.rotationY;
  if (Math.abs(speed) > 0.2) {
    const speedFactor = Math.min(1, Math.abs(speed) / 8);
    const reverseSign = speed >= 0 ? 1 : -1;
    rotationY += steeringAngle * spec.steeringRate * speedFactor * reverseSign * dt;
  }

  const rawX = v.position[0] + Math.sin(rotationY) * speed * dt;
  const rawZ = v.position[2] + Math.cos(rotationY) * speed * dt;

  const radius = spec.width * 0.55;
  const resolved = resolveCircleRectCollision(rawX, rawZ, radius);
  const hitWall = Math.hypot(resolved.x - rawX, resolved.z - rawZ) > 0.02;

  let condition = v.condition;
  if (hitWall) {
    const impactKmh = Math.abs(speed) * 3.6;
    if (impactKmh > 18) {
      condition = Math.max(0, condition - impactKmh * 0.12);
    }
    speed *= -0.25; // bounce/dampen on collision
  }

  const fuelBurn =
    v.engineOn && Math.abs(speed) > 0.5 ? (Math.abs(speed) / maxFwd) * 0.12 * dt : 0;

  return {
    ...v,
    position: [resolved.x, v.position[1], resolved.z],
    rotationY,
    speed,
    steeringAngle,
    wheelSpin: v.wheelSpin + speed * dt * 2.4,
    suspensionPitch: (speed - v.speed) * 0.015,
    gear: v.engineOn ? computeGear(speed) : 'N',
    handbrakeOn: input.handbrake,
    braking: input.brake > 0.05 || input.handbrake,
    fuel: Math.max(0, v.fuel - fuelBurn),
    condition,
    boostTimer: Math.max(0, v.boostTimer - dt),
  };
}
