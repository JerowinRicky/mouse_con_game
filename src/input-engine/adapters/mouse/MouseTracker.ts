import type {
  ButtonStateSnapshot,
  MouseButtonEvent,
  MouseButtonName,
  MouseKinematics,
  Point2D,
  RawButtonInput,
  RawPointerSample,
  RawWheelInput,
  TrajectoryPoint,
  WheelEventNormalized,
} from '@/input-engine/types';

export interface MouseTrackerConfig {
  multiClickIntervalMs: number;
  longPressThresholdMs: number;
  dragThresholdPx: number;
  stopTimeoutMs: number;
  maxTrajectoryPoints: number;
}

const DEFAULT_CONFIG: MouseTrackerConfig = {
  multiClickIntervalMs: 320,
  longPressThresholdMs: 420,
  dragThresholdPx: 6,
  stopTimeoutMs: 120,
  maxTrajectoryPoints: 256,
};

const ALL_BUTTONS: MouseButtonName[] = [
  'left',
  'middle',
  'right',
  'back',
  'forward',
  'extra1',
  'extra2',
];

export function buttonIndexToName(buttonIndex: number): MouseButtonName {
  switch (buttonIndex) {
    case 0:
      return 'left';
    case 1:
      return 'middle';
    case 2:
      return 'right';
    case 3:
      return 'back';
    case 4:
      return 'forward';
    case 5:
      return 'extra1';
    default:
      return 'extra2';
  }
}

export class MouseTracker {
  private config: MouseTrackerConfig;
  private kinematics: MouseKinematics;
  private trajectory: TrajectoryPoint[] = [];
  private buttons: Record<MouseButtonName, ButtonStateSnapshot>;
  private buttonListeners = new Set<(ev: MouseButtonEvent) => void>();
  private wheelListeners = new Set<(ev: WheelEventNormalized) => void>();
  private moveListeners = new Set<(k: MouseKinematics, pts: TrajectoryPoint[]) => void>();
  private moveStartTime = 0;

  constructor(config?: Partial<MouseTrackerConfig>) {
    this.config = { ...DEFAULT_CONFIG, ...config };
    this.kinematics = {
      position: { x: 0, y: 0 },
      delta: { x: 0, y: 0 },
      speed: 0,
      acceleration: 0,
      directionRad: 0,
      directionDeg: 0,
      distanceSinceStop: 0,
      totalDistance: 0,
      activeDurationMs: 0,
      lastMoveTimestamp: 0,
      isMoving: false,
      isSimulated: false,
    };

    this.buttons = {} as Record<MouseButtonName, ButtonStateSnapshot>;
    for (const b of ALL_BUTTONS) {
      this.buttons[b] = {
        pressed: false,
        downTimestamp: null,
        downPosition: null,
        longPressFired: false,
        isDragging: false,
        clickCount: 0,
        lastClickTimestamp: 0,
      };
    }
  }

  onButtonEvent(cb: (ev: MouseButtonEvent) => void): () => void {
    this.buttonListeners.add(cb);
    return () => this.buttonListeners.delete(cb);
  }

  onWheelEvent(cb: (ev: WheelEventNormalized) => void): () => void {
    this.wheelListeners.add(cb);
    return () => this.wheelListeners.delete(cb);
  }

  onMove(cb: (k: MouseKinematics, pts: TrajectoryPoint[]) => void): () => void {
    this.moveListeners.add(cb);
    return () => this.moveListeners.delete(cb);
  }

