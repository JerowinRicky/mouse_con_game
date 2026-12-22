import type { GestureMappingRule } from '@/input-engine/mapping/MappingTypes';

export interface MappingConflict {
  id: string;
  ruleA: GestureMappingRule;
  ruleB: GestureMappingRule;
  signature: string;
  reason: string;
  severity: 'warning' | 'high';
}

export function getRuleSignature(r: GestureMappingRule): string {
  switch (r.triggerSource) {
    case 'mouse_button':
      return `btn:${r.button ?? 'left'}:${r.buttonEvent ?? 'click'}`;
    case 'gesture':
      return `gest:${r.gestureKind ?? 'up'}`;
    case 'wheel':
      return `wheel:${r.wheelDirection ?? 'up'}`;
    case 'touchpad':
      return `tp:${r.touchpadKind ?? 'two_finger_swipe'}`;
    case 'sequence':
      return `seq:${(r.sequence ?? []).join('->')}`;
  }
}

export function computeRuleSpecificity(r: GestureMappingRule): number {
  let score = r.priority * 10;
  if (r.minSpeedPxPerSec > 0) score += 15;
  if (r.maxDurationMs > 0 && r.maxDurationMs < 2000) score += 15;
  if (r.minDistancePx > 50) score += 10;
  if (r.triggerSource === 'sequence') score += 25;
  if (r.triggerSource === 'touchpad') score += 12;
  if (r.exclusive) score += 5;
  return score;
}

export function detectMappingConflicts(rules: GestureMappingRule[]): MappingConflict[] {
  const conflicts: MappingConflict[] = [];
  const enabled = rules.filter((r) => r.enabled);

  for (let i = 0; i < enabled.length; i++) {
    for (let j = i + 1; j < enabled.length; j++) {
      const a = enabled[i];
      const b = enabled[j];

      const contextOverlaps =
        a.context === b.context || a.context === 'global' || b.context === 'global';
      if (!contextOverlaps) continue;

      const sigA = getRuleSignature(a);
      const sigB = getRuleSignature(b);
      if (sigA !== sigB) continue;

      // If one has a distinct speed/duration threshold and higher priority, it's a low-severity warning;
      // if both have identical thresholds & priority, it's a high conflict.
      const sameThresholds =
        a.minSpeedPxPerSec === b.minSpeedPxPerSec &&
        a.maxDurationMs === b.maxDurationMs &&
        a.priority === b.priority;

      conflicts.push({
        id: `${a.id}__${b.id}`,
        ruleA: a,
        ruleB: b,
        signature: sigA,
        reason: sameThresholds
          ? `Both "${a.name}" and "${b.name}" share ${sigA} in overlapping context with identical priority.`
          : `"${a.name}" and "${b.name}" share ${sigA}; resolved by specificity/priority.`,
        severity: sameThresholds ? 'high' : 'warning',
      });
    }
  }

  return conflicts;
}

export class ConflictResolver {
  private lastFiredAt = new Map<string, number>();

  /**
   * Given a list of candidate rules that matched the current input, returns the
   * winning rules respecting specificity, priority, exclusivity, and cooldowns.
   */
  resolve(candidates: GestureMappingRule[], nowMs: number): GestureMappingRule[] {
    if (candidates.length === 0) return [];

    const ready = candidates.filter((r) => {
      if (!r.enabled) return false;
      const prev = this.lastFiredAt.get(r.id) ?? -Infinity;
      return nowMs - prev >= r.cooldownMs;
    });

    if (ready.length === 0) return [];

    const sorted = [...ready].sort(
      (a, b) => computeRuleSpecificity(b) - computeRuleSpecificity(a)
    );

    const winners: GestureMappingRule[] = [];
    for (const rule of sorted) {
      winners.push(rule);
      this.lastFiredAt.set(rule.id, nowMs);
      if (rule.exclusive) break;
    }

    return winners;
  }

  resetCooldowns(): void {
    this.lastFiredAt.clear();
  }
}
