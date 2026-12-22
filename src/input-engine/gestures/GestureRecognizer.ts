import type { Point2D, TrajectoryPoint } from '@/input-engine/types';

export type DirectionalGesture =
  | 'up'
  | 'down'
  | 'left'
  | 'right'
  | 'up_left'
  | 'up_right'
  | 'down_left'
  | 'down_right';

export type GeometricGesture =
  | 'circle'
  | 'reverse_circle'
  | 'square'
  | 'triangle'
  | 'zigzag'
  | 'wave'
  | 'figure_eight'
  | 'spiral';

export type RecognizedGestureKind =
  | DirectionalGesture
  | GeometricGesture
  | `custom:${string}`;

export interface CustomGestureTemplate {
  id: string;
  name: string;
  points: Point2D[]; // Resampled & normalized
}

export interface RecognitionResult {
  kind: RecognizedGestureKind;
  category: 'directional' | 'geometric' | 'custom';
  confidence: number; // 0..1
  distancePx: number;
  durationMs: number;
  averageSpeed: number;
  peakSpeed: number;
  suddenStop: boolean;
  timestamp: number;
  isSimulated: boolean;
}

export interface RecognizerOptions {
  minDistancePx: number;
  angleToleranceDeg: number;
  minConfidence: number;
}

const DEFAULT_OPTS: RecognizerOptions = {
  minDistancePx: 36,
  angleToleranceDeg: 22.5,
  minConfidence: 0.62,
};

const RESAMPLE_N = 32;

export function pathLength(pts: Point2D[]): number {
  let d = 0;
  for (let i = 1; i < pts.length; i++) {
    d += Math.hypot(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y);
  }
  return d;
}

export function resamplePath(pts: Point2D[], n = RESAMPLE_N): Point2D[] {
  if (pts.length === 0) return [];
  if (pts.length === 1) return Array.from({ length: n }, () => ({ ...pts[0] }));

  const total = pathLength(pts);
  if (total < 1e-4) return Array.from({ length: n }, () => ({ ...pts[0] }));

  const step = total / (n - 1);
  let D = 0;
  const src = pts.map((p) => ({ ...p }));
  const out: Point2D[] = [{ ...src[0] }];

  let i = 1;
  while (i < src.length) {
    const d = Math.hypot(src[i].x - src[i - 1].x, src[i].y - src[i - 1].y);
    if (D + d >= step) {
      const t = (step - D) / d;
      const qx = src[i - 1].x + t * (src[i].x - src[i - 1].x);
      const qy = src[i - 1].y + t * (src[i].y - src[i - 1].y);
      const q = { x: qx, y: qy };
      out.push(q);
      src.splice(i, 0, q);
      D = 0;
      i++;
    } else {
      D += d;
      i++;
    }
  }
  while (out.length < n) {
    out.push({ ...src[src.length - 1] });
  }
  return out.slice(0, n);
}

export function normalizeTemplate(pts: Point2D[]): Point2D[] {
  const resampled = resamplePath(pts, RESAMPLE_N);
  let minX = Infinity,
    maxX = -Infinity,
    minY = Infinity,
    maxY = -Infinity;
  for (const p of resampled) {
    if (p.x < minX) minX = p.x;
    if (p.x > maxX) maxX = p.x;
    if (p.y < minY) minY = p.y;
    if (p.y > maxY) maxY = p.y;
  }
  const w = Math.max(1e-4, maxX - minX);
  const h = Math.max(1e-4, maxY - minY);
  const scale = Math.max(w, h);
  const cx = (minX + maxX) / 2;
  const cy = (minY + maxY) / 2;

  return resampled.map((p) => ({
    x: (p.x - cx) / scale,
    y: (p.y - cy) / scale,
  }));
}

function templateDistance(a: Point2D[], b: Point2D[]): number {
  const n = Math.min(a.length, b.length);
  let sum = 0;
  for (let i = 0; i < n; i++) {
    sum += Math.hypot(a[i].x - b[i].x, a[i].y - b[i].y);
  }
  return sum / Math.max(1, n);
}

function signedWindingRad(pts: Point2D[]): number {
  let cx = 0;
  let cy = 0;
  for (const p of pts) {
    cx += p.x;
    cy += p.y;
  }
  cx /= pts.length;
  cy /= pts.length;

  let totalAngle = 0;
  for (let i = 1; i < pts.length; i++) {
    const a1 = Math.atan2(pts[i - 1].y - cy, pts[i - 1].x - cx);
    const a2 = Math.atan2(pts[i].y - cy, pts[i].x - cx);
    let da = a2 - a1;
    while (da > Math.PI) da -= Math.PI * 2;
    while (da < -Math.PI) da += Math.PI * 2;
    totalAngle += da;
  }
  return totalAngle;
}

