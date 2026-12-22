import { describe, expect, it } from 'vitest';
import { createInitialVehicles } from './vehicleTypes';
import { stepVehiclePhysics } from './vehiclePhysics';

describe('Milestone 7: Vehicle Physics', () => {
  it('accelerates, shifts gears, steers, and brakes with handbrake', () => {
    let car = {
      ...createInitialVehicles()[0],
      position: [0, 0, 40] as [number, number, number],
      rotationY: Math.PI,
      engineOn: true,
    };
    // Accelerate for ~2 seconds on open boulevard
    for (let i = 0; i < 40; i++) {
      car = stepVehiclePhysics(
        car,
        { throttle: 1, brake: 0, steer: 0.08, handbrake: false },
        0.05
      );
    }
    expect(car.speed).toBeGreaterThan(15);
    expect(car.gear).not.toBe('N');
    expect(car.gear).not.toBe('R');
    expect(car.rotationY).not.toBe(Math.PI);

    // Apply handbrake
    const speedBeforeBrake = car.speed;
    for (let i = 0; i < 20; i++) {
      car = stepVehiclePhysics(
        car,
        { throttle: 0, brake: 0, steer: 0, handbrake: true },
        0.05
      );
    }
    expect(car.speed).toBeLessThan(speedBeforeBrake);
    expect(car.handbrakeOn).toBe(true);
  });

  it('reverses when braking from standstill', () => {
    let car = { ...createInitialVehicles()[1], engineOn: true };
    for (let i = 0; i < 20; i++) {
      car = stepVehiclePhysics(
        car,
        { throttle: 0, brake: 1, steer: 0, handbrake: false },
        0.05
      );
    }
    expect(car.speed).toBeLessThan(-1);
    expect(car.gear).toBe('R');
  });
});
