import { describe, expect, it } from 'vitest';
import { GestureRecognizer } from './GestureRecognizer';
import { evaluateCondition, SequenceTracker } from '@/input-engine/combinations/CombinationEngine';
import type { TrajectoryPoint } from '@/input-engine/types';

function makeLine(x0: number, y0: number, x1: number, y1: number, steps = 12, dt = 15): TrajectoryPoint[] {
  const pts: TrajectoryPoint[] = [];
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    pts.push({
      x: x0 + (x1 - x0) * t,
      y: y0 + (y1 - y0) * t,
      t: 1000 + i * dt,
      speed: 800,
      isSimulated: true,
    });
  }
  return pts;
}

function makeCircle(clockwise: boolean, steps = 28): TrajectoryPoint[] {
  const pts: TrajectoryPoint[] = [];
  const r = 60;
  for (let i = 0; i <= steps; i++) {
    const a = ((clockwise ? 1 : -1) * (i / steps) * Math.PI * 2);
    pts.push({
      x: 100 + Math.cos(a) * r,
      y: 100 + Math.sin(a) * r,
      t: 1000 + i * 16,
      speed: 650,
      isSimulated: true,
    });
  }
  return pts;
}

describe('Milestone 4: GestureRecognizer & CombinationEngine', () => {
  it('recognizes 8-way directional swipes', () => {
    const rec = new GestureRecognizer();
    expect(rec.recognize(makeLine(100, 200, 100, 50))?.kind).toBe('up');
    expect(rec.recognize(makeLine(100, 50, 220, 170))?.kind).toBe('down_right');
    expect(rec.recognize(makeLine(200, 100, 50, 100))?.kind).toBe('left');
  });

  it('recognizes clockwise circle, reverse circle, and zigzag', () => {
    const rec = new GestureRecognizer();
    expect(rec.recognize(makeCircle(true))?.kind).toBe('circle');
    expect(rec.recognize(makeCircle(false))?.kind).toBe('reverse_circle');

    const zigzag: TrajectoryPoint[] = [
      { x: 0, y: 0, t: 1000, speed: 600, isSimulated: true },
      { x: 30, y: 60, t: 1020, speed: 600, isSimulated: true },
      { x: 60, y: 0, t: 1040, speed: 600, isSimulated: true },
      { x: 90, y: 60, t: 1060, speed: 600, isSimulated: true },
      { x: 120, y: 0, t: 1080, speed: 600, isSimulated: true },
      { x: 150, y: 60, t: 1100, speed: 600, isSimulated: true },
      { x: 180, y: 0, t: 1120, speed: 600, isSimulated: true },
      { x: 210, y: 60, t: 1140, speed: 600, isSimulated: true },
    ];
    expect(rec.recognize(zigzag)?.kind).toBe('zigzag');
  });

  it('recognizes custom user-recorded templates', () => {
    const rec = new GestureRecognizer();
    const vShape = [
      { x: 0, y: 0 },
      { x: 40, y: 80 },
      { x: 80, y: 0 },
    ];
    rec.addCustomTemplate('v_boost', 'V Boost', vShape);
    const input: TrajectoryPoint[] = [
      { x: 200, y: 200, t: 1000, speed: 500, isSimulated: true },
      { x: 220, y: 240, t: 1020, speed: 500, isSimulated: true },
      { x: 240, y: 280, t: 1040, speed: 500, isSimulated: true },
      { x: 260, y: 240, t: 1060, speed: 500, isSimulated: true },
      { x: 280, y: 200, t: 1080, speed: 500, isSimulated: true },
      { x: 282, y: 198, t: 1090, speed: 500, isSimulated: true },
    ];
    expect(rec.recognize(input)?.kind).toBe('custom:v_boost');
  });

  it('evaluates AND/OR/NOT combination conditions and sequences', () => {
    const rec = new GestureRecognizer();
    const fastUp = rec.recognize(makeLine(100, 220, 100, 60, 10, 12));
    expect(fastUp).not.toBeNull();

    const superJumpRule = evaluateCondition(
      {
        type: 'AND',
        conditions: [
          { type: 'gesture', kind: 'up' },
          { type: 'min_fingers', count: 2 },
          { type: 'max_duration_ms', ms: 300 },
          { type: 'NOT', condition: { type: 'button_pressed', button: 'right' } },
        ],
      },
      {
        gesture: fastUp,
        pressedButtons: new Set(),
        activeFingers: 2,
      }
    );
    expect(superJumpRule).toBe(true);

    const seq = new SequenceTracker();
    seq.record('up', 1000);
    seq.record('down', 1200);
    expect(seq.matchesSequence(['up', 'down'], 500, 1300)).toBe(true);
    expect(seq.matchesSequence(['up', 'down'], 100, 1300)).toBe(false);
  });
});