export function classifyDirection(dx: number, dy: number): DirectionalGesture {
  // Screen coordinates: +x right, +y down, -y up
  const deg = (Math.atan2(dy, dx) * 180) / Math.PI; // -180..180
  if (deg >= -22.5 && deg < 22.5) return 'right';
  if (deg >= 22.5 && deg < 67.5) return 'down_right';
  if (deg >= 67.5 && deg < 112.5) return 'down';
  if (deg >= 112.5 && deg < 157.5) return 'down_left';
  if (deg >= 157.5 || deg < -157.5) return 'left';
  if (deg >= -157.5 && deg < -112.5) return 'up_left';
  if (deg >= -112.5 && deg < -67.5) return 'up';
  return 'up_right';
}

export class GestureRecognizer {
  private opts: RecognizerOptions;
  private customTemplates: CustomGestureTemplate[] = [];

  constructor(opts?: Partial<RecognizerOptions>) {
    this.opts = { ...DEFAULT_OPTS, ...opts };
  }

  setCustomTemplates(templates: CustomGestureTemplate[]): void {
    this.customTemplates = templates;
  }

  addCustomTemplate(id: string, name: string, rawPoints: Point2D[]): CustomGestureTemplate {
    const tpl: CustomGestureTemplate = {
      id,
      name,
      points: normalizeTemplate(rawPoints),
    };
    this.customTemplates = [...this.customTemplates.filter((t) => t.id !== id), tpl];
    return tpl;
  }

  getCustomTemplates(): CustomGestureTemplate[] {
    return this.customTemplates;
  }

