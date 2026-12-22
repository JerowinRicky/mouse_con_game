import { create } from 'zustand';
import {
  createInitialVehicles,
  type VehicleInstance,
  type VehicleKind,
} from '@/game/vehicles/vehicleTypes';

export type AppScreen =
  | 'main_menu'
  | 'playing'
  | 'settings'
  | 'live_studio'
  | 'controls'
  | 'garage';

export type GameplayMode = 'walking' | 'driving';
export type PlayerAnimState = 'idle' | 'walking' | 'running' | 'jumping' | 'crouching' | 'sitting';
export type WeatherType = 'clear' | 'rain' | 'fog';
export type GraphicsPreset = 'low' | 'medium' | 'high' | 'ultra';

export interface PlayerState {
  position: [number, number, number];
  velocity: [number, number, number];
  rotationY: number;
  speed: number;
  animState: PlayerAnimState;
  stamina: number;
  health: number;
  isGrounded: boolean;
}

export interface CameraState {
  yaw: number;
  pitch: number;
  distance: number;
  heightOffset: number;
  firstPerson: boolean;
  sensitivity: number;
  smoothing: number;
}

export interface GameStore {
  screen: AppScreen;
  hasStartedGame: boolean;
  isPaused: boolean;
  gameplayMode: GameplayMode;
  timeOfDay: number; // 0 - 24
  autoTimeCycle: boolean;
  weather: WeatherType;
  graphicsPreset: GraphicsPreset;
  showFps: boolean;
  fps: number;
  money: number;
  districtName: string;

  player: PlayerState;
  camera: CameraState;
  vehicles: VehicleInstance[];
  activeVehicleId: string | null;
  nearbyVehicleId: string | null;
  emergencyExitAllowed: boolean;
  hornActive: boolean;

  // Actions
  setScreen: (screen: AppScreen) => void;
  startNewGame: () => void;
  continueGame: () => void;
  setPaused: (paused: boolean) => void;
  setGameplayMode: (mode: GameplayMode) => void;
  setTimeOfDay: (hour: number) => void;
  advanceTime: (deltaHours: number) => void;
  setAutoTimeCycle: (enabled: boolean) => void;
  setWeather: (weather: WeatherType) => void;
  setGraphicsPreset: (preset: GraphicsPreset) => void;
  setShowFps: (show: boolean) => void;
  setFps: (fps: number) => void;

  updatePlayer: (patch: Partial<PlayerState>) => void;
  updateCamera: (patch: Partial<CameraState>) => void;
  toggleFirstPerson: () => void;

  setVehicles: (vehicles: VehicleInstance[]) => void;
  updateVehicle: (id: string, patch: Partial<VehicleInstance>) => void;
  setNearbyVehicleId: (id: string | null) => void;
  enterVehicle: (id: string) => boolean;
  exitVehicle: () => { ok: boolean; reason?: string };
  setEmergencyExitAllowed: (allowed: boolean) => void;
  setHornActive: (active: boolean) => void;
  selectGarageVehicle: (specId: VehicleKind, color: string) => void;
}

const INITIAL_PLAYER: PlayerState = {
  position: [0, 0, 12],
  velocity: [0, 0, 0],
  rotationY: Math.PI,
  speed: 0,
  animState: 'idle',
  stamina: 100,
  health: 100,
  isGrounded: true,
};

const INITIAL_CAMERA: CameraState = {
  yaw: 0,
  pitch: 0.28,
  distance: 6.5,
  heightOffset: 1.6,
  firstPerson: false,
  sensitivity: 0.0045,
  smoothing: 10,
};

