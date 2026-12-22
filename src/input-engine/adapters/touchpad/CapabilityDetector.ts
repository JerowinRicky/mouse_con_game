export type CapabilityAvailability = 'available' | 'interpreted' | 'unavailable';

export interface CapabilityEntry {
  id: string;
  label: string;
  status: CapabilityAvailability;
  reason: string;
  fallback?: string;
}

export interface DeviceCapabilitiesReport {
  runtime: 'browser' | 'tauri_desktop';
  pointerEventsSupported: boolean;
  wheelEventsSupported: boolean;
  pointerLockSupported: boolean;
  touchEventsSupported: boolean;
  webkitGestureSupported: boolean;
  nativeTouchpadBridge: boolean;
  maxTouchPoints: number;
  capabilities: Record<string, CapabilityEntry>;
}

export interface CapabilityProbeEnv {
  hasWindow: boolean;
  hasPointerEvent: boolean;
  hasWheelEvent: boolean;
  hasPointerLock: boolean;
  hasTouchEvent: boolean;
  hasWebkitGesture: boolean;
  hasTauriGlobal: boolean;
  maxTouchPoints: number;
}

export function probeBrowserEnvironment(): CapabilityProbeEnv {
  const hasWindow = typeof window !== 'undefined';
  const hasDoc = typeof document !== 'undefined';
  const hasNav = typeof navigator !== 'undefined';

  return {
    hasWindow,
    hasPointerEvent: hasWindow && 'PointerEvent' in window,
    hasWheelEvent: hasWindow && 'WheelEvent' in window,
    hasPointerLock:
      hasDoc && 'pointerLockElement' in document && !!document.documentElement?.requestPointerLock,
    hasTouchEvent: hasWindow && ('TouchEvent' in window || (hasNav && navigator.maxTouchPoints > 0)),
    hasWebkitGesture: hasWindow && 'ongesturestart' in window,
    hasTauriGlobal: hasWindow && '__TAURI_INTERNALS__' in window,
    maxTouchPoints: hasNav ? navigator.maxTouchPoints ?? 0 : 0,
  };
}

export function detectDeviceCapabilities(
  env: CapabilityProbeEnv = probeBrowserEnvironment()
): DeviceCapabilitiesReport {
  const runtime = env.hasTauriGlobal ? 'tauri_desktop' : 'browser';
  const rawMultiFinger = env.hasTauriGlobal || env.maxTouchPoints >= 2;

  const capabilities: Record<string, CapabilityEntry> = {
    mouseMovement: {
      id: 'mouseMovement',
      label: 'Mouse & Pointer Kinematics',
      status: env.hasPointerEvent ? 'available' : 'unavailable',
      reason: env.hasPointerEvent
        ? 'Pointer Events API provides position, delta, speed, and button states.'
        : 'Pointer Events API not detected in current environment.',
    },
    pointerLock: {
      id: 'pointerLock',
      label: 'Pointer Lock (360° Camera)',
      status: env.hasPointerLock ? 'available' : 'unavailable',
      reason: env.hasPointerLock
        ? 'Pointer Lock API supported for continuous camera rotation.'
        : 'Pointer Lock API unavailable; using right-click drag fallback.',
      fallback: 'Right-click + drag camera orbit',
    },
    oneFingerTouchpad: {
      id: 'oneFingerTouchpad',
      label: '1-Finger Touchpad (Move/Tap/Drag)',
      status: env.hasPointerEvent ? 'available' : 'unavailable',
      reason: 'Mapped via standard Pointer Events API from OS cursor.',
    },
    twoFingerScrollSwipe: {
      id: 'twoFingerScrollSwipe',
      label: '2-Finger Touchpad Swipe / Scroll',
      status: env.hasWheelEvent ? 'interpreted' : 'unavailable',
      reason: env.hasWheelEvent
        ? 'Interpreted from smooth WheelEvent deltaX/deltaY.'
        : 'WheelEvent API unavailable.',
      fallback: 'Mouse wheel or click-drag',
    },
    twoFingerPinchSpread: {
      id: 'twoFingerPinchSpread',
      label: '2-Finger Pinch / Spread',
      status: env.hasWebkitGesture || rawMultiFinger
        ? 'available'
        : env.hasWheelEvent
          ? 'interpreted'
          : 'unavailable',
      reason: env.hasWebkitGesture
        ? 'Native browser GestureEvent scale supported.'
        : env.hasWheelEvent
          ? 'Browser translates trackpad pinch into ctrlKey + WheelEvent deltaY; individual finger coords are not exposed.'
          : 'No pinch input channel detected.',
      fallback: 'Mouse wheel zoom / Middle-click toggle',
    },
    twoFingerRotate: {
      id: 'twoFingerRotate',
      label: '2-Finger Rotate',
      status: env.hasWebkitGesture || rawMultiFinger ? 'available' : 'unavailable',
      reason:
        env.hasWebkitGesture || rawMultiFinger
          ? 'Rotation angle exposed via gesture/touch contacts.'
          : 'Standard browser APIs do not expose 2-finger rotation on laptop touchpads.',
      fallback: 'Circular mouse gesture',
    },
    rawFingerPositions: {
      id: 'rawFingerPositions',
      label: 'Raw Multi-Finger Positions (3 & 4 Fingers)',
      status: rawMultiFinger ? 'available' : 'unavailable',
      reason: rawMultiFinger
        ? env.hasTauriGlobal
          ? 'Windows Precision Touchpad native bridge active.'
          : 'Multi-touch hardware contacts available via Touch/Pointer API.'
        : 'Browsers restrict raw 3/4-finger laptop touchpad coordinates for OS gestures.',
      fallback: 'Multi-button mouse combinations or directional swipes',
    },
  };

  return {
    runtime,
    pointerEventsSupported: env.hasPointerEvent,
    wheelEventsSupported: env.hasWheelEvent,
    pointerLockSupported: env.hasPointerLock,
    touchEventsSupported: env.hasTouchEvent,
    webkitGestureSupported: env.hasWebkitGesture,
    nativeTouchpadBridge: env.hasTauriGlobal,
    maxTouchPoints: env.maxTouchPoints,
    capabilities,
  };
}