  recognize(trajectory: TrajectoryPoint[]): RecognitionResult | null {
    if (trajectory.length < 2) return null;

    const totalDist = pathLength(trajectory);
    if (totalDist < this.opts.minDistancePx) return null;

    const first = trajectory[0];
    const last = trajectory[trajectory.length - 1];
    const durationMs = Math.max(1, last.t - first.t);
    const averageSpeed = (totalDist / durationMs) * 1000;
    let peakSpeed = 0;
    for (const pt of trajectory) {
      if (pt.speed > peakSpeed) peakSpeed = pt.speed;
    }
    const suddenStop = peakSpeed > 400 && last.speed < peakSpeed * 0.15;
    const isSimulated = trajectory.some((p) => p.isSimulated);

    // 1. Check Custom Templates first (highest specificity)
    if (this.customTemplates.length > 0 && trajectory.length >= 6) {
      const norm = normalizeTemplate(trajectory);
      let bestTpl: CustomGestureTemplate | null = null;
      let bestScore = 0;
      for (const tpl of this.customTemplates) {
        const d = templateDistance(norm, tpl.points);
        const score = Math.max(0, 1 - d / 0.55);
        if (score > bestScore) {
          bestScore = score;
          bestTpl = tpl;
        }
      }
      if (bestTpl && bestScore >= 0.72) {
        return {
          kind: `custom:${bestTpl.id}`,
          category: 'custom',
          confidence: bestScore,
          distancePx: totalDist,
          durationMs,
          averageSpeed,
          peakSpeed,
          suddenStop,
          timestamp: last.t,
          isSimulated,
        };
      }
    }

    const netDx = last.x - first.x;
    const netDy = last.y - first.y;
    const netDist = Math.hypot(netDx, netDy);
    const straightness = netDist / Math.max(1, totalDist);

    // 2. Straight directional swipe
    if (straightness > 0.78) {
      const dir = classifyDirection(netDx, netDy);
      return {
        kind: dir,
        category: 'directional',
        confidence: Math.min(1, straightness),
        distancePx: totalDist,
        durationMs,
        averageSpeed,
        peakSpeed,
        suddenStop,
        timestamp: last.t,
        isSimulated,
      };
    }

    // 3. Geometric shapes (requires sufficient points)
    if (trajectory.length >= 8) {
      const resampled = resamplePath(trajectory, 32);
      const winding = signedWindingRad(resampled);
      const absWinding = Math.abs(winding);
      const closedRatio = netDist / Math.max(1, totalDist);

      // Spiral: large winding (> 1.65 full turns) + changing radius
      if (absWinding > Math.PI * 3.1) {
        return {
          kind: 'spiral',
          category: 'geometric',
          confidence: Math.min(0.95, absWinding / (Math.PI * 4)),
          distancePx: totalDist,
          durationMs,
          averageSpeed,
          peakSpeed,
          suddenStop,
          timestamp: last.t,
          isSimulated,
        };
      }

      // Circle vs Reverse Circle (closed loop, ~2*PI winding)
      if (absWinding > Math.PI * 1.45 && closedRatio < 0.35) {
        // Count sharp corners to distinguish circle vs square/triangle
        const corners = countSharpCorners(resampled, 52);
        if (corners === 3) {
          return {
            kind: 'triangle',
            category: 'geometric',
            confidence: 0.82,
            distancePx: totalDist,
            durationMs,
            averageSpeed,
            peakSpeed,
            suddenStop,
            timestamp: last.t,
            isSimulated,
          };
        }
        if (corners === 4) {
          return {
            kind: 'square',
            category: 'geometric',
            confidence: 0.84,
            distancePx: totalDist,
            durationMs,
            averageSpeed,
            peakSpeed,
            suddenStop,
            timestamp: last.t,
            isSimulated,
          };
        }

        return {
          kind: winding > 0 ? 'circle' : 'reverse_circle',
          category: 'geometric',
          confidence: Math.min(0.96, 1 - closedRatio),
          distancePx: totalDist,
          durationMs,
          averageSpeed,
          peakSpeed,
          suddenStop,
          timestamp: last.t,
          isSimulated,
        };
      }

      // Figure eight: closed loop with low net winding (two opposite lobes cancel out)
      if (closedRatio < 0.25 && absWinding < Math.PI * 0.9 && totalDist > 120) {
        return {
          kind: 'figure_eight',
          category: 'geometric',
          confidence: 0.78,
          distancePx: totalDist,
          durationMs,
          averageSpeed,
          peakSpeed,
          suddenStop,
          timestamp: last.t,
          isSimulated,
        };
      }

      // Zigzag vs Wave: multiple direction reversals along an axis
      const reversals = countYReversals(resampled);
      if (reversals >= 3) {
        const corners = countSharpCorners(resampled, 55);
        return {
          kind: corners >= 2 ? 'zigzag' : 'wave',
          category: 'geometric',
          confidence: Math.min(0.92, 0.65 + reversals * 0.06),
          distancePx: totalDist,
          durationMs,
          averageSpeed,
          peakSpeed,
          suddenStop,
          timestamp: last.t,
          isSimulated,
        };
      }
    }

    // Fallback directional if net displacement is still meaningful
    if (netDist >= this.opts.minDistancePx * 0.75) {
      return {
        kind: classifyDirection(netDx, netDy),
        category: 'directional',
        confidence: Math.max(0.5, straightness),
        distancePx: totalDist,
        durationMs,
        averageSpeed,
        peakSpeed,
        suddenStop,
        timestamp: last.t,
        isSimulated,
      };
    }

    return null;
  }
}

function countSharpCorners(pts: Point2D[], angleThreshDeg: number): number {
  let count = 0;
  let cooldown = 0;
  for (let i = 2; i < pts.length - 2; i++) {
    if (cooldown > 0) {
      cooldown--;
      continue;
    }
    const v1x = pts[i].x - pts[i - 2].x;
    const v1y = pts[i].y - pts[i - 2].y;
    const v2x = pts[i + 2].x - pts[i].x;
    const v2y = pts[i + 2].y - pts[i].y;
    const m1 = Math.hypot(v1x, v1y);
    const m2 = Math.hypot(v2x, v2y);
    if (m1 < 1e-3 || m2 < 1e-3) continue;
    const cos = Math.max(-1, Math.min(1, (v1x * v2x + v1y * v2y) / (m1 * m2)));
    const deg = (Math.acos(cos) * 180) / Math.PI;
    if (deg >= angleThreshDeg) {
      count++;
      cooldown = 3;
    }
  }
  return count;
}

function countYReversals(pts: Point2D[]): number {
  let reversals = 0;
  let lastSign = 0;
  for (let i = 1; i < pts.length; i++) {
    const dy = pts[i].y - pts[i - 1].y;
    if (Math.abs(dy) < 2) continue;
    const sign = dy > 0 ? 1 : -1;
    if (lastSign !== 0 && sign !== lastSign) {
      reversals++;
    }
    lastSign = sign;
  }
  return reversals;
}
