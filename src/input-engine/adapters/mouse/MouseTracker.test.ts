import { describe, expect, it } from 'vitest';
import { MouseTracker } from './MouseTracker';
import { SimulatedInputProvider } from './SimulatedInputProvider';
import type { MouseButtonEvent } from '@/input-engine/types';

describe('Milestone 2: MouseTracker & SimulatedInputProvider', () => {
  it('computes speed, acceleration, direction, and distance accurately', () => {
    const tracker = new MouseTracker();
    const sim = new SimulatedInputProvider(tracker);

    sim.move(0, 0, 1000, 0, 0);
    // Move 100px right in 100ms => 1000 px/s
    const k1 = sim.move(100, 0, 1100, 100, 0);
    expect(k1.isSimulated).toBe(true);
    expect(k1.speed).toBeCloseTo(1000, 1);
    expect(k1.directionDeg).toBeCloseTo(0, 1);
    expect(k1.totalDistance).toBeCloseTo(100, 1);

    // Move 200px down in 100ms => 2000 px/s, direction +90 deg
    const k2 = sim.move(100, 200, 1200, 0, 200);
    expect(k2.speed).toBeCloseTo(2000, 1);
    expect(k2.acceleration).toBeCloseTo(10000, 1);
    expect(k2.directionDeg).toBeCloseTo(90, 1);
    expect(k2.totalDistance).toBeCloseTo(300, 1);
  });

  it('detects single click, double click, triple click, long press, and drag', () => {
    const tracker = new MouseTracker({
      multiClickIntervalMs: 300,
      longPressThresholdMs: 400,
      dragThresholdPx: 6,
    });
    const sim = new SimulatedInputProvider(tracker);
    const events: MouseButtonEvent[] = [];
    tracker.onButtonEvent((e) => events.push(e));

    // Triple click sequence
    sim.click('left', 10, 10, 1000);
    sim.click('left', 10, 10, 1150);
    sim.click('left', 10, 10, 1300);

    const kinds = events.map((e) => e.kind);
    expect(kinds).toContain('click');
    expect(kinds).toContain('double_click');
    expect(kinds).toContain('triple_click');

    // Long press on side button
    events.length = 0;
    sim.buttonDown('back', 50, 50, 2000);
    tracker.tick(2450);
    expect(events.some((e) => e.button === 'back' && e.kind === 'long_press')).toBe(true);
    sim.buttonUp('back', 50, 50, 2500);

    // Drag with right button
    events.length = 0;
    sim.buttonDown('right', 100, 100, 3000);
    sim.move(120, 100, 3020, 20, 0);
    sim.buttonUp('right', 120, 100, 3050);
    expect(events.map((e) => e.kind)).toEqual(['down', 'drag_start', 'up', 'drag_end']);
  });

  it('normalizes vertical, horizontal, and pinch-hint wheel events', () => {
    const tracker = new MouseTracker();
    const sim = new SimulatedInputProvider(tracker);
    const wheelEvents: string[] = [];
    tracker.onWheelEvent((w) => wheelEvents.push(`${w.direction}:${w.isPinchZoomHint}`));

    sim.wheel(0, -120, 100);
    sim.wheel(0, 120, 200);
    sim.wheel(-80, 0, 300);
    sim.wheel(0, -20, 400, true);

    expect(wheelEvents).toEqual([
      'up:false',
      'down:false',
      'left:false',
      'up:true',
    ]);
  });
});
