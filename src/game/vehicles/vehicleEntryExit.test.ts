import { describe, expect, it } from 'vitest';
import { useGameStore } from '@/store/gameStore';

describe('Milestone 8: Vehicle Entry & Exit', () => {
  it('enters a vehicle, switches to driving mode, blocks unsafe high-speed exit, and exits when stopped', () => {
    const store = useGameStore.getState();
    store.startNewGame();
    expect(useGameStore.getState().gameplayMode).toBe('walking');

    const entered = store.enterVehicle('veh-sports-1');
    expect(entered).toBe(true);
    expect(useGameStore.getState().gameplayMode).toBe('driving');
    expect(useGameStore.getState().activeVehicleId).toBe('veh-sports-1');

    // Simulate high-speed driving -> exit should be blocked
    store.updateVehicle('veh-sports-1', { speed: 25 }); // 90 km/h
    const unsafeExit = store.exitVehicle();
    expect(unsafeExit.ok).toBe(false);
    expect(useGameStore.getState().gameplayMode).toBe('driving');

    // Slow down to safe speed -> exit succeeds
    store.updateVehicle('veh-sports-1', { speed: 1 });
    const safeExit = store.exitVehicle();
    expect(safeExit.ok).toBe(true);
    expect(useGameStore.getState().gameplayMode).toBe('walking');
    expect(useGameStore.getState().activeVehicleId).toBeNull();
  });
});
