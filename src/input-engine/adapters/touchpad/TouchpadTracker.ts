import type { Point2D } from '@/input-engine/types';

export interface FingerContact {
  id: number;
  x: number;
  y: number;
  startX: number;
  startY: number;
  startTime: number;
  lastTime: number;
  trajectory: Point2D[];
  isSimulated: boolean;
}

export type TouchpadGestureKind =
  | 'one_finger_tap'
  | 'one_finger_double_tap'
  | 'one_finger_long_press'
  | 'one_finger_swipe'
  | 'two_finger_tap'
  | 'two_finger_swipe'
  | 'two_finger_pinch'
  | 'two_finger_spread'
  | 'two_finger_rotate'
  | 'three_finger_swipe'
  | 'three_finger_tap'
  | 'four_finger_swipe'
  | 'four_finger_tap';

export interface TouchpadGestureEvent {
  kind: TouchpadGestureKind;
  fingerCount: number;
  direction?: 'up' | 'down' | 'left' | 'right';
  scale?: number;
  rotationDeg?: number;
  pinchDistance?: number;
  timestamp: number;
  source: 'raw_contacts' | 'interpreted_wheel' | 'webkit_gesture';
  isSimulated: boolean;
}

export interface TouchpadSnapshot {
  activeFingers: FingerContact[];
  fingerCount: number;
  pinchDistance: number | null;
  rotationDeg: number | null;
  lastGesture: TouchpadGestureEvent | null;
}

export class TouchpadTracker {
  private contacts = new Map<number, FingerContact>();
  private initialPinchDist: number | null = null;
  private initialAngleDeg: number | null = null;
  private lastTapTime = 0;
  private lastGesture: TouchpadGestureEvent | null = null;
  private listeners = new Set<(ev: TouchpadGestureEvent) => void>();

  onGesture(cb: (ev: TouchpadGestureEvent) => void): () => void {
    this.listeners.add(cb);
    return () => this.listeners.delete(cb);
  }

  private emit(ev: TouchpadGestureEvent): void {
    this.lastGesture = ev;
    for (const cb of this.listeners) cb(ev);
  }

  contactDown(id: number, x: number, y: number, timestamp: number, isSimulated = false): void {
    this.contacts.set(id, {
      id,
      x,
      y,
      startX: x,
      startY: y,
      startTime: timestamp,
      lastTime: timestamp,
      trajectory: [{ x, y }],
      isSimulated,
    });

    if (this.contacts.size === 2) {
      const [a, b] = Array.from(this.contacts.values());
      this.initialPinchDist = Math.hypot(b.x - a.x, b.y - a.y);
      this.initialAngleDeg = (Math.atan2(b.y - a.y, b.x - a.x) * 180) / Math.PI;
    }
  }

  contactMove(id: number, x: number, y: number, timestamp: number): void {
    const c = this.contacts.get(id);
    if (!c) return;
    c.x = x;
    c.y = y;
    c.lastTime = timestamp;
    c.trajectory.push({ x, y });
    if (c.trajectory.length > 64) c.trajectory.shift();

    if (this.contacts.size === 2 && this.initialPinchDist !== null && this.initialAngleDeg !== null) {
      const [a, b] = Array.from(this.contacts.values());
      const dist = Math.hypot(b.x - a.x, b.y - a.y);
      const scale = this.initialPinchDist > 1 ? dist / this.initialPinchDist : 1;
      const angle = (Math.atan2(b.y - a.y, b.x - a.x) * 180) / Math.PI;
      const rotDelta = angle - this.initialAngleDeg;

      if (scale < 0.85) {
        this.emit({
          kind: 'two_finger_pinch',
          fingerCount: 2,
          scale,
          pinchDistance: dist,
          timestamp,
          source: 'raw_contacts',
          isSimulated: a.isSimulated || b.isSimulated,
        });
      } else if (scale > 1.15) {
        this.emit({
          kind: 'two_finger_spread',
          fingerCount: 2,
          scale,
          pinchDistance: dist,
          timestamp,
          source: 'raw_contacts',
          isSimulated: a.isSimulated || b.isSimulated,
        });
      }

      if (Math.abs(rotDelta) > 15) {
        this.emit({
          kind: 'two_finger_rotate',
          fingerCount: 2,
          rotationDeg: rotDelta,
          timestamp,
          source: 'raw_contacts',
          isSimulated: a.isSimulated || b.isSimulated,
        });
      }
    }
  }

