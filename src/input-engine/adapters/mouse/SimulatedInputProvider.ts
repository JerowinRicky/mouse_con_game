import type { MouseTracker } from '@/input-engine/adapters/mouse/MouseTracker';
import type { MouseButtonName, MouseKinematics, Point2D } from '@/input-engine/types';

/**
 * Development & automated testing input provider.
 * Every sample emitted by this class is explicitly tagged `isSimulated: true`
 * so the UI and diagnostics never confuse simulated inputs with real hardware.
 */
export class SimulatedInputProvider {
  private tracker: MouseTracker;

  constructor(tracker: MouseTracker) {
    this.tracker = tracker;
  }

  move(x: number, y: number, timestamp: number, dx = 0, dy = 0): MouseKinematics {
    return this.tracker.processMove({
      x,
      y,
      dx,
      dy,
      timestamp,
      buttonsBitmask: 0,
      pointerType: 'mouse',
      pointerId: 999,
      isSimulated: true,
    });
  }

  movePath(points: Point2D[], startMs: number, stepMs = 16): void {
    let prev: Point2D | null = null;
    points.forEach((pt, idx) => {
      const t = startMs + idx * stepMs;
      const dx = prev ? pt.x - prev.x : 0;
      const dy = prev ? pt.y - prev.y : 0;
      this.move(pt.x, pt.y, t, dx, dy);
      prev = pt;
    });
  }

  buttonDown(button: MouseButtonName, x: number, y: number, timestamp: number): void {
    this.tracker.processButton({
      button,
      pressed: true,
      x,
      y,
      timestamp,
      isSimulated: true,
    });
  }

  buttonUp(button: MouseButtonName, x: number, y: number, timestamp: number): void {
    this.tracker.processButton({
      button,
      pressed: false,
      x,
      y,
      timestamp,
      isSimulated: true,
    });
  }

  click(button: MouseButtonName, x: number, y: number, timestamp: number, holdMs = 45): void {
    this.buttonDown(button, x, y, timestamp);
    this.buttonUp(button, x, y, timestamp + holdMs);
  }

  wheel(deltaX: number, deltaY: number, timestamp: number, ctrlKey = false): void {
    this.tracker.processWheel({
      deltaX,
      deltaY,
      deltaZ: 0,
      timestamp,
      ctrlKey,
      isSimulated: true,
    });
  }
}
