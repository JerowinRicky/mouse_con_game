import { describe, expect, it } from 'vitest';
import { CITY_BUILDINGS, resolveCircleRectCollision } from './cityLayout';
import { useGameStore } from '@/store/gameStore';

describe('Milestone 1: City Layout & Game Store', () => {
  it('defines coastal city buildings and resolves collisions outside buildings', () => {
    expect(CITY_BUILDINGS.length).toBeGreaterThanOrEqual(8);
    // Building b-sky-1 is centered at (20, -20) with width 16, depth 16 => [12..28] x [-28..-12]
    const resolved = resolveCircleRectCollision(20, -20, 0.5);
    const inside =
      resolved.x > 12 &&
      resolved.x < 28 &&
      resolved.z > -28 &&
      resolved.z < -12;
    expect(inside).toBe(false);
  });

  it('transitions game store screens and camera state cleanly', () => {
    const store = useGameStore.getState();
    expect(store.screen).toBe('main_menu');
    store.startNewGame();
    expect(useGameStore.getState().screen).toBe('playing');
    expect(useGameStore.getState().hasStartedGame).toBe(true);
    store.toggleFirstPerson();
    expect(useGameStore.getState().camera.firstPerson).toBe(true);
  });
});
