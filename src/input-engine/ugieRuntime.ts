import { MouseTracker } from '@/input-engine/adapters/mouse/MouseTracker';
import { BrowserMouseAdapter } from '@/input-engine/adapters/browser/BrowserMouseAdapter';
import { TouchpadTracker } from '@/input-engine/adapters/touchpad/TouchpadTracker';
import {
  detectDeviceCapabilities,
  type DeviceCapabilitiesReport,
} from '@/input-engine/adapters/touchpad/CapabilityDetector';
import {
  GestureRecognizer,
  type CustomGestureTemplate,
  type RecognitionResult,
} from '@/input-engine/gestures/GestureRecognizer';
import { SequenceTracker } from '@/input-engine/combinations/CombinationEngine';

const CUSTOM_TEMPLATES_STORAGE_KEY = 'gesture_city_custom_templates_v1';

class UGIERuntime {
  readonly mouseTracker: MouseTracker;
  readonly mouseAdapter: BrowserMouseAdapter;
  readonly touchpadTracker: TouchpadTracker;
  readonly recognizer: GestureRecognizer;
  readonly sequenceTracker: SequenceTracker;
  readonly capabilities: DeviceCapabilitiesReport;

  private lastRecognition: RecognitionResult | null = null;
  private initialized = false;
  private cleanupFn: (() => void) | null = null;
  private gestureListeners = new Set<(res: RecognitionResult) => void>();

  constructor() {
    this.mouseTracker = new MouseTracker();
    this.mouseAdapter = new BrowserMouseAdapter(this.mouseTracker);
    this.touchpadTracker = new TouchpadTracker();
    this.recognizer = new GestureRecognizer();
    this.sequenceTracker = new SequenceTracker();
    this.capabilities = detectDeviceCapabilities();

    this.loadSavedTemplates();

    // Forward wheel events to touchpad interpreter as well
    this.mouseTracker.onWheelEvent((w) => {
      this.touchpadTracker.processInterpretedWheel(
        w.deltaX,
        w.deltaY,
        w.isPinchZoomHint,
        w.timestamp,
        w.isSimulated
      );
    });
  }

  init(): () => void {
    if (this.initialized && this.cleanupFn) return this.cleanupFn;
    this.initialized = true;
    const detachMouse = this.mouseAdapter.attach(window);

    // Periodically evaluate trajectory for gesture recognition when stroke pauses or finishes
    let lastEvaluatedLen = 0;
    const interval = window.setInterval(() => {
      const traj = this.mouseTracker.getTrajectory();
      const k = this.mouseTracker.getKinematics();
      if (traj.length >= 4 && (!k.isMoving || traj.length !== lastEvaluatedLen)) {
        const recent = traj.slice(-48);
        const res = this.recognizer.recognize(recent);
        if (res && res.timestamp !== this.lastRecognition?.timestamp) {
          this.lastRecognition = res;
          this.sequenceTracker.record(res.kind, res.timestamp);
          for (const cb of this.gestureListeners) cb(res);
        }
        lastEvaluatedLen = traj.length;
      }
    }, 90);

    this.cleanupFn = () => {
      detachMouse();
      window.clearInterval(interval);
      this.initialized = false;
    };
    return this.cleanupFn;
  }

  onGestureRecognized(cb: (res: RecognitionResult) => void): () => void {
    this.gestureListeners.add(cb);
    return () => this.gestureListeners.delete(cb);
  }

  getLastRecognition(): RecognitionResult | null {
    return this.lastRecognition;
  }

  saveCustomTemplate(name: string, points: { x: number; y: number }[]): CustomGestureTemplate {
    const id = name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '_')
      .replace(/^_|_$/g, '') || `custom_${Date.now()}`;
    const tpl = this.recognizer.addCustomTemplate(id, name, points);
    this.persistTemplates();
    return tpl;
  }

  private loadSavedTemplates(): void {
    try {
      const raw = localStorage.getItem(CUSTOM_TEMPLATES_STORAGE_KEY);
      if (!raw) return;
      const parsed = JSON.parse(raw) as CustomGestureTemplate[];
      if (Array.isArray(parsed)) {
        this.recognizer.setCustomTemplates(parsed);
      }
    } catch {
      // Ignore corrupt storage
    }
  }

  private persistTemplates(): void {
    try {
      localStorage.setItem(
        CUSTOM_TEMPLATES_STORAGE_KEY,
        JSON.stringify(this.recognizer.getCustomTemplates())
      );
    } catch {
      // Ignore storage quota errors
    }
  }
}

export const ugie = new UGIERuntime();
