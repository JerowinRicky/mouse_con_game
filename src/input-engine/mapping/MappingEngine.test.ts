import { describe, expect, it } from 'vitest';
import {
  ConflictResolver,
  detectMappingConflicts,
} from '@/input-engine/conflict-resolver/ConflictResolver';
import { useProfileStore } from '@/profiles/profileStore';
import type { GestureMappingRule } from '@/input-engine/mapping/MappingTypes';

function makeRule(overrides: Partial<GestureMappingRule>): GestureMappingRule {
  return {
    id: 'r1',
    name: 'Rule',
    enabled: true,
    context: 'walking',
    action: 'jump',
    executionType: 'trigger',
    triggerSource: 'gesture',
    gestureKind: 'up',
    sensitivity: 1,
    minDistancePx: 40,
    maxDistancePx: 1000,
    minSpeedPxPerSec: 0,
    maxDurationMs: 1000,
    angleToleranceDeg: 25,
    activationDelayMs: 0,
    cooldownMs: 300,
    priority: 5,
    exclusive: true,
    ...overrides,
  };
}

describe('Milestone 6: ConflictResolver & ProfileStore', () => {
  it('detects conflicts and resolves by specificity, priority, and cooldown', () => {
    const normalJump = makeRule({ id: 'jump', name: 'Swipe Up Jump', priority: 5 });
    const superJump = makeRule({
      id: 'super_jump',
      name: 'Fast Swipe Up Super Jump',
      action: 'super_jump',
      minSpeedPxPerSec: 900,
      maxDurationMs: 300,
      priority: 9,
    });

    const conflicts = detectMappingConflicts([normalJump, superJump]);
    expect(conflicts.length).toBe(1);
    expect(conflicts[0]?.severity).toBe('warning');

    const resolver = new ConflictResolver();
    const winners = resolver.resolve([normalJump, superJump], 1000);
    expect(winners.length).toBe(1);
    expect(winners[0]?.id).toBe('super_jump');

    // Cooldown prevents immediate re-trigger of super_jump
    const secondTry = resolver.resolve([superJump], 1100);
    expect(secondTry.length).toBe(0);
    const afterCooldown = resolver.resolve([superJump], 1400);
    expect(afterCooldown.length).toBe(1);
  });

  it('supports profile duplication, export, and versioned JSON import', () => {
    const store = useProfileStore.getState();
    store.resetProfiles();

    const copy = store.duplicateProfile('default', 'My Custom');
    expect(copy).not.toBeNull();
    expect(useProfileStore.getState().activeProfileId).toBe(copy!.id);

    const exported = store.exportProfileJson(copy!.id);
    const imported = store.importProfileJson(exported);
    expect(imported.ok).toBe(true);
    expect(imported.profile?.version).toBe(1);
  });
});
