import { useEffect, useRef, useState } from 'react';
import {
  Activity,
  ArrowLeft,
  Circle,
  Play,
  RotateCcw,
  Save,
  Square,
  Trash2,
} from 'lucide-react';
import { useGameStore } from '@/store/gameStore';
import { ugie } from '@/input-engine/ugieRuntime';
import type {
  MouseButtonEvent,
  MouseKinematics,
  Point2D,
  TrajectoryPoint,
  WheelEventNormalized,
} from '@/input-engine/types';
import type { RecognitionResult } from '@/input-engine/gestures/GestureRecognizer';
import type { TouchpadGestureEvent } from '@/input-engine/adapters/touchpad/TouchpadTracker';

interface ClickPulse {
  x: number;
  y: number;
  color: string;
  startTime: number;
  label: string;
}

export function LiveInputStudio() {
  const setScreen = useGameStore((s) => s.setScreen);
  const hasStartedGame = useGameStore((s) => s.hasStartedGame);

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [kinematics, setKinematics] = useState<MouseKinematics>(() =>
    ugie.mouseTracker.getKinematics()
  );
  const [lastGesture, setLastGesture] = useState<RecognitionResult | null>(() =>
    ugie.getLastRecognition()
  );
  const [lastWheel, setLastWheel] = useState<WheelEventNormalized | null>(null);
  const [lastTouchpad, setLastTouchpad] = useState<TouchpadGestureEvent | null>(null);
  const [activeButtons, setActiveButtons] = useState<string[]>([]);

  // Recording state
  const [isRecording, setIsRecording] = useState(false);
  const [recordedPoints, setRecordedPoints] = useState<TrajectoryPoint[]>([]);
  const [customName, setCustomName] = useState('Custom Slash');
  const [savedNotice, setSavedNotice] = useState<string | null>(null);
  const [replayProgress, setReplayProgress] = useState<number | null>(null);

  const isRecordingRef = useRef(false);
  const recordedRef = useRef<TrajectoryPoint[]>([]);
  const pulsesRef = useRef<ClickPulse[]>([]);
  const replayProgressRef = useRef<number | null>(null);

  useEffect(() => {
    isRecordingRef.current = isRecording;
  }, [isRecording]);

  useEffect(() => {
    replayProgressRef.current = replayProgress;
  }, [replayProgress]);

  useEffect(() => {
    ugie.init();

    const unsubMove = ugie.mouseTracker.onMove((k) => {
      setKinematics(k);
      if (isRecordingRef.current && canvasRef.current) {
        const rect = canvasRef.current.getBoundingClientRect();
        const lx = k.position.x - rect.left;
        const ly = k.position.y - rect.top;
        if (lx >= 0 && ly >= 0 && lx <= rect.width && ly <= rect.height) {
          const pt: TrajectoryPoint = {
            x: lx,
            y: ly,
            t: k.lastMoveTimestamp,
            speed: k.speed,
            isSimulated: k.isSimulated,
          };
          recordedRef.current = [...recordedRef.current, pt];
          setRecordedPoints(recordedRef.current);
        }
      }
    });

    const unsubBtn = ugie.mouseTracker.onButtonEvent((ev: MouseButtonEvent) => {
      const states = ugie.mouseTracker.getButtonStates();
      setActiveButtons(
        Object.entries(states)
          .filter(([, v]) => v.pressed)
          .map(([k]) => k)
      );

      if (canvasRef.current && (ev.kind === 'down' || ev.kind === 'double_click' || ev.kind === 'long_press')) {
        const rect = canvasRef.current.getBoundingClientRect();
        pulsesRef.current.push({
          x: ev.position.x - rect.left,
          y: ev.position.y - rect.top,
          color:
            ev.kind === 'long_press'
              ? '#22c55e'
              : ev.kind === 'double_click'
                ? '#f59e0b'
                : '#38bdf8',
          startTime: performance.now(),
          label: `${ev.button} ${ev.kind}`,
        });
      }
    });

    const unsubWheel = ugie.mouseTracker.onWheelEvent((w) => setLastWheel(w));
    const unsubTp = ugie.touchpadTracker.onGesture((g) => setLastTouchpad(g));
    const unsubGest = ugie.onGestureRecognized((res) => {
      setLastGesture(res);
      if (canvasRef.current) {
        const rect = canvasRef.current.getBoundingClientRect();
        const k = ugie.mouseTracker.getKinematics();
        pulsesRef.current.push({
          x: k.position.x - rect.left,
          y: k.position.y - rect.top,
          color: '#22c55e',
          startTime: performance.now(),
          label: `${res.kind} (${Math.round(res.confidence * 100)}%)`,
        });
      }
    });

    // Render loop for the live visualization canvas
    let raf = 0;
    const render = () => {
      const canvas = canvasRef.current;
      if (canvas) {
        const dpr = window.devicePixelRatio || 1;
        const rect = canvas.getBoundingClientRect();
        if (canvas.width !== Math.floor(rect.width * dpr) || canvas.height !== Math.floor(rect.height * dpr)) {
          canvas.width = Math.floor(rect.width * dpr);
          canvas.height = Math.floor(rect.height * dpr);
        }
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.save();
          ctx.scale(dpr, dpr);
          ctx.clearRect(0, 0, rect.width, rect.height);

          // Subtle studio grid
          ctx.strokeStyle = 'rgba(51, 65, 85, 0.35)';
          ctx.lineWidth = 1;
          for (let gx = 0; gx < rect.width; gx += 40) {
            ctx.beginPath();
            ctx.moveTo(gx, 0);
            ctx.lineTo(gx, rect.height);
            ctx.stroke();
          }
          for (let gy = 0; gy < rect.height; gy += 40) {
            ctx.beginPath();
            ctx.moveTo(0, gy);
            ctx.lineTo(rect.width, gy);
            ctx.stroke();
          }

          // Live blue cursor trail
          const traj = ugie.mouseTracker.getTrajectory();
          if (traj.length > 1) {
            for (let i = 1; i < traj.length; i++) {
              const p0 = traj[i - 1];
              const p1 = traj[i];
              const alpha = (i / traj.length) * 0.9;
              ctx.strokeStyle = `rgba(56, 189, 248, ${alpha})`;
              ctx.lineWidth = 2 + (i / traj.length) * 2;
              ctx.beginPath();
              ctx.moveTo(p0.x - rect.left, p0.y - rect.top);
              ctx.lineTo(p1.x - rect.left, p1.y - rect.top);
              ctx.stroke();
            }
          }

          // Recorded trace (cyan-to-rose gradient like reference studio)
          const recPts = recordedRef.current;
          if (recPts.length > 1) {
            const maxIdx =
              replayProgressRef.current !== null
                ? Math.max(1, Math.floor(recPts.length * replayProgressRef.current))
                : recPts.length;
            for (let i = 1; i < maxIdx; i++) {
              const ratio = i / recPts.length;
              ctx.strokeStyle = `rgb(${Math.round(56 + ratio * 190)}, ${Math.round(189 - ratio * 110)}, ${Math.round(248 - ratio * 120)})`;
              ctx.lineWidth = 2.5;
              ctx.beginPath();
              ctx.moveTo(recPts[i - 1].x, recPts[i - 1].y);
              ctx.lineTo(recPts[i].x, recPts[i].y);
              ctx.stroke();
            }
            // Start & end markers
            ctx.fillStyle = '#38bdf8';
            ctx.beginPath();
            ctx.arc(recPts[0].x, recPts[0].y, 4, 0, Math.PI * 2);
            ctx.fill();
            const endPt = recPts[maxIdx - 1];
            ctx.fillStyle = '#f43f5e';
            ctx.beginPath();
            ctx.arc(endPt.x, endPt.y, 4.5, 0, Math.PI * 2);
            ctx.fill();
          }

          // Live cursor + direction arrow
          const k = ugie.mouseTracker.getKinematics();
          const cx = k.position.x - rect.left;
          const cy = k.position.y - rect.top;
          if (cx >= 0 && cy >= 0 && cx <= rect.width && cy <= rect.height) {
            ctx.fillStyle = '#38bdf8';
            ctx.beginPath();
            ctx.arc(cx, cy, 5, 0, Math.PI * 2);
            ctx.fill();

            if (k.isMoving && k.speed > 20) {
              const vecLen = Math.min(56, 14 + k.speed * 0.03);
              const vx = cx + Math.cos(k.directionRad) * vecLen;
              const vy = cy + Math.sin(k.directionRad) * vecLen;
              ctx.strokeStyle = '#22d3ee';
              ctx.lineWidth = 2;
              ctx.beginPath();
              ctx.moveTo(cx, cy);
              ctx.lineTo(vx, vy);
              ctx.stroke();
            }
          }

          // Expanding click / gesture pulses
          const now = performance.now();
          pulsesRef.current = pulsesRef.current.filter((p) => now - p.startTime < 750);
          for (const p of pulsesRef.current) {
            const prog = (now - p.startTime) / 750;
            const r = 8 + prog * 42;
            ctx.strokeStyle = p.color;
            ctx.globalAlpha = 1 - prog;
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
            ctx.stroke();
            ctx.globalAlpha = 1 - prog;
            ctx.fillStyle = p.color;
            ctx.font = '11px monospace';
            ctx.fillText(p.label, p.x + 12, p.y - 8);
            ctx.globalAlpha = 1;
          }

          ctx.restore();
        }
      }
      raf = requestAnimationFrame(render);
    };
    raf = requestAnimationFrame(render);

    return () => {
      cancelAnimationFrame(raf);
      unsubMove();
      unsubBtn();
      unsubWheel();
      unsubTp();
      unsubGest();
    };
  }, []);

  const handleStartRecording = () => {
    recordedRef.current = [];
    setRecordedPoints([]);
    setReplayProgress(null);
    setSavedNotice(null);
    setIsRecording(true);
  };

  const handleStopRecording = () => {
    setIsRecording(false);
    if (recordedRef.current.length >= 4) {
      const res = ugie.recognizer.recognize(recordedRef.current);
      if (res) setLastGesture(res);
    }
  };

  const handleReplay = () => {
    if (recordedPoints.length < 2) return;
    setReplayProgress(0.02);
    const start = performance.now();
    const duration = 1200;
    const step = () => {
      const p = Math.min(1, (performance.now() - start) / duration);
      setReplayProgress(p);
      if (p < 1) requestAnimationFrame(step);
      else setTimeout(() => setReplayProgress(null), 400);
    };
    requestAnimationFrame(step);
  };

  const handleSaveGesture = () => {
    if (recordedPoints.length < 4) return;
    const pts: Point2D[] = recordedPoints.map((p) => ({ x: p.x, y: p.y }));
    const tpl = ugie.saveCustomTemplate(customName, pts);
    setSavedNotice(`Saved custom gesture "${tpl.name}" (custom:${tpl.id})`);
  };

  const caps = Object.values(ugie.capabilities.capabilities);

  return (
    <div className="fixed inset-0 z-40 bg-slate-950 flex flex-col overflow-hidden">
      {/* Header */}
      <header className="flex items-center justify-between px-6 py-3.5 border-b border-slate-800 bg-slate-950/90">
        <div className="flex items-center gap-3">
          <button
            onClick={() => setScreen(hasStartedGame ? 'playing' : 'main_menu')}
            className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-xl bg-slate-900 border border-slate-800 hover:border-cyan-500/50 text-sm text-slate-200 cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            Back
          </button>
          <div className="flex items-center gap-2">
            <Activity className="w-5 h-5 text-cyan-400" />
            <h1 className="text-lg font-bold text-white tracking-wide">
              LIVE INPUT STUDIO
            </h1>
          </div>
        </div>

        <div className="flex items-center gap-2 text-xs">
          <span className="px-2.5 py-1 rounded-full bg-slate-900 border border-slate-800 text-slate-300">
            Runtime:{' '}
            <strong className="text-cyan-300 uppercase">
              {ugie.capabilities.runtime}
            </strong>
          </span>
          <button
            onClick={() => setScreen('controls')}
            className="px-3 py-1.5 rounded-xl bg-cyan-500/15 border border-cyan-400/40 text-cyan-300 hover:bg-cyan-500/25 cursor-pointer"
          >
            Open Control Editor
          </button>
        </div>
      </header>

      {/* Main Content */}
      <div className="flex-1 grid grid-cols-1 lg:grid-cols-12 min-h-0">
        {/* Interactive Canvas Area */}
        <div className="lg:col-span-8 flex flex-col p-4 gap-3 min-h-0">
          <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 rounded-xl bg-slate-900/70 border border-slate-800">
            <div className="flex items-center gap-2">
              {!isRecording ? (
                <button
                  onClick={handleStartRecording}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-rose-500/20 border border-rose-500/50 text-rose-300 text-xs font-semibold cursor-pointer"
                >
                  <Circle className="w-3.5 h-3.5 fill-rose-400" />
                  Start Recording
                </button>
              ) : (
                <button
                  onClick={handleStopRecording}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-500/20 border border-amber-400/60 text-amber-300 text-xs font-semibold cursor-pointer"
                >
                  <Square className="w-3.5 h-3.5 fill-amber-400" />
                  Stop Recording ({recordedPoints.length} pts)
                </button>
              )}

              <button
                onClick={handleReplay}
                disabled={recordedPoints.length < 2}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-800 text-slate-200 disabled:opacity-40 text-xs cursor-pointer"
              >
                <Play className="w-3.5 h-3.5" />
                Replay
              </button>

              <button
                onClick={() => {
                  recordedRef.current = [];
                  setRecordedPoints([]);
                  ugie.mouseTracker.clearTrajectory();
                }}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-800 text-slate-300 text-xs cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                Clear
              </button>
            </div>

            <div className="flex items-center gap-2">
              <input
                type="text"
                value={customName}
                onChange={(e) => setCustomName(e.target.value)}
                placeholder="Gesture name..."
                className="px-2.5 py-1 rounded-lg bg-slate-950 border border-slate-700 text-xs text-white w-36"
              />
              <button
                onClick={handleSaveGesture}
                disabled={recordedPoints.length < 4}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-500/20 border border-emerald-500/50 text-emerald-300 disabled:opacity-40 text-xs font-semibold cursor-pointer"
              >
                <Save className="w-3.5 h-3.5" />
                Save Gesture
              </button>
            </div>
          </div>

          {savedNotice && (
            <div className="px-3 py-1.5 rounded-lg bg-emerald-500/15 border border-emerald-500/40 text-emerald-300 text-xs">
              {savedNotice}
            </div>
          )}

          <div className="relative flex-1 rounded-2xl border border-slate-800 bg-slate-900/50 overflow-hidden min-h-[300px]">
            <canvas ref={canvasRef} className="w-full h-full block cursor-crosshair" />
            <div className="absolute bottom-3 left-3 pointer-events-none px-3 py-1.5 rounded-lg bg-slate-950/80 border border-slate-800 text-[11px] text-slate-400">
              Move mouse, click, drag, or draw shapes inside this arena to inspect live telemetry
            </div>
          </div>
        </div>

        {/* Live Diagnostics & Capabilities */}
        <aside className="lg:col-span-4 border-l border-slate-800 bg-slate-900/40 p-4 overflow-y-auto space-y-4">
          {/* Live Telemetry */}
          <div className="p-4 rounded-xl bg-slate-950/80 border border-slate-800 space-y-2.5">
            <div className="flex items-center justify-between">
              <h2 className="text-xs font-semibold uppercase tracking-wider text-cyan-400">
                Live Diagnostics
              </h2>
              <button
                onClick={() => ugie.mouseTracker.clearTrajectory()}
                className="text-[11px] text-slate-400 hover:text-white inline-flex items-center gap-1 cursor-pointer"
              >
                <RotateCcw className="w-3 h-3" /> Reset Trail
              </button>
            </div>

            <div className="grid grid-cols-2 gap-2 text-xs">
              <div className="p-2 rounded-lg bg-slate-900/80">
                <div className="text-slate-400 text-[10px]">Position</div>
                <div className="font-mono text-white">
                  {kinematics.position.x.toFixed(0)}, {kinematics.position.y.toFixed(0)}
                </div>
              </div>
              <div className="p-2 rounded-lg bg-slate-900/80">
                <div className="text-slate-400 text-[10px]">Speed</div>
                <div className="font-mono text-cyan-300">
                  {kinematics.speed.toFixed(0)} px/s
                </div>
              </div>
              <div className="p-2 rounded-lg bg-slate-900/80">
                <div className="text-slate-400 text-[10px]">Direction</div>
                <div className="font-mono text-white">
                  {kinematics.directionDeg.toFixed(0)}°
                </div>
              </div>
              <div className="p-2 rounded-lg bg-slate-900/80">
                <div className="text-slate-400 text-[10px]">Distance</div>
                <div className="font-mono text-white">
                  {kinematics.distanceSinceStop.toFixed(0)} px
                </div>
              </div>
            </div>

            <div className="text-xs flex items-center justify-between pt-1">
              <span className="text-slate-400">Active Buttons:</span>
              <span className="font-mono text-amber-300">
                {activeButtons.length > 0 ? activeButtons.join(', ') : 'none'}
              </span>
            </div>

            <div className="text-xs flex items-center justify-between">
              <span className="text-slate-400">Wheel:</span>
              <span className="font-mono text-slate-200">
                {lastWheel ? `${lastWheel.direction} (${lastWheel.deltaY.toFixed(0)})` : 'idle'}
              </span>
            </div>

            <div className="text-xs flex items-center justify-between">
              <span className="text-slate-400">Touchpad:</span>
              <span className="font-mono text-sky-300">
                {lastTouchpad
                  ? `${lastTouchpad.kind} (${lastTouchpad.source})`
                  : 'waiting'}
              </span>
            </div>
          </div>

          {/* Recognized Gesture */}
          <div className="p-4 rounded-xl bg-slate-950/80 border border-slate-800 space-y-2">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-emerald-400">
              Gesture Recognition
            </h2>
            {lastGesture ? (
              <div className="space-y-1 text-xs">
                <div className="flex items-center justify-between">
                  <span className="text-base font-bold text-white uppercase">
                    {lastGesture.kind}
                  </span>
                  <span className="px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 font-mono">
                    {Math.round(lastGesture.confidence * 100)}%
                  </span>
                </div>
                <div className="text-slate-400">
                  Category: {lastGesture.category} • {lastGesture.durationMs.toFixed(0)}ms •{' '}
                  {lastGesture.distancePx.toFixed(0)}px
                </div>
              </div>
            ) : (
              <div className="text-xs text-slate-500">
                Perform a swipe, circle, zigzag, or custom shape...
              </div>
            )}
          </div>

          {/* Device Capabilities */}
          <div className="p-4 rounded-xl bg-slate-950/80 border border-slate-800 space-y-2">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-cyan-400">
              Device Capabilities
            </h2>
            <div className="space-y-2">
              {caps.map((cap) => (
                <div
                  key={cap.id}
                  className="p-2.5 rounded-lg bg-slate-900/70 border border-slate-800/80 space-y-1"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-medium text-slate-200">
                      {cap.label}
                    </span>
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-semibold uppercase ${
                        cap.status === 'available'
                          ? 'bg-emerald-500/20 text-emerald-300'
                          : cap.status === 'interpreted'
                            ? 'bg-amber-500/20 text-amber-300'
                            : 'bg-rose-500/20 text-rose-300'
                      }`}
                    >
                      {cap.status}
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-400 leading-snug">
                    {cap.reason}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
