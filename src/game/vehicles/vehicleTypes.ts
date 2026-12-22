export type VehicleKind = 'sedan' | 'sports' | 'suv';
export type VehicleGear = 'R' | 'N' | '1' | '2' | '3' | '4' | '5';

export interface VehicleSpec {
  id: VehicleKind;
  name: string;
  maxSpeedMs: number; // m/s (1 m/s = 3.6 km/h)
  reverseMaxSpeedMs: number;
  acceleration: number; // m/s^2
  braking: number; // m/s^2
  massKg: number;
  steeringRate: number;
  tireFriction: number;
  length: number;
  width: number;
  height: number;
  defaultColor: string;
}

export interface VehicleInstance {
  id: string;
  specId: VehicleKind;
  color: string;
  position: [number, number, number];
  rotationY: number;
  speed: number; // forward m/s (negative = reverse)
  steeringAngle: number; // radians
  wheelSpin: number; // radians
  suspensionPitch: number;
  gear: VehicleGear;
  engineOn: boolean;
  headlightsOn: boolean;
  handbrakeOn: boolean;
  braking: boolean;
  leftIndicator: boolean;
  rightIndicator: boolean;
  fuel: number; // 0..100
  condition: number; // 0..100
  boostTimer: number; // seconds remaining
  doorOpenProgress: number; // 0..1
}

export const VEHICLE_SPECS: Record<VehicleKind, VehicleSpec> = {
  sports: {
    id: 'sports',
    name: 'Apex GT',
    maxSpeedMs: 52, // ~187 km/h
    reverseMaxSpeedMs: 14,
    acceleration: 18,
    braking: 28,
    massKg: 1380,
    steeringRate: 2.3,
    tireFriction: 3.2,
    length: 4.5,
    width: 1.95,
    height: 1.25,
    defaultColor: '#dc2626',
  },
  sedan: {
    id: 'sedan',
    name: 'Solstice Sedan',
    maxSpeedMs: 38, // ~137 km/h
    reverseMaxSpeedMs: 12,
    acceleration: 12,
    braking: 22,
    massKg: 1550,
    steeringRate: 2.0,
    tireFriction: 2.8,
    length: 4.6,
    width: 1.85,
    height: 1.45,
    defaultColor: '#0284c7',
  },
  suv: {
    id: 'suv',
    name: 'Ridgeway SUV',
    maxSpeedMs: 34, // ~122 km/h
    reverseMaxSpeedMs: 11,
    acceleration: 10,
    braking: 20,
    massKg: 2150,
    steeringRate: 1.75,
    tireFriction: 2.6,
    length: 4.85,
    width: 2.05,
    height: 1.78,
    defaultColor: '#4d7c0f',
  },
};

export function createInitialVehicles(): VehicleInstance[] {
  return [
    {
      id: 'veh-sports-1',
      specId: 'sports',
      color: VEHICLE_SPECS.sports.defaultColor,
      position: [-4.5, 0, 6],
      rotationY: Math.PI,
      speed: 0,
      steeringAngle: 0,
      wheelSpin: 0,
      suspensionPitch: 0,
      gear: 'N',
      engineOn: false,
      headlightsOn: false,
      handbrakeOn: false,
      braking: false,
      leftIndicator: false,
      rightIndicator: false,
      fuel: 94,
      condition: 100,
      boostTimer: 0,
      doorOpenProgress: 0,
    },
    {
      id: 'veh-sedan-1',
      specId: 'sedan',
      color: VEHICLE_SPECS.sedan.defaultColor,
      position: [12, 0, -6],
      rotationY: -Math.PI / 2,
      speed: 0,
      steeringAngle: 0,
      wheelSpin: 0,
      suspensionPitch: 0,
      gear: 'N',
      engineOn: false,
      headlightsOn: false,
      handbrakeOn: false,
      braking: false,
      leftIndicator: false,
      rightIndicator: false,
      fuel: 88,
      condition: 100,
      boostTimer: 0,
      doorOpenProgress: 0,
    },
    {
      id: 'veh-suv-1',
      specId: 'suv',
      color: VEHICLE_SPECS.suv.defaultColor,
      position: [-36, 0, 14],
      rotationY: 0,
      speed: 0,
      steeringAngle: 0,
      wheelSpin: 0,
      suspensionPitch: 0,
      gear: 'N',
      engineOn: false,
      headlightsOn: false,
      handbrakeOn: false,
      braking: false,
      leftIndicator: false,
      rightIndicator: false,
      fuel: 100,
      condition: 100,
      boostTimer: 0,
      doorOpenProgress: 0,
    },
  ];
}