  processMove(sample: RawPointerSample): MouseKinematics {
    const prev = this.kinematics;
    const dtMs =
      prev.lastMoveTimestamp > 0
        ? Math.max(1, sample.timestamp - prev.lastMoveTimestamp)
        : 16;
    const dtSec = dtMs / 1000;

    const dx =
      sample.dx !== 0 || sample.dy !== 0
        ? sample.dx
        : prev.lastMoveTimestamp > 0
          ? sample.x - prev.position.x
          : 0;
    const dy =
      sample.dx !== 0 || sample.dy !== 0
        ? sample.dy
        : prev.lastMoveTimestamp > 0
          ? sample.y - prev.position.y
          : 0;

    const stepDist = Math.hypot(dx, dy);
    const speed = stepDist / dtSec;
    const acceleration = (speed - prev.speed) / dtSec;
    const directionRad = stepDist > 0.001 ? Math.atan2(dy, dx) : prev.directionRad;
    const directionDeg = (directionRad * 180) / Math.PI;

    const restarted =
      !prev.isMoving || sample.timestamp - prev.lastMoveTimestamp > this.config.stopTimeoutMs;
    if (restarted && stepDist > 0.2) {
      this.moveStartTime = sample.timestamp;
    }

    const distanceSinceStop = restarted ? stepDist : prev.distanceSinceStop + stepDist;
    const activeDurationMs =
      this.moveStartTime > 0 ? Math.max(0, sample.timestamp - this.moveStartTime) : 0;

    this.kinematics = {
      position: { x: sample.x, y: sample.y },
      delta: { x: dx, y: dy },
      speed,
      acceleration,
      directionRad,
      directionDeg,
      distanceSinceStop,
      totalDistance: prev.totalDistance + stepDist,
      activeDurationMs,
      lastMoveTimestamp: sample.timestamp,
      isMoving: stepDist > 0.2,
      isSimulated: sample.isSimulated,
    };

    if (stepDist > 0.2) {
      this.trajectory.push({
        x: sample.x,
        y: sample.y,
        t: sample.timestamp,
        speed,
        isSimulated: sample.isSimulated,
      });
      if (this.trajectory.length > this.config.maxTrajectoryPoints) {
        this.trajectory.shift();
      }
    }

    // Check drag initiation / continuation for pressed buttons
    for (const bName of ALL_BUTTONS) {
      const b = this.buttons[bName];
      if (!b.pressed || !b.downPosition) continue;
      const distFromDown = Math.hypot(
        sample.x - b.downPosition.x,
        sample.y - b.downPosition.y
      );
      if (!b.isDragging && distFromDown >= this.config.dragThresholdPx) {
        b.isDragging = true;
        this.emitButton({
          button: bName,
          kind: 'drag_start',
          timestamp: sample.timestamp,
          durationMs: b.downTimestamp ? sample.timestamp - b.downTimestamp : 0,
          position: { x: sample.x, y: sample.y },
          isSimulated: sample.isSimulated,
        });
      } else if (b.isDragging) {
        this.emitButton({
          button: bName,
          kind: 'drag_move',
          timestamp: sample.timestamp,
          durationMs: b.downTimestamp ? sample.timestamp - b.downTimestamp : 0,
          position: { x: sample.x, y: sample.y },
          isSimulated: sample.isSimulated,
        });
      }
    }

    for (const cb of this.moveListeners) {
      cb(this.kinematics, this.trajectory);
    }

    return this.kinematics;
  }

