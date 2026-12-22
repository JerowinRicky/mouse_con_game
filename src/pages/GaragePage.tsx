import { useState } from 'react';
import { ArrowLeft, Car, Fuel, Gauge, Shield } from 'lucide-react';
import { useGameStore } from '@/store/gameStore';
import { VEHICLE_SPECS, type VehicleKind } from '@/game/vehicles/vehicleTypes';

const COLOR_SWATCHES = ['#dc2626', '#0284c7', '#4d7c0f', '#f59e0b', '#e2e8f0', '#7c3aed'];

export function GaragePage() {
  const setScreen = useGameStore((s) => s.setScreen);
  const hasStartedGame = useGameStore((s) => s.hasStartedGame);
  const selectGarageVehicle = useGameStore((s) => s.selectGarageVehicle);

  const [selectedKind, setSelectedKind] = useState<VehicleKind>('sports');
  const [selectedColor, setSelectedColor] = useState<string>(VEHICLE_SPECS.sports.defaultColor);

  const spec = VEHICLE_SPECS[selectedKind];

  return (
    <div className="fixed inset-0 z-40 bg-slate-950/95 backdrop-blur-xl overflow-y-auto p-6 md:p-10">
      <div className="max-w-4xl mx-auto space-y-6">
        <div className="flex items-center justify-between">
          <button
            onClick={() => setScreen(hasStartedGame ? 'playing' : 'main_menu')}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-slate-900 border border-slate-800 hover:border-cyan-500/50 text-sm text-slate-200 cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            Back
          </button>
          <div className="flex items-center gap-2">
            <Car className="w-5 h-5 text-cyan-400" />
            <h1 className="text-2xl font-bold text-white">GARAGE</h1>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {(Object.keys(VEHICLE_SPECS) as VehicleKind[]).map((kind) => {
            const item = VEHICLE_SPECS[kind];
            const active = selectedKind === kind;
            return (
              <button
                key={kind}
                onClick={() => {
                  setSelectedKind(kind);
                  setSelectedColor(item.defaultColor);
                }}
                className={`p-5 rounded-2xl border text-left transition-all cursor-pointer space-y-2 ${
                  active
                    ? 'bg-cyan-500/15 border-cyan-400 text-white shadow-lg shadow-cyan-500/10'
                    : 'bg-slate-900/75 border-slate-800 text-slate-300 hover:border-slate-700'
                }`}
              >
                <div className="text-xs uppercase tracking-wider text-cyan-400 font-semibold">
                  {kind}
                </div>
                <div className="text-lg font-bold">{item.name}</div>
                <div className="text-xs text-slate-400">
                  Top Speed: {(item.maxSpeedMs * 3.6).toFixed(0)} km/h • {item.massKg} kg
                </div>
              </button>
            );
          })}
        </div>

        <div className="p-6 rounded-2xl bg-slate-900/80 border border-slate-800 space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h2 className="text-xl font-bold text-white">{spec.name}</h2>
              <p className="text-xs text-slate-400">
                Select paint finish and drive directly into Oceanview District
              </p>
            </div>
            <div className="flex items-center gap-2">
              {COLOR_SWATCHES.map((c) => (
                <button
                  key={c}
                  onClick={() => setSelectedColor(c)}
                  className={`w-7 h-7 rounded-full border-2 cursor-pointer ${
                    selectedColor === c ? 'border-white scale-110' : 'border-slate-700'
                  }`}
                  style={{ backgroundColor: c }}
                />
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
            <div className="p-3.5 rounded-xl bg-slate-950 border border-slate-800 space-y-1.5">
              <div className="flex items-center gap-1.5 text-slate-400">
                <Gauge className="w-4 h-4 text-cyan-400" />
                Top Speed
              </div>
              <div className="text-lg font-mono font-bold text-white">
                {(spec.maxSpeedMs * 3.6).toFixed(0)} km/h
              </div>
            </div>
            <div className="p-3.5 rounded-xl bg-slate-950 border border-slate-800 space-y-1.5">
              <div className="flex items-center gap-1.5 text-slate-400">
                <Fuel className="w-4 h-4 text-amber-400" />
                Acceleration
              </div>
              <div className="text-lg font-mono font-bold text-white">
                {spec.acceleration} m/s²
              </div>
            </div>
            <div className="p-3.5 rounded-xl bg-slate-950 border border-slate-800 space-y-1.5">
              <div className="flex items-center gap-1.5 text-slate-400">
                <Shield className="w-4 h-4 text-emerald-400" />
                Chassis Mass
              </div>
              <div className="text-lg font-mono font-bold text-white">
                {spec.massKg} kg
              </div>
            </div>
          </div>

          <button
            onClick={() => selectGarageVehicle(selectedKind, selectedColor)}
            className="w-full py-3 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold text-sm cursor-pointer"
          >
            Drive {spec.name} Now
          </button>
        </div>
      </div>
    </div>
  );
}
