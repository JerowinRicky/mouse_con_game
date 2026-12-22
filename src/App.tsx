import { Suspense, useEffect } from 'react';
import { Canvas } from '@react-three/fiber';
import { useGameStore } from '@/store/gameStore';
import { CoastalCity } from '@/game/world/CoastalCity';
import { PlayerCharacter } from '@/game/characters/PlayerCharacter';
import { PedestrianSystem } from '@/game/characters/PedestrianSystem';
import { ThirdPersonCamera } from '@/game/camera/ThirdPersonCamera';
import { VehicleManager } from '@/game/vehicles/VehicleManager';
import { TrafficSystem } from '@/game/vehicles/TrafficSystem';
import { WeatherEffects } from '@/game/environment/WeatherEffects';
import {
  InteractiveObjects,
  type WorldInteractionPoint,
} from '@/game/gameplay/InteractiveObjects';
import { useRef, useState } from 'react';
import { soundEngine } from '@/game/audio/SoundEngine';
import { MainMenu } from '@/components/ui/MainMenu';
import { GameHUD } from '@/components/ui/GameHUD';
import { SettingsPage } from '@/pages/SettingsPage';
import { LiveInputStudio } from '@/pages/LiveInputStudio';
import { ControlEditorPage } from '@/pages/ControlEditorPage';
import { GaragePage } from '@/pages/GaragePage';
import { ugie } from '@/input-engine/ugieRuntime';

export function App() {
  const screen = useGameStore((s) => s.screen);
  const graphicsPreset = useGameStore((s) => s.graphicsPreset);
  const [nearbyInteractable, setNearbyInteractable] =
    useState<WorldInteractionPoint | null>(null);
  const lastNearbyIdRef = useRef<string | null>(null);

  useEffect(() => {
    return ugie.init();
  }, []);

  const handleNearbyInteractable = (item: WorldInteractionPoint | null) => {
    const nextId = item?.id ?? null;
    if (nextId !== lastNearbyIdRef.current) {
      lastNearbyIdRef.current = nextId;
      setNearbyInteractable(item);
    }
  };

  return (
    <div className="relative w-screen h-screen bg-slate-950 overflow-hidden">
      {/* Live 3D World Canvas (always rendered so menu has real 3D coastal city backdrop) */}
      <Canvas
        shadows={graphicsPreset !== 'low'}
        dpr={graphicsPreset === 'ultra' ? [1, 2] : [1, 1.5]}
        camera={{ fov: 58, near: 0.1, far: 2500, position: [0, 4, 20] }}
      >
        <Suspense fallback={null}>
          <CoastalCity />
          <WeatherEffects />
          <PlayerCharacter />
          <PedestrianSystem />
          <VehicleManager />
          <TrafficSystem />
          <InteractiveObjects onNearbyChange={handleNearbyInteractable} />
          <ThirdPersonCamera />
        </Suspense>
      </Canvas>

      {/* Active UI Layer */}
      {screen === 'main_menu' && <MainMenu />}
      {screen === 'playing' && (
        <GameHUD
          nearbyInteractable={nearbyInteractable}
          onInteract={() => {
            soundEngine.playUiClick();
            const state = useGameStore.getState();
            if (!nearbyInteractable) return;
            if (nearbyInteractable.kind === 'refuel' && state.activeVehicleId) {
              state.updateVehicle(state.activeVehicleId, {
                fuel: 100,
                condition: 100,
              });
            } else if (
              nearbyInteractable.kind === 'bistro' ||
              nearbyInteractable.kind === 'rest'
            ) {
              state.updatePlayer({ stamina: 100, health: 100 });
            } else if (nearbyInteractable.kind === 'coastal_reward') {
              useGameStore.setState((s) => ({ money: s.money + 250 }));
            }
          }}
        />
      )}
      {screen === 'settings' && <SettingsPage />}
      {screen === 'live_studio' && <LiveInputStudio />}
      {screen === 'controls' && <ControlEditorPage />}
      {screen === 'garage' && <GaragePage />}
    </div>
  );
}

export default App;