  contactUp(id: number, x: number, y: number, timestamp: number): void {
    const c = this.contacts.get(id);
    if (!c) return;
    c.x = x;
    c.y = y;

    const fingerCount = this.contacts.size;
    const dx = x - c.startX;
    const dy = y - c.startY;
    const dist = Math.hypot(dx, dy);
    const dur = timestamp - c.startTime;

    if (dist > 32 && dur < 500) {
      const direction =
        Math.abs(dx) >= Math.abs(dy)
          ? dx > 0
            ? 'right'
            : 'left'
          : dy > 0
            ? 'down'
            : 'up';

      const kind: TouchpadGestureKind =
        fingerCount >= 4
          ? 'four_finger_swipe'
          : fingerCount === 3
            ? 'three_finger_swipe'
            : fingerCount === 2
              ? 'two_finger_swipe'
              : 'one_finger_swipe';

      this.emit({
        kind,
        fingerCount,
        direction,
        timestamp,
        source: 'raw_contacts',
        isSimulated: c.isSimulated,
      });
    } else if (dist <= 12) {
      if (fingerCount === 1) {
        if (dur >= 420) {
          this.emit({
            kind: 'one_finger_long_press',
            fingerCount: 1,
            timestamp,
            source: 'raw_contacts',
            isSimulated: c.isSimulated,
          });
        } else {
          const isDouble = timestamp - this.lastTapTime <= 300;
          this.lastTapTime = timestamp;
          this.emit({
            kind: isDouble ? 'one_finger_double_tap' : 'one_finger_tap',
            fingerCount: 1,
            timestamp,
            source: 'raw_contacts',
            isSimulated: c.isSimulated,
          });
        }
      } else if (fingerCount === 2) {
        this.emit({
          kind: 'two_finger_tap',
          fingerCount: 2,
          timestamp,
          source: 'raw_contacts',
          isSimulated: c.isSimulated,
        });
      } else if (fingerCount === 3) {
        this.emit({
          kind: 'three_finger_tap',
          fingerCount: 3,
          timestamp,
          source: 'raw_contacts',
          isSimulated: c.isSimulated,
        });
      } else if (fingerCount >= 4) {
        this.emit({
          kind: 'four_finger_tap',
          fingerCount,
          timestamp,
          source: 'raw_contacts',
          isSimulated: c.isSimulated,
        });
      }
    }

    this.contacts.delete(id);
    if (this.contacts.size < 2) {
      this.initialPinchDist = null;
      this.initialAngleDeg = null;
    }
  }

  /**
   * Interprets standard browser WheelEvent from a laptop touchpad when raw finger
   * coordinates are not exposed by the browser.
   */
  processInterpretedWheel(
    deltaX: number,
    deltaY: number,
    ctrlKey: boolean,
    timestamp: number,
    isSimulated = false
  ): void {
    if (ctrlKey && Math.abs(deltaY) > 1) {
      this.emit({
        kind: deltaY < 0 ? 'two_finger_spread' : 'two_finger_pinch',
        fingerCount: 2,
        scale: deltaY < 0 ? 1.1 : 0.9,
        timestamp,
        source: 'interpreted_wheel',
        isSimulated,
      });
      return;
    }

    if (Math.abs(deltaX) > 4 || Math.abs(deltaY) > 4) {
      const direction =
        Math.abs(deltaX) > Math.abs(deltaY)
          ? deltaX > 0
            ? 'right'
            : 'left'
          : deltaY > 0
            ? 'down'
            : 'up';

      this.emit({
        kind: 'two_finger_swipe',
        fingerCount: 2,
        direction,
        timestamp,
        source: 'interpreted_wheel',
        isSimulated,
      });
    }
  }

  getSnapshot(): TouchpadSnapshot {
    const activeFingers = Array.from(this.contacts.values());
    let pinchDistance: number | null = null;
    let rotationDeg: number | null = null;
    if (activeFingers.length === 2) {
      const [a, b] = activeFingers;
      pinchDistance = Math.hypot(b.x - a.x, b.y - a.y);
      rotationDeg = (Math.atan2(b.y - a.y, b.x - a.x) * 180) / Math.PI;
    }
    return {
      activeFingers,
      fingerCount: activeFingers.length,
      pinchDistance,
      rotationDeg,
      lastGesture: this.lastGesture,
    };
  }
}
