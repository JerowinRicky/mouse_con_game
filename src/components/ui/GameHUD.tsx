import { useState } from 'react';
import {
  Activity,
  Camera,
  Car,
  CloudRain,
  Compass,
  Lightbulb,
  LogOut,
  Pause,
  Play,
  Power,
  Settings,
  Sun,
  User,
  Volume2,
  Zap,
} from 'lucide-react';
import { useGameStore } from '@/store/gameStore';
import { VEHICLE_SPECS } from '@/game/vehicles/vehicleTypes';
import type { WorldInteractionPoint } from '@/game/gameplay/InteractiveObjects';
import { soundEngine } from '@/game/audio/SoundEngine';

function formatGameTime(hourFloat: number): string {
  const h24 = Math.floor(hourFloat) % 24;
  const mins = Math.floor((hourFloat % 1) * 60);
  const ampm = h24 >= 12 ? 'PM' : 'AM';
  const h12 = h24 % 12 === 0 ? 12 : h24 % 12;
  return `${h12}:${mins.toString().padStart(2, '0')} ${ampm}`;
}

export function GameHUD({
  nearbyInteractable = null,
  onInteract,
}: {
  nearbyInteractable?: WorldInteractionPoint | null;
  onInteract?: () => void;
}) {
  const player = useGameStore((s) => s.player);
  const camera = useGameStore((s) => s.camera);
  const gameplayMode = useGameStore((s) => s.gameplayMode);
  const vehicles = useGameStore((s) => s.vehicles);
  const activeVehicleId = useGameStore((s) => s.activeVehicleId);
  const nearbyVehicleId = useGameStore((s) => s.nearbyVehicleId);
  const timeOfDay = useGameStore((s) => s.timeOfDay);
  const weather = useGameStore((s) => s.weather);
  const districtName = useGameStore((s) => s.districtName);
  const money = useGameStore((s) => s.money);
  const showFps = useGameStore((s) => s.showFps);
  const fps = useGameStore((s) => s.fps);
  const isPaused = useGameStore((s) => s.isPaused);

  const setPaused = useGameStore((s) => s.setPaused);
  const setScreen = useGameStore((s) => s.setScreen);
  const toggleFirstPerson = useGameStore((s) => s.toggleFirstPerson);
  const enterVehicle = useGameStore((s) => s.enterVehicle);
  const exitVehicle = useGameStore((s) => s.exitVehicle);
  const updateVehicle = useGameStore((s) => s.updateVehicle);
  const setHornActive = useGameStore((s) => s.setHornActive);

  const [exitNotice, setExitNotice] = useState<string | null>(null);
  const activeVehicle = vehicles.find((v) => v.id === activeVehicleId) ?? null;
  const nearbyVehicle = vehicles.find((v) => v.id === nearbyVehicleId) ?? null;

  // Minimap coordinate conversion: world [-100..90] -> 0..100%
  const mapX = Math.max(4, Math.min(96, ((player.position[0] + 100) / 190) * 100));
  const mapZ = Math.max(4, Math.min(96, ((player.position[2] + 95) / 190) * 100));

  return (
    <div className="fixed inset-0 z-20 pointer-events-none flex flex-col justify-between p-4 md:p-6">
      {/* Top Bar */}
      <div className="flex items-start justify-between">
        {/* Top-left District & FPS */}
        <div className="pointer-events-auto flex items-center gap-2.5 px-3.5 py-2 rounded-xl bg-slate-950/70 border border-slate-800/80 backdrop-blur-md">
          <Compass className="w-4 h-4 text-cyan-400" />
          <div>
            <div className="text-xs font-semibold text-white tracking-wide">
              {districtName}
            </div>
            <div className="text-[11px] text-slate-400">
              {player.position[0].toFixed(0)}m, {player.position[2].toFixed(0)}m
            </div>
          </div>
          {showFps && (
            <div className="ml-2 pl-2.5 border-l border-slate-800 text-xs font-mono text-cyan-300">
              {fps} FPS
            </div>
          )}
        </div>

        {/* Top-right Mini-map */}
        <div className="pointer-events-auto relative w-32 h-32 rounded-2xl bg-slate-950/80 border border-slate-700/80 backdrop-blur-md overflow-hidden shadow-xl">
          {/* Ocean strip on left */}
          <div className="absolute inset-y-0 left-0 w-4 bg-sky-700/50" />
          {/* Beach strip */}
          <div className="absolute inset-y-0 left-4 w-2 bg-amber-200/30" />
          {/* Grid roads */}
          <div className="absolute inset-y-0 left-[32%] w-1 bg-slate-600/60" />
          <div className="absolute inset-y-0 left-[52%] w-1 bg-slate-600/60" />
          <div className="absolute inset-y-0 left-[73%] w-1 bg-slate-600/60" />
          <div className="absolute inset-x-0 top-[29%] h-1 bg-slate-600/60" />
          <div className="absolute inset-x-0 top-[50%] h-1 bg-slate-600/60" />
          <div className="absolute inset-x-0 top-[71%] h-1 bg-slate-600/60" />

          {/* Player marker */}
          <div
            className="absolute w-3 h-3 -translate-x-1/2 -translate-y-1/2 rounded-full bg-cyan-400 border-2 border-white shadow-[0_0_8px_#22d3ee]"
            style={{ left: `${mapX}%`, top: `${mapZ}%` }}
          />
          <div className="absolute bottom-1 right-1.5 text-[9px] font-bold uppercase tracking-wider text-slate-400">
            RADAR
          </div>
        </div>
      </div>

      {/* Pause Overlay */}
      {isPaused && (
        <div className="pointer-events-auto self-center my-auto w-full max-w-xs p-6 rounded-2xl bg-slate-950/90 border border-slate-800 backdrop-blur-xl shadow-2xl space-y-3 text-center">
          <h2 className="text-xl font-bold text-white tracking-wide">PAUSED</h2>
          <div className="space-y-2 pt-2">
            <button
              onClick={() => setPaused(false)}
              className="w-full py-2.5 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-semibold text-sm cursor-pointer"
            >
              Resume Game
            </button>
            <button
              onClick={() => setScreen('live_studio')}
              className="w-full py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 font-medium text-sm cursor-pointer"
            >
              Live Input Studio
            </button>
            <button
              onClick={() => setScreen('settings')}
              className="w-full py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 font-medium text-sm cursor-pointer"
            >
              Settings
            </button>
            <button
              onClick={() => {
                setPaused(false);
                setScreen('main_menu');
              }}
              className="w-full py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-800 text-slate-300 font-medium text-sm cursor-pointer"
            >
              Main Menu
            </button>
          </div>
        </div>
      )}

      {/* Nearby World Object Prompt */}
      {nearbyInteractable && !isPaused && (
        <div className="pointer-events-auto self-center mb-2 flex items-center gap-3 px-4 py-2.5 rounded-2xl bg-slate-950/85 border border-emerald-400/60 backdrop-blur-md shadow-xl">
          <div className="text-xs">
            <div className="font-semibold text-white">
              {nearbyInteractable.label}
            </div>
            <div className="text-slate-400">{nearbyInteractable.description}</div>
          </div>
          <button
            onClick={onInteract}
            className="px-3.5 py-1.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs cursor-pointer"
          >
            Interact
          </button>
        </div>
      )}

      {/* Nearby Vehicle Prompt or Exit Warning */}
      {gameplayMode === 'walking' && nearbyVehicle && !isPaused && (
        <div className="pointer-events-auto self-center mb-2 flex items-center gap-3 px-4 py-2.5 rounded-2xl bg-slate-950/85 border border-cyan-400/60 backdrop-blur-md shadow-xl">
          <Car className="w-5 h-5 text-cyan-400" />
          <div className="text-xs">
            <div className="font-semibold text-white">
              {VEHICLE_SPECS[nearbyVehicle.specId].name}
            </div>
            <div className="text-slate-400">Double Right-Click or click Enter</div>
          </div>
          <button
            onClick={() => enterVehicle(nearbyVehicle.id)}
            className="px-3.5 py-1.5 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold text-xs cursor-pointer"
          >
            Enter
          </button>
        </div>
      )}

      {exitNotice && (
        <div className="self-center mb-2 px-4 py-2 rounded-xl bg-amber-500/20 border border-amber-400/60 text-amber-200 text-xs font-semibold">
          {exitNotice}
        </div>
      )}

      {/* Bottom Bar */}
      <div className="flex flex-wrap items-end justify-between gap-3">
        {/* Bottom-left: Time & Weather */}
        <div className="pointer-events-auto flex items-center gap-3 px-4 py-2.5 rounded-2xl bg-slate-950/75 border border-slate-800/80 backdrop-blur-md">
          {weather === 'rain' ? (
            <CloudRain className="w-5 h-5 text-sky-400" />
          ) : (
            <Sun className="w-5 h-5 text-amber-400" />
          )}
          <div>
            <div className="text-sm font-semibold text-white">
              {formatGameTime(timeOfDay)}
            </div>
            <div className="text-[11px] text-slate-400 capitalize">{weather}</div>
          </div>
        </div>

        {/* Bottom-center: Walking HUD vs Driving HUD */}
        {gameplayMode === 'driving' && activeVehicle ? (
          <div className="pointer-events-auto flex items-center gap-4 px-4 py-2.5 rounded-2xl bg-slate-950/85 border border-cyan-500/40 backdrop-blur-md shadow-xl">
            <div className="text-center pr-3 border-r border-slate-800">
              <div className="text-2xl font-black font-mono text-white leading-none">
                {Math.abs(activeVehicle.speed * 3.6).toFixed(0)}
              </div>
              <div className="text-[10px] uppercase tracking-wider text-cyan-400">
                KM/H • GEAR {activeVehicle.gear}
              </div>
            </div>

            <div className="space-y-1 text-[11px] min-w-[100px]">
              <div className="flex justify-between text-slate-300">
                <span>Fuel</span>
                <span className="font-mono">{activeVehicle.fuel.toFixed(0)}%</span>
              </div>
              <div className="w-full h-1.5 rounded-full bg-slate-800 overflow-hidden">
                <div
                  className="h-full bg-amber-400"
                  style={{ width: `${activeVehicle.fuel}%` }}
                />
              </div>
              <div className="flex justify-between text-slate-300">
                <span>Condition</span>
                <span className="font-mono">{activeVehicle.condition.toFixed(0)}%</span>
              </div>
            </div>

            <div className="flex items-center gap-1.5">
              <button
                onClick={() =>
                  updateVehicle(activeVehicle.id, { engineOn: !activeVehicle.engineOn })
                }
                title="Engine Start/Stop"
                className={`p-2 rounded-xl border cursor-pointer ${
                  activeVehicle.engineOn
                    ? 'bg-emerald-500/20 border-emerald-400/50 text-emerald-300'
                    : 'bg-slate-900 border-slate-800 text-slate-400'
                }`}
              >
                <Power className="w-4 h-4" />
              </button>
              <button
                onClick={() =>
                  updateVehicle(activeVehicle.id, {
                    headlightsOn: !activeVehicle.headlightsOn,
                  })
                }
                title="Headlights"
                className={`p-2 rounded-xl border cursor-pointer ${
                  activeVehicle.headlightsOn
                    ? 'bg-amber-500/20 border-amber-400/50 text-amber-300'
                    : 'bg-slate-900 border-slate-800 text-slate-400'
                }`}
              >
                <Lightbulb className="w-4 h-4" />
              </button>
              <button
                onPointerDown={() => {
                  setHornActive(true);
                  soundEngine.setHorn(true);
                }}
                onPointerUp={() => {
                  setHornActive(false);
                  soundEngine.setHorn(false);
                }}
                onPointerLeave={() => {
                  setHornActive(false);
                  soundEngine.setHorn(false);
                }}
                title="Horn"
                className="p-2 rounded-xl bg-slate-900 border border-slate-800 text-slate-300 hover:text-white cursor-pointer"
              >
                <Volume2 className="w-4 h-4" />
              </button>
              <button
                onClick={() => updateVehicle(activeVehicle.id, { boostTimer: 2.5 })}
                title="Boost (or draw Circle gesture)"
                className="p-2 rounded-xl bg-cyan-500/20 border border-cyan-400/50 text-cyan-300 cursor-pointer"
              >
                <Zap className="w-4 h-4" />
              </button>
              <button
                onClick={() => {
                  const res = exitVehicle();
                  if (!res.ok && res.reason) {
                    setExitNotice(res.reason);
                    setTimeout(() => setExitNotice(null), 2200);
                  }
                }}
                title="Exit Vehicle (Double Right-Click)"
                className="inline-flex items-center gap-1 px-2.5 py-2 rounded-xl bg-rose-500/20 border border-rose-400/50 text-rose-200 text-xs font-semibold cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" />
                Exit
              </button>
            </div>
          </div>
        ) : (
          <div className="pointer-events-auto flex items-center gap-3 px-4 py-2 rounded-2xl bg-slate-950/80 border border-slate-800/90 backdrop-blur-md">
            <div className="w-9 h-9 rounded-full bg-cyan-500/20 border border-cyan-400/50 flex items-center justify-center text-cyan-300">
              <User className="w-4 h-4" />
            </div>
            <div className="space-y-1 min-w-[130px]">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-white capitalize">
                  {player.animState}
                </span>
                <span className="text-cyan-300 font-mono">
                  {(player.speed * 3.6).toFixed(0)} km/h
                </span>
              </div>
              <div className="w-full h-1.5 rounded-full bg-slate-800 overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-cyan-400 to-sky-500 transition-all"
                  style={{ width: `${player.stamina}%` }}
                />
              </div>
            </div>
            <div className="hidden md:block pl-3 border-l border-slate-800 text-[11px] text-slate-400">
              Hold LMB: Move • 2x LMB: Jump • RMB Drag: Camera
            </div>
          </div>
        )}

        {/* Bottom-right: Quick Actions & Money */}
        <div className="pointer-events-auto flex items-center gap-2 px-3 py-2 rounded-2xl bg-slate-950/75 border border-slate-800/80 backdrop-blur-md">
          <span className="px-2 text-sm font-semibold text-emerald-400 font-mono">
            ${money.toLocaleString()}
          </span>
          <button
            onClick={toggleFirstPerson}
            title="Toggle 1st / 3rd Person Camera"
            className={`p-2 rounded-xl border transition-colors cursor-pointer ${
              camera.firstPerson
                ? 'bg-cyan-500/25 border-cyan-400 text-cyan-300'
                : 'bg-slate-900 border-slate-800 text-slate-300 hover:text-white'
            }`}
          >
            <Camera className="w-4 h-4" />
          </button>
          <button
            onClick={() => setScreen('live_studio')}
            title="Open Live Input Studio"
            className="p-2 rounded-xl bg-slate-900 border border-slate-800 text-slate-300 hover:text-cyan-300 cursor-pointer"
          >
            <Activity className="w-4 h-4" />
          </button>
          <button
            onClick={() => setScreen('settings')}
            title="Settings"
            className="p-2 rounded-xl bg-slate-900 border border-slate-800 text-slate-300 hover:text-white cursor-pointer"
          >
            <Settings className="w-4 h-4" />
          </button>
          <button
            onClick={() => setPaused(!isPaused)}
            title={isPaused ? 'Resume' : 'Pause'}
            className="p-2 rounded-xl bg-slate-900 border border-slate-800 text-slate-300 hover:text-white cursor-pointer"
          >
            {isPaused ? <Play className="w-4 h-4" /> : <Pause className="w-4 h-4" />}
          </button>
        </div>
      </div>
    </div>
  );
}
