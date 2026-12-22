import {
  Play,
  Compass,
  Car,
  Settings,
  Sliders,
  Activity,
  Power,
  MousePointer2,
} from 'lucide-react';
import { useGameStore } from '@/store/gameStore';

export function MainMenu() {
  const hasStartedGame = useGameStore((s) => s.hasStartedGame);
  const continueGame = useGameStore((s) => s.continueGame);
  const startNewGame = useGameStore((s) => s.startNewGame);
  const setScreen = useGameStore((s) => s.setScreen);

  const menuItems = [
    ...(hasStartedGame
      ? [
          {
            label: 'Continue',
            sub: 'Resume Oceanview District',
            icon: Play,
            primary: true,
            onClick: continueGame,
          },
        ]
      : []),
    {
      label: hasStartedGame ? 'New Game' : 'Play Gesture City',
      sub: 'Explore the 3D coastal open world',
      icon: Play,
      primary: !hasStartedGame,
      onClick: startNewGame,
    },
    {
      label: 'World Exploration',
      sub: 'Free-roam coastal boulevard & downtown',
      icon: Compass,
      primary: false,
      onClick: startNewGame,
    },
    {
      label: 'Live Input Studio',
      sub: 'Real-time mouse & touchpad visualizer',
      icon: Activity,
      primary: false,
      onClick: () => setScreen('live_studio'),
    },
    {
      label: 'Control Configuration',
      sub: 'Customize gestures, profiles & conflicts',
      icon: Sliders,
      primary: false,
      onClick: () => setScreen('controls'),
    },
    {
      label: 'Garage',
      sub: 'Inspect vehicles & driving physics',
      icon: Car,
      primary: false,
      onClick: () => setScreen('garage'),
    },
    {
      label: 'Settings',
      sub: 'Graphics, weather, time & audio',
      icon: Settings,
      primary: false,
      onClick: () => setScreen('settings'),
    },
  ];

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-between px-8 md:px-16 bg-gradient-to-r from-slate-950/92 via-slate-950/70 to-slate-950/35 backdrop-blur-sm">
      <div className="w-full max-w-md space-y-6">
        <div className="space-y-2">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-cyan-500/10 border border-cyan-400/30 text-cyan-300 text-xs font-medium tracking-wider uppercase">
            <MousePointer2 className="w-3.5 h-3.5" />
            100% Mouse & Touchpad Controlled
          </div>
          <h1 className="text-5xl font-black tracking-tight text-white">
            GESTURE <span className="text-cyan-400">CITY</span>
          </h1>
          <p className="text-sm text-slate-400 leading-relaxed">
            Open-world 3D coastal driving and exploration powered by the Universal
            Gesture Input Engine. No keyboard required.
          </p>
        </div>

        <nav className="space-y-2.5">
          {menuItems.map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.label}
                onClick={item.onClick}
                className={`w-full group flex items-center gap-4 px-4 py-3 rounded-xl border text-left transition-all duration-150 cursor-pointer ${
                  item.primary
                    ? 'bg-cyan-500/20 border-cyan-400/60 hover:bg-cyan-500/30 text-white shadow-lg shadow-cyan-500/10'
                    : 'bg-slate-900/75 border-slate-800 hover:border-cyan-500/40 hover:bg-slate-800/85 text-slate-200'
                }`}
              >
                <div
                  className={`p-2 rounded-lg ${
                    item.primary
                      ? 'bg-cyan-400/20 text-cyan-300'
                      : 'bg-slate-800 text-slate-400 group-hover:text-cyan-300'
                  }`}
                >
                  <Icon className="w-5 h-5" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="font-semibold text-sm tracking-wide">
                    {item.label}
                  </div>
                  <div className="text-xs text-slate-400 truncate">{item.sub}</div>
                </div>
              </button>
            );
          })}

          <button
            onClick={() => window.close()}
            className="w-full flex items-center gap-4 px-4 py-2.5 rounded-xl border border-slate-800/70 bg-slate-950/60 hover:bg-rose-950/40 hover:border-rose-500/40 text-slate-400 hover:text-rose-300 transition-all cursor-pointer"
          >
            <div className="p-2 rounded-lg bg-slate-900">
              <Power className="w-4 h-4" />
            </div>
            <span className="text-sm font-medium">Exit</span>
          </button>
        </nav>
      </div>

      <div className="hidden lg:flex flex-col items-end gap-3 max-w-sm text-right">
        <div className="px-4 py-3 rounded-2xl bg-slate-900/75 border border-slate-800/90 backdrop-blur-md space-y-1.5">
          <div className="text-xs font-semibold uppercase tracking-wider text-cyan-400">
            Quick Mouse Controls
          </div>
          <div className="text-xs text-slate-300 space-y-1">
            <p>Hold Left Click + Move: Walk / Run & Steer</p>
            <p>Double Left Click: Jump</p>
            <p>Right Click + Drag: Orbit Camera</p>
            <p>Mouse Wheel: Zoom Camera</p>
            <p>Middle Click: Toggle Crouch</p>
          </div>
        </div>
      </div>
    </div>
  );
}
