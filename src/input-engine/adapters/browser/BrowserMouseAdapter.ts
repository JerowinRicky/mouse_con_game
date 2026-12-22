import {
  buttonIndexToName,
  type MouseTracker,
} from '@/input-engine/adapters/mouse/MouseTracker';
import type { PointerKind } from '@/input-engine/types';

function mapPointerType(raw: string): PointerKind {
  if (raw === 'mouse' || raw === 'touch' || raw === 'pen') return raw;
  return 'unknown';
}

export class BrowserMouseAdapter {
  private tracker: MouseTracker;
  private target: HTMLElement | Window | null = null;
  private rafId: number | null = null;
  private attached = false;

  constructor(tracker: MouseTracker) {
    this.tracker = tracker;
  }

  attach(target: HTMLElement | Window = window): () => void {
    if (this.attached) this.detach();
    this.target = target;
    this.attached = true;

    const onPointerMove = (e: Event) => {
      const pe = e as PointerEvent;
      this.tracker.processMove({
        x: pe.clientX,
        y: pe.clientY,
        dx: pe.movementX ?? 0,
        dy: pe.movementY ?? 0,
        timestamp: pe.timeStamp || performance.now(),
        buttonsBitmask: pe.buttons,
        pointerType: mapPointerType(pe.pointerType),
        pointerId: pe.pointerId,
        isSimulated: false,
      });
    };

    const onPointerDown = (e: Event) => {
      const pe = e as PointerEvent;
      this.tracker.processButton({
        button: buttonIndexToName(pe.button),
        pressed: true,
        x: pe.clientX,
        y: pe.clientY,
        timestamp: pe.timeStamp || performance.now(),
        isSimulated: false,
      });
    };

    const onPointerUp = (e: Event) => {
      const pe = e as PointerEvent;
      this.tracker.processButton({
        button: buttonIndexToName(pe.button),
        pressed: false,
        x: pe.clientX,
        y: pe.clientY,
        timestamp: pe.timeStamp || performance.now(),
        isSimulated: false,
      });
    };

    const onWheel = (e: Event) => {
      const we = e as WheelEvent;
      this.tracker.processWheel({
        deltaX: we.deltaX,
        deltaY: we.deltaY,
        deltaZ: we.deltaZ,
        timestamp: we.timeStamp || performance.now(),
        ctrlKey: we.ctrlKey,
        isSimulated: false,
      });
    };

    target.addEventListener('pointermove', onPointerMove);
    target.addEventListener('pointerdown', onPointerDown);
    target.addEventListener('pointerup', onPointerUp);
    target.addEventListener('wheel', onWheel, { passive: true });

    const loop = () => {
      if (!this.attached) return;
      this.tracker.tick(performance.now());
      this.rafId = requestAnimationFrame(loop);
    };
    this.rafId = requestAnimationFrame(loop);

    return () => {
      target.removeEventListener('pointermove', onPointerMove);
      target.removeEventListener('pointerdown', onPointerDown);
      target.removeEventListener('pointerup', onPointerUp);
      target.removeEventListener('wheel', onWheel);
      if (this.rafId !== null) {
        cancelAnimationFrame(this.rafId);
        this.rafId = null;
      }
      this.attached = false;
      this.target = null;
    };
  }

  detach(): void {
    this.attached = false;
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    this.target = null;
  }

  isAttached(): boolean {
    return this.attached && this.target !== null;
  }
}
