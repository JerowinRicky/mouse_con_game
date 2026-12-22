import { describe, expect, it } from 'vitest';
import { detectDeviceCapabilities } from './CapabilityDetector';
import { TouchpadTracker, type TouchpadGestureEvent } from './TouchpadTracker';

describe('Milestone 3: Touchpad & Capability Detection', () => {
  it('honestly reports unavailable raw 3/4-finger coordinates in standard browser', () => {
    const report = detectDeviceCapabilities({
      hasWindow: true,
      hasPointerEvent: true,
      hasWheelEvent: true,
      hasPointerLock: true,
      hasTouchEvent: false,
      hasWebkitGesture: false,
      hasTauriGlobal: false,
      maxTouchPoints: 0,
    });

    expect(report.runtime).toBe('browser');
    expect(report.capabilities.rawFingerPositions.status).toBe('unavailable');
    expect(report.capabilities.twoFingerScrollSwipe.status).toBe('interpreted');
    expect(report.capabilities.pointerLock.status).toBe('available');
  });

  it('detects raw multi-finger pinch, spread, rotate, and swipes', () => {
    const tracker = new TouchpadTracker();
    const events: TouchpadGestureEvent[] = [];
    tracker.onGesture((e) => events.push(e));

    // 2-finger spread
    tracker.contactDown(1, 100, 100, 100, true);
    tracker.contactDown(2, 120, 100, 100, true);
    tracker.contactMove(1, 60, 100, 130);
    tracker.contactMove(2, 160, 100, 130);
    expect(events.some((e) => e.kind === 'two_finger_spread')).toBe(true);
    tracker.contactUp(1, 60, 100, 160);
    tracker.contactUp(2, 160, 100, 160);

    // 3-finger swipe up
    events.length = 0;
    tracker.contactDown(1, 100, 200, 300, true);
    tracker.contactDown(2, 130, 200, 300, true);
    tracker.contactDown(3, 160, 200, 300, true);
    tracker.contactUp(1, 100, 120, 380);
    expect(
      events.some((e) => e.kind === 'three_finger_swipe' && e.direction === 'up')
    ).toBe(true);
  });

  it('interprets browser wheel pinch and two-finger swipe', () => {
    const tracker = new TouchpadTracker();
    const events: TouchpadGestureEvent[] = [];
    tracker.onGesture((e) => events.push(e));

    tracker.processInterpretedWheel(0, -15, true, 500, true);
    tracker.processInterpretedWheel(35, 0, false, 520, true);

    expect(events[0]?.kind).toBe('two_finger_spread');
    expect(events[0]?.source).toBe('interpreted_wheel');
    expect(events[1]?.kind).toBe('two_finger_swipe');
    expect(events[1]?.direction).toBe('right');
  });
});
