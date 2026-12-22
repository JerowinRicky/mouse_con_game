import type { MouseButtonName } from '@/input-engine/types';
import type { RecognizedGestureKind, RecognitionResult } from '@/input-engine/gestures/GestureRecognizer';
import type { TouchpadGestureKind } from '@/input-engine/adapters/touchpad/TouchpadTracker';

export type ConditionNode =
  | { type: 'AND'; conditions: ConditionNode[] }
  | { type: 'OR'; conditions: ConditionNode[] }
  | { type: 'NOT'; condition: ConditionNode }
  | { type: 'gesture'; kind: RecognizedGestureKind }
  | { type: 'touchpad'; kind: TouchpadGestureKind; direction?: 'up' | 'down' | 'left' | 'right' }
  | { type: 'button_pressed'; button: MouseButtonName }
  | { type: 'min_speed'; pxPerSec: number }
  | { type: 'max_duration_ms'; ms: number }
  | { type: 'min_distance_px'; px: number }
  | { type: 'min_fingers'; count: number }
  | { type: 'sudden_stop' };

export interface CombinationEvaluationContext {
  gesture?: RecognitionResult | null;
  touchpadGesture?: { kind: TouchpadGestureKind; direction?: string; fingerCount: number } | null;
  pressedButtons: Set<MouseButtonName>;
  activeFingers: number;
}

export function evaluateCondition(
  node: ConditionNode,
  ctx: CombinationEvaluationContext
): boolean {
  switch (node.type) {
    case 'AND':
      return node.conditions.every((c) => evaluateCondition(c, ctx));
    case 'OR':
      return node.conditions.some((c) => evaluateCondition(c, ctx));
    case 'NOT':
      return !evaluateCondition(node.condition, ctx);
    case 'gesture':
      return ctx.gesture?.kind === node.kind;
    case 'touchpad':
      return (
        ctx.touchpadGesture?.kind === node.kind &&
        (!node.direction || ctx.touchpadGesture.direction === node.direction)
      );
    case 'button_pressed':
      return ctx.pressedButtons.has(node.button);
    case 'min_speed':
      return (ctx.gesture?.averageSpeed ?? 0) >= node.pxPerSec;
    case 'max_duration_ms':
      return (ctx.gesture?.durationMs ?? Infinity) <= node.ms;
    case 'min_distance_px':
      return (ctx.gesture?.distancePx ?? 0) >= node.px;
    case 'min_fingers':
      return ctx.activeFingers >= node.count;
    case 'sudden_stop':
      return Boolean(ctx.gesture?.suddenStop);
  }
}

export class SequenceTracker {
  private history: Array<{ kind: string; timestamp: number }> = [];

  record(kind: string, timestamp: number): void {
    this.history.push({ kind, timestamp });
    if (this.history.length > 16) this.history.shift();
  }

  matchesSequence(sequence: string[], maxGapMs: number, now: number): boolean {
    if (sequence.length === 0 || this.history.length < sequence.length) return false;
    const slice = this.history.slice(-sequence.length);
    if (now - slice[slice.length - 1].timestamp > maxGapMs) return false;

    for (let i = 0; i < sequence.length; i++) {
      if (slice[i].kind !== sequence[i]) return false;
      if (i > 0 && slice[i].timestamp - slice[i - 1].timestamp > maxGapMs) return false;
    }
    return true;
  }

  clear(): void {
    this.history = [];
  }
}