export const useGameStore = create<GameStore>((set, get) => ({
  screen: 'main_menu',
  hasStartedGame: false,
  isPaused: false,
  gameplayMode: 'walking',
  timeOfDay: 15.5, // Bright afternoon sun over the coastal city
  autoTimeCycle: true,
  weather: 'clear',
  graphicsPreset: 'high',
  showFps: true,
  fps: 60,
  money: 2500,
  districtName: 'Oceanview District',

  player: { ...INITIAL_PLAYER },
  camera: { ...INITIAL_CAMERA },
  vehicles: createInitialVehicles(),
  activeVehicleId: null,
  nearbyVehicleId: null,
  emergencyExitAllowed: false,
  hornActive: false,

  setScreen: (screen) => set({ screen }),
  startNewGame: () =>
    set({
      screen: 'playing',
      hasStartedGame: true,
      isPaused: false,
      gameplayMode: 'walking',
      player: { ...INITIAL_PLAYER },
      camera: { ...INITIAL_CAMERA },
      vehicles: createInitialVehicles(),
      activeVehicleId: null,
      nearbyVehicleId: null,
    }),
  continueGame: () =>
    set((state) => ({
      screen: 'playing',
      hasStartedGame: true,
      isPaused: false,
      player: state.hasStartedGame ? state.player : { ...INITIAL_PLAYER },
    })),
  setPaused: (isPaused) => set({ isPaused }),
  setGameplayMode: (gameplayMode) => set({ gameplayMode }),
  setTimeOfDay: (timeOfDay) => set({ timeOfDay: ((timeOfDay % 24) + 24) % 24 }),
  advanceTime: (deltaHours) =>
    set((state) =>
      state.autoTimeCycle
        ? { timeOfDay: (state.timeOfDay + deltaHours) % 24 }
        : state
    ),
  setAutoTimeCycle: (autoTimeCycle) => set({ autoTimeCycle }),
  setWeather: (weather) => set({ weather }),
  setGraphicsPreset: (graphicsPreset) => set({ graphicsPreset }),
  setShowFps: (showFps) => set({ showFps }),
  setFps: (fps) => set({ fps }),

  updatePlayer: (patch) =>
    set((state) => ({ player: { ...state.player, ...patch } })),
  updateCamera: (patch) =>
    set((state) => ({ camera: { ...state.camera, ...patch } })),
  toggleFirstPerson: () =>
    set((state) => ({
      camera: { ...state.camera, firstPerson: !state.camera.firstPerson },
    })),

  setVehicles: (vehicles) => set({ vehicles }),
  updateVehicle: (id, patch) =>
    set((state) => ({
      vehicles: state.vehicles.map((v) => (v.id === id ? { ...v, ...patch } : v)),
    })),
  setNearbyVehicleId: (nearbyVehicleId) => set({ nearbyVehicleId }),

  enterVehicle: (id) => {
    const state = get();
    const target = state.vehicles.find((v) => v.id === id);
    if (!target) return false;
    set({
      activeVehicleId: id,
      nearbyVehicleId: null,
      gameplayMode: 'driving',
      vehicles: state.vehicles.map((v) =>
        v.id === id ? { ...v, engineOn: true, headlightsOn: true } : v
      ),
      player: {
        ...state.player,
        animState: 'sitting',
        position: [...target.position],
      },
      camera: {
        ...state.camera,
        distance: 8.2,
      },
    });
    return true;
  },

  exitVehicle: () => {
    const state = get();
    const active = state.vehicles.find((v) => v.id === state.activeVehicleId);
    if (!active) return { ok: false, reason: 'Not in a vehicle' };

    const kmh = Math.abs(active.speed) * 3.6;
    if (kmh > 12 && !state.emergencyExitAllowed) {
      return {
        ok: false,
        reason: `Slow down to exit safely (${kmh.toFixed(0)} km/h)`,
      };
    }

    // Place player safely to the left driver side of the vehicle
    const sideAngle = active.rotationY - Math.PI / 2;
    const exitX = active.position[0] + Math.sin(sideAngle) * 1.9;
    const exitZ = active.position[2] + Math.cos(sideAngle) * 1.9;

    set({
      activeVehicleId: null,
      gameplayMode: 'walking',
      vehicles: state.vehicles.map((v) =>
        v.id === active.id ? { ...v, handbrakeOn: true } : v
      ),
      player: {
        ...state.player,
        position: [exitX, 0, exitZ],
        animState: 'idle',
        speed: 0,
      },
      camera: {
        ...state.camera,
        distance: 6.5,
      },
    });
    return { ok: true };
  },

  setEmergencyExitAllowed: (emergencyExitAllowed) => set({ emergencyExitAllowed }),
  setHornActive: (hornActive) => set({ hornActive }),

  selectGarageVehicle: (specId, color) => {
    const state = get();
    const existing = state.vehicles.find((v) => v.specId === specId);
    if (existing) {
      set({
        vehicles: state.vehicles.map((v) =>
          v.id === existing.id ? { ...v, color } : v
        ),
        screen: 'playing',
        hasStartedGame: true,
        isPaused: false,
      });
      get().enterVehicle(existing.id);
    }
  },
}));
