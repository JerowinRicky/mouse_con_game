import { useEffect, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { useGameStore } from '@/store/gameStore';
import { stepVehiclePhysics } from '@/game/vehicles/vehiclePhysics';
import { VehicleMesh } from '@/game/vehicles/VehicleMesh';
import { ugie } from '@/input-engine/ugieRuntime';
import { soundEngine } from '@/game/audio/SoundEngine';

export function VehicleManager() {
  const { gl } = useThree();
  const vehicles = useGameStore((s) => s.vehicles);
  const nearbyVehicleId = useGameStore((s) => s.nearbyVehicleId);

  const driveControl = useRef({
    leftHeld: false,
    middleHeld: false,
    cursorNormX: 0,
    cursorNormY: 0,
    lastLeftClick: 0,
    lastRightClick: 0,
  });

  useEffect(() => {
    const dom = gl.domElement;

    const updateCursor = (e: PointerEvent) => {
      const rect = dom.getBoundingClientRect();
      driveControl.current.cursorNormX = Math.max(
        -1,
        Math.min(1, ((e.clientX - rect.left) / rect.width) * 2 - 1)
      );
      driveControl.current.cursorNormY = Math.max(
        -1,
        Math.min(1, ((e.clientY - rect.top) / rect.height) * 2 - 1)
      );
    };

    const onPointerDown = (e: PointerEvent) => {
      const state = useGameStore.getState();
      if (state.screen !== 'playing' || state.isPaused) return;
      updateCursor(e);

      const now = performance.now();

      if (e.button === 0) {
        if (state.gameplayMode === 'driving' && state.activeVehicleId) {
          if (now - driveControl.current.lastLeftClick < 280) {
            const v = state.vehicles.find((x) => x.id === state.activeVehicleId);
            if (v) state.updateVehicle(v.id, { headlightsOn: !v.headlightsOn });
          }
        }
        driveControl.current.lastLeftClick = now;
        driveControl.current.leftHeld = true;
      } else if (e.button === 1) {
        driveControl.current.middleHeld = true;
      } else if (e.button === 2) {
        if (now - driveControl.current.lastRightClick < 320) {
          if (state.gameplayMode === 'walking' && state.nearbyVehicleId) {
            state.enterVehicle(state.nearbyVehicleId);
          } else if (state.gameplayMode === 'driving') {
            state.exitVehicle();
          }
        }
        driveControl.current.lastRightClick = now;
      }
    };

    const onPointerMove = (e: PointerEvent) => {
      updateCursor(e);
    };

    const onPointerUp = (e: PointerEvent) => {
      if (e.button === 0) driveControl.current.leftHeld = false;
      if (e.button === 1) driveControl.current.middleHeld = false;
    };

    const unsubGesture = ugie.onGestureRecognized((res) => {
      const state = useGameStore.getState();
      if (
        state.screen === 'playing' &&
        !state.isPaused &&
        state.gameplayMode === 'driving' &&
        state.activeVehicleId &&
        res.kind === 'circle'
      ) {
        state.updateVehicle(state.activeVehicleId, { boostTimer: 2.5 });
      }
    });

    dom.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);

    return () => {
      dom.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      unsubGesture();
    };
  }, [gl]);

  useFrame((_, rawDelta) => {
    const state = useGameStore.getState();
    if (state.screen !== 'playing' || state.isPaused) return;

    if (state.gameplayMode === 'walking') {
      soundEngine.updateEngine(false, 0);
      const [px, , pz] = state.player.position;
      let closestId: string | null = null;
      let closestDist = 4.2;
      for (const v of state.vehicles) {
        const d = Math.hypot(v.position[0] - px, v.position[2] - pz);
        if (d < closestDist) {
          closestDist = d;
          closestId = v.id;
        }
      }
      if (closestId !== state.nearbyVehicleId) {
        state.setNearbyVehicleId(closestId);
      }
      return;
    }

    // Driving mode physics step
    if (state.gameplayMode === 'driving' && state.activeVehicleId) {
      const active = state.vehicles.find((v) => v.id === state.activeVehicleId);
      if (!active) return;

      const dc = driveControl.current;
      // Hold LMB: top half of screen accelerates, bottom quarter brakes/reverses, X steers
      let throttle = 0;
      let brake = 0;
      if (dc.leftHeld) {
        if (dc.cursorNormY > 0.35) {
          brake = Math.min(1, (dc.cursorNormY - 0.35) / 0.55);
        } else {
          throttle = Math.min(1, Math.max(0.3, 0.75 - dc.cursorNormY * 0.6));
        }
      }
      const steer = Math.abs(dc.cursorNormX) < 0.06 ? 0 : dc.cursorNormX;

      const nextVehicle = stepVehiclePhysics(
        active,
        {
          throttle,
          brake,
          steer,
          handbrake: dc.middleHeld,
        },
        rawDelta
      );

      state.updateVehicle(active.id, nextVehicle);
      soundEngine.updateEngine(nextVehicle.engineOn, nextVehicle.speed);
      state.updatePlayer({
        position: [...nextVehicle.position],
        rotationY: nextVehicle.rotationY,
        speed: Math.abs(nextVehicle.speed),
        animState: 'sitting',
      });
    }
  });

  return (
    <>
      {vehicles.map((v) => (
        <VehicleMesh key={v.id} vehicle={v} isNearby={v.id === nearbyVehicleId} />
      ))}
    </>
  );
}