  processButton(input: RawButtonInput): void {
    const b = this.buttons[input.button];
    const pos: Point2D = { x: input.x, y: input.y };

    if (input.pressed) {
      if (b.pressed) return;
      b.pressed = true;
      b.downTimestamp = input.timestamp;
      b.downPosition = pos;
      b.longPressFired = false;
      b.isDragging = false;

      this.emitButton({
        button: input.button,
        kind: 'down',
        timestamp: input.timestamp,
        durationMs: 0,
        position: pos,
        isSimulated: input.isSimulated,
      });
    } else {
      if (!b.pressed) return;
      const durationMs = b.downTimestamp !== null ? input.timestamp - b.downTimestamp : 0;
      const wasDragging = b.isDragging;
      b.pressed = false;
      b.downTimestamp = null;
      b.downPosition = null;
      b.isDragging = false;

      this.emitButton({
        button: input.button,
        kind: 'up',
        timestamp: input.timestamp,
        durationMs,
        position: pos,
        isSimulated: input.isSimulated,
      });

      if (wasDragging) {
        this.emitButton({
          button: input.button,
          kind: 'drag_end',
          timestamp: input.timestamp,
          durationMs,
          position: pos,
          isSimulated: input.isSimulated,
        });
        return;
      }

      // Click / Double / Triple click detection
      if (durationMs < this.config.longPressThresholdMs) {
        const withinMulti =
          input.timestamp - b.lastClickTimestamp <= this.config.multiClickIntervalMs;
        b.clickCount = withinMulti ? b.clickCount + 1 : 1;
        b.lastClickTimestamp = input.timestamp;

        this.emitButton({
          button: input.button,
          kind: 'click',
          timestamp: input.timestamp,
          durationMs,
          position: pos,
          isSimulated: input.isSimulated,
        });

        if (b.clickCount === 2) {
          this.emitButton({
            button: input.button,
            kind: 'double_click',
            timestamp: input.timestamp,
            durationMs,
            position: pos,
            isSimulated: input.isSimulated,
          });
        } else if (b.clickCount >= 3) {
          this.emitButton({
            button: input.button,
            kind: 'triple_click',
            timestamp: input.timestamp,
            durationMs,
            position: pos,
            isSimulated: input.isSimulated,
          });
          b.clickCount = 0;
        }
      }
    }
  }

  /**
   * Call periodically (e.g. each animation frame or test tick) to evaluate
   * long-press thresholds and movement stop timeouts.
   */
  tick(nowTimestamp: number): void {
    if (
      this.kinematics.isMoving &&
      nowTimestamp - this.kinematics.lastMoveTimestamp > this.config.stopTimeoutMs
    ) {
      this.kinematics = {
        ...this.kinematics,
        speed: 0,
        acceleration: 0,
        delta: { x: 0, y: 0 },
        isMoving: false,
      };
    }

    for (const bName of ALL_BUTTONS) {
      const b = this.buttons[bName];
      if (
        b.pressed &&
        !b.longPressFired &&
        !b.isDragging &&
        b.downTimestamp !== null &&
        nowTimestamp - b.downTimestamp >= this.config.longPressThresholdMs
      ) {
        b.longPressFired = true;
        this.emitButton({
          button: bName,
          kind: 'long_press',
          timestamp: nowTimestamp,
          durationMs: nowTimestamp - b.downTimestamp,
          position: b.downPosition ?? this.kinematics.position,
          isSimulated: this.kinematics.isSimulated,
        });
      }
    }
  }

  processWheel(input: RawWheelInput): WheelEventNormalized {
    let direction: WheelEventNormalized['direction'] = 'none';
    if (Math.abs(input.deltaY) >= Math.abs(input.deltaX)) {
      if (input.deltaY < 0) direction = 'up';
      else if (input.deltaY > 0) direction = 'down';
    } else {
      if (input.deltaX < 0) direction = 'left';
      else if (input.deltaX > 0) direction = 'right';
    }

    const normalized: WheelEventNormalized = {
      deltaX: input.deltaX,
      deltaY: input.deltaY,
      direction,
      timestamp: input.timestamp,
      isPinchZoomHint: input.ctrlKey,
      isSimulated: input.isSimulated,
    };

    for (const cb of this.wheelListeners) {
      cb(normalized);
    }
    return normalized;
  }

  getKinematics(): MouseKinematics {
    return this.kinematics;
  }

  getTrajectory(): TrajectoryPoint[] {
    return this.trajectory;
  }

  clearTrajectory(): void {
    this.trajectory = [];
  }

  getButtonStates(): Record<MouseButtonName, ButtonStateSnapshot> {
    return this.buttons;
  }

  private emitButton(ev: MouseButtonEvent): void {
    for (const cb of this.buttonListeners) {
      cb(ev);
    }
  }
}
