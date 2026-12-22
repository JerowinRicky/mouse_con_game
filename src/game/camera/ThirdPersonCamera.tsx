import { useEffect, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { useGameStore } from '@/store/gameStore';

export function ThirdPersonCamera() {
  const { camera: threeCam, gl } = useThree();
  const isRightDragging = useRef(false);
  const lastPointer = useRef({ x: 0, y: 0 });
  const targetLookAt = useRef(new THREE.Vector3());
  const desiredPos = useRef(new THREE.Vector3());

  useEffect(() => {
    const dom = gl.domElement;

    const onPointerDown = (e: PointerEvent) => {
      if (e.button === 2) {
        isRightDragging.current = true;
        lastPointer.current = { x: e.clientX, y: e.clientY };
      }
    };

    const onPointerMove = (e: PointerEvent) => {
      const state = useGameStore.getState();
      if (state.screen !== 'playing' || state.isPaused) return;

      const locked = document.pointerLockElement === dom;
      if (!isRightDragging.current && !locked) return;

      const dx = locked ? e.movementX : e.clientX - lastPointer.current.x;
      const dy = locked ? e.movementY : e.clientY - lastPointer.current.y;
      lastPointer.current = { x: e.clientX, y: e.clientY };

      const sens = state.camera.sensitivity;
      const nextYaw = state.camera.yaw - dx * sens;
      const nextPitch = Math.max(
        -0.25,
        Math.min(1.15, state.camera.pitch + dy * sens)
      );
      state.updateCamera({ yaw: nextYaw, pitch: nextPitch });
    };

    const onPointerUp = (e: PointerEvent) => {
      if (e.button === 2) {
        isRightDragging.current = false;
      }
    };

    const onWheel = (e: WheelEvent) => {
      const state = useGameStore.getState();
      if (state.screen !== 'playing' || state.isPaused) return;
      const nextDist = Math.max(
        2.5,
        Math.min(16, state.camera.distance + e.deltaY * 0.004)
      );
      state.updateCamera({ distance: nextDist });
    };

    const onContextMenu = (e: MouseEvent) => e.preventDefault();

    dom.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
    dom.addEventListener('wheel', onWheel, { passive: true });
    dom.addEventListener('contextmenu', onContextMenu);

    return () => {
      dom.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      dom.removeEventListener('wheel', onWheel);
      dom.removeEventListener('contextmenu', onContextMenu);
    };
  }, [gl]);

  useFrame((_, delta) => {
    const state = useGameStore.getState();
    const { player, camera } = state;
    const [px, py, pz] = player.position;

    if (camera.firstPerson) {
      const headHeight = player.animState === 'crouching' ? 1.05 : 1.62;
      desiredPos.current.set(px, py + headHeight, pz);
      threeCam.position.lerp(desiredPos.current, Math.min(1, delta * 18));

      const lookDist = 10;
      targetLookAt.current.set(
        px - Math.sin(camera.yaw) * Math.cos(camera.pitch) * lookDist,
        py + headHeight - Math.sin(camera.pitch) * lookDist,
        pz - Math.cos(camera.yaw) * Math.cos(camera.pitch) * lookDist
      );
      threeCam.lookAt(targetLookAt.current);
      return;
    }

    const horizDist = Math.cos(camera.pitch) * camera.distance;
    const vertDist = Math.sin(camera.pitch) * camera.distance;

    desiredPos.current.set(
      px + Math.sin(camera.yaw) * horizDist,
      Math.max(0.6, py + camera.heightOffset + vertDist),
      pz + Math.cos(camera.yaw) * horizDist
    );

    const smooth = 1 - Math.exp(-camera.smoothing * delta);
    threeCam.position.lerp(desiredPos.current, smooth);

    targetLookAt.current.set(px, py + camera.heightOffset * 0.85, pz);
    threeCam.lookAt(targetLookAt.current);
  });

  return null;
}
