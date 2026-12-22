import { useState } from 'react';
import { ArrowLeft } from 'lucide-react';
import {
  useGameStore,
  type GraphicsPreset,
  type WeatherType,
} from '@/store/gameStore';
import { soundEngine, type AudioVolumes } from '@/game/audio/SoundEngine';

export function SettingsPage() {
  const setScreen = useGameStore((s) => s.setScreen);
  const hasStartedGame = useGameStore((s) => s.hasStartedGame);
  const timeOfDay = useGameStore((s) => s.timeOfDay);
  const setTimeOfDay = useGameStore((s) => s.setTimeOfDay);
  const autoTimeCycle = useGameStore((s) => s.autoTimeCycle);
  const setAutoTimeCycle = useGameStore((s) => s.setAutoTimeCycle);
  const weather = useGameStore((s) => s.weather);
  const setWeather = useGameStore((s) => s.setWeather);
  const graphicsPreset = useGameStore((s) => s.graphicsPreset);
  const setGraphicsPreset = useGameStore((s) => s.setGraphicsPreset);
  const showFps = useGameStore((s) => s.showFps);
  const setShowFps = useGameStore((s) => s.setShowFps);
  const camera = useGameStore((s) => s.camera);
  const updateCamera = useGameStore((s) => s.updateCamera);
  const [volumes, setVolumes] = useState<AudioVolumes>(() => soundEngine.getVolumes());

  const handleVolume = (ch: keyof AudioVolumes, val: number) => {
    soundEngine.setVolume(ch, val);
    setVolumes(soundEngine.getVolumes());
  };

  return (
    <div className="fixed inset-0 z-40 bg-slate-950/95 backdrop-blur-xl overflow-y-auto p-6 md:p-10">
      <div className="max-w-3xl mx-auto space-y-6">
        <div className="flex items-center justify-between">
          <button
            onClick={() => setScreen(hasStartedGame ? 'playing' : 'main_menu')}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-slate-900 border border-slate-800 hover:border-cyan-500/50 text-sm text-slate-200 cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            Back
          </button>
          <h1 className="text-2xl font-bold text-white">Settings</h1>
        </div>

        <div className="grid gap-4 md:grid-cols-2">
          {/* Environment & Time */}
          <div className="p-5 rounded-2xl bg-slate-900/75 border border-slate-800 space-y-4">
            <h2 className="text-sm font-semibold uppercase tracking-wider text-cyan-400">
              Environment & Time
            </h2>

            <div className="space-y-1.5">
              <div className="flex justify-between text-xs text-slate-300">
                <span>Time of Day</span>
                <span className="font-mono">{timeOfDay.toFixed(1)}h</span>
              </div>
              <input
                type="range"
                min={0}
                max={23.9}
                step={0.1}
                value={timeOfDay}
                onChange={(e) => setTimeOfDay(parseFloat(e.target.value))}
                className="w-full accent-cyan-400"
              />
            </div>

            <label className="flex items-center justify-between text-sm text-slate-300 cursor-pointer">
              <span>Dynamic Day/Night Cycle</span>
              <input
                type="checkbox"
                checked={autoTimeCycle}
                onChange={(e) => setAutoTimeCycle(e.target.checked)}
                className="accent-cyan-400 w-4 h-4"
              />
            </label>

            <div className="space-y-1.5">
              <span className="text-xs text-slate-300">Weather</span>
              <div className="grid grid-cols-3 gap-2">
                {(['clear', 'fog', 'rain'] as WeatherType[]).map((w) => (
                  <button
                    key={w}
                    onClick={() => setWeather(w)}
                    className={`py-2 rounded-lg text-xs font-medium capitalize border cursor-pointer ${
                      weather === w
                        ? 'bg-cyan-500/20 border-cyan-400 text-cyan-300'
                        : 'bg-slate-950 border-slate-800 text-slate-400'
                    }`}
                  >
                    {w}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Graphics & Camera */}
          <div className="p-5 rounded-2xl bg-slate-900/75 border border-slate-800 space-y-4">
            <h2 className="text-sm font-semibold uppercase tracking-wider text-cyan-400">
              Graphics & Camera
            </h2>

            <div className="space-y-1.5">
              <span className="text-xs text-slate-300">Quality Preset</span>
              <div className="grid grid-cols-4 gap-2">
                {(['low', 'medium', 'high', 'ultra'] as GraphicsPreset[]).map((p) => (
                  <button
                    key={p}
                    onClick={() => setGraphicsPreset(p)}
                    className={`py-2 rounded-lg text-xs font-medium capitalize border cursor-pointer ${
                      graphicsPreset === p
                        ? 'bg-cyan-500/20 border-cyan-400 text-cyan-300'
                        : 'bg-slate-950 border-slate-800 text-slate-400'
                    }`}
                  >
                    {p}
                  </button>
                ))}
              </div>
            </div>

            <label className="flex items-center justify-between text-sm text-slate-300 cursor-pointer">
              <span>Show FPS Counter</span>
              <input
                type="checkbox"
                checked={showFps}
                onChange={(e) => setShowFps(e.target.checked)}
                className="accent-cyan-400 w-4 h-4"
              />
            </label>

            <div className="space-y-1.5">
              <div className="flex justify-between text-xs text-slate-300">
                <span>Camera Sensitivity</span>
                <span className="font-mono">{(camera.sensitivity * 1000).toFixed(1)}</span>
              </div>
              <input
                type="range"
                min={0.001}
                max={0.012}
                step={0.0005}
                value={camera.sensitivity}
                onChange={(e) =>
                  updateCamera({ sensitivity: parseFloat(e.target.value) })
                }
                className="w-full accent-cyan-400"
              />
            </div>

            <div className="space-y-1.5">
              <div className="flex justify-between text-xs text-slate-300">
                <span>Camera Smoothing</span>
                <span className="font-mono">{camera.smoothing.toFixed(0)}</span>
              </div>
              <input
                type="range"
                min={3}
                max={20}
                step={1}
                value={camera.smoothing}
                onChange={(e) =>
                  updateCamera({ smoothing: parseFloat(e.target.value) })
                }
                className="w-full accent-cyan-400"
              />
            </div>
          </div>
        </div>

        {/* Audio Mixer */}
        <div className="p-5 rounded-2xl bg-slate-900/75 border border-slate-800 space-y-4">
          <h2 className="text-sm font-semibold uppercase tracking-wider text-cyan-400">
            Audio Mixer
          </h2>
          <div className="grid gap-4 md:grid-cols-2">
            {(
              [
                ['master', 'Master Volume'],
                ['vehicles', 'Vehicles & Engine'],
                ['environment', 'City & Weather Ambience'],
                ['character', 'Character & Footsteps'],
                ['ui', 'UI & Feedback'],
              ] as Array<[keyof AudioVolumes, string]>
            ).map(([key, label]) => (
              <div key={key} className="space-y-1">
                <div className="flex justify-between text-xs text-slate-300">
                  <span>{label}</span>
                  <span className="font-mono">{Math.round(volumes[key] * 100)}%</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.05}
                  value={volumes[key]}
                  onChange={(e) => handleVolume(key, parseFloat(e.target.value))}
                  className="w-full accent-cyan-400"
                />
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
