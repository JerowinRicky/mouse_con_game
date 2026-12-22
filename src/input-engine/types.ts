export type MouseButtonName =
  | 'left'
  | 'middle'
  | 'right'
  | 'back'
  | 'forward'
  | 'extra1'
  | 'extra2';

export type PointerKind = 'mouse' | 'touch' | 'pen' | 'touchpad' | 'unknown';

export interface Point2D {
  x: number;
  y: number;
}

export interface TrajectoryPoint {
  x: number;
  y: number;
  t: number; // ms timestamp
  speed: number;
  isSimulated: boolean;
}

export interface RawPointerSample {
  x: number;
  y: number;
  dx: number;
  dy: number;
  timestamp: number;
  buttonsBitmask: number;
  pointerType: PointerKind;
  pointerId: number;
  isSimulated: boolean;
}

export interface RawButtonInput {
  button: MouseButtonName;
  pressed: boolean;
  x: number;
  y: number;
  timestamp: number;
  isSimulated: boolean;
}

export interface RawWheelInput {
  deltaX: number;
  deltaY: number;
  deltaZ: number;
  timestamp: number;
  ctrlKey: boolean; // Used by browsers to signal touchpad pinch-zoom
  isSimulated: boolean;
}

export type MouseButtonEventKind =
  | 'down'
  | 'up'
  | 'click'
  | 'double_click'
  | 'triple_click'
  | 'long_press'
  | 'drag_start'
  | 'drag_move'
  | 'drag_end';

export interface MouseButtonEvent {
  button: MouseButtonName;
  kind: MouseButtonEventKind;
  timestamp: number;
  durationMs: number;
  position: Point2D;
  isSimulated: boolean;
}

export interface WheelEventNormalized {
  deltaX: number;
  deltaY: number;
  direction: 'up' | 'down' | 'left' | 'right' | 'none';
  timestamp: number;
  isPinchZoomHint: boolean;
  isSimulated: boolean;
}

export interface MouseKinematics {
  position: Point2D;
  delta: Point2D;
  speed: number; // px/s
  acceleration: number; // px/s^2
  directionRad: number;
  directionDeg: number;
  distanceSinceStop: number;
  totalDistance: number;
  activeDurationMs: number;
  lastMoveTimestamp: number;
  isMoving: boolean;
  isSimulated: boolean;
}

export interface ButtonStateSnapshot {
  pressed: boolean;
  downTimestamp: number | null;
  downPosition: Point2D | null;
  longPressFired: boolean;
  isDragging: boolean;
  clickCount: number;
  lastClickTimestamp: number;
}
