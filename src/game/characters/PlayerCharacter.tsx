import { useEffect, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { useGameStore } from '@/store/gameStore';
import { resolveCircleRectCollision } from '@/game/world/cityLayout';

export function PlayerCharacter() {
  const { gl } = useThree();
  const groupRef = useRef<THREE.Group>(null);
  const leftArmRef = useRef<THREE.Group>(null);
  const rightArmRef = useRef<THREE.Group>(null);
  const leftLegRef = useRef<THREE.Group>(null);
  const rightLegRef = useRef<THREE.Group>(null);
  const torsoRef = useRef<THREE.Group>(null);

  const mouseMoveControl = useRef({
    leftHeld: false,
    crouching: false,
    jumpRequested: false,
    cursorNormX: 0, // -1..1 from screen center
    cursorNormY: 0, // -1..1 from screen center
    lastLeftClickTime: 0,
  });

  const posRef = useRef(new THREE.Vector3(0, 0, 12));
  const velYRef = useRef(0);
  const groundedRef = useRef(true);
  const rotYRef = useRef(Math.PI);
  const walkCycleRef = useRef(0);
  const prevModeRef = useRef<'walking' | 'driving'>('walking');

  useEffect(() => {
    const dom = gl.domElement;

    const updateCursorNorm = (e: PointerEvent) => {
      const rect = dom.getBoundingClientRect();
      const nx = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      const ny = ((e.clientY - rect.top) / rect.height) * 2 - 1;
      mouseMoveControl.current.cursorNormX = Math.max(-1, Math.min(1, nx));
      mouseMoveControl.current.cursorNormY = Math.max(-1, Math.min(1, ny));
    };

    const onPointerDown = (e: PointerEvent) => {
      const state = useGameStore.getState();
      if (state.screen !== 'playing' || state.isPaused || state.gameplayMode !== 'walking') {
        return;
      }
      updateCursorNorm(e);

      if (e.button === 0) {
        const now = performance.now();
        if (now - mouseMoveControl.current.lastLeftClickTime < 280) {
          mouseMoveControl.current.jumpRequested = true;
        }
        mouseMoveControl.current.lastLeftClickTime = now;
        mouseMoveControl.current.leftHeld = true;
      } else if (e.button === 1) {
        e.preventDefault();
        mouseMoveControl.current.crouching = !mouseMoveControl.current.crouching;
      }
    };

    const onPointerMove = (e: PointerEvent) => {
      if (mouseMoveControl.current.leftHeld) {
        updateCursorNorm(e);
      }
    };

    const onPointerUp = (e: PointerEvent) => {
      if (e.button === 0) {
        mouseMoveControl.current.leftHeld = false;
      }
    };

    dom.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);

    return () => {
      dom.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
    };
  }, [gl]);

  useFrame((_, rawDelta) => {
    const delta = Math.min(rawDelta, 0.05);
    const state = useGameStore.getState();

    // Sync position when exiting a vehicle
    if (prevModeRef.current === 'driving' && state.gameplayMode === 'walking') {
      posRef.current.set(...state.player.position);
      rotYRef.current = state.player.rotationY;
    }
    prevModeRef.current = state.gameplayMode;

    if (state.screen !== 'playing' || state.isPaused || state.gameplayMode !== 'walking') {
      return;
    }

    const ctrl = mouseMoveControl.current;
    let speed = 0;
    let animState: 'idle' | 'walking' | 'running' | 'jumping' | 'crouching' =
      ctrl.crouching ? 'crouching' : 'idle';

    // Mouse-driven locomotion: holding left click moves forward; cursor distance above center boosts to run
    if (ctrl.leftHeld) {
      const forwardIntent = Math.max(0.25, -ctrl.cursorNormY + 0.55);
      const isRunning = !ctrl.crouching && forwardIntent > 0.95;
      const maxSpeed = ctrl.crouching ? 2.6 : isRunning ? 9.5 : 5.2;
      speed = maxSpeed * Math.min(1, forwardIntent);

      // Steer character smoothly using camera yaw + cursor X offset
      const targetYaw = state.camera.yaw + Math.PI - ctrl.cursorNormX * 0.9;
      let diff = targetYaw - rotYRef.current;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      rotYRef.current += diff * Math.min(1, delta * 9);

      const nextX = posRef.current.x + Math.sin(rotYRef.current) * speed * delta;
      const nextZ = posRef.current.z + Math.cos(rotYRef.current) * speed * delta;
      const resolved = resolveCircleRectCollision(nextX, nextZ, 0.45);
      posRef.current.x = resolved.x;
      posRef.current.z = resolved.z;

      animState = ctrl.crouching ? 'crouching' : isRunning ? 'running' : 'walking';
    }

    // Jump physics
    if (ctrl.jumpRequested && groundedRef.current) {
      velYRef.current = 7.2;
      groundedRef.current = false;
      ctrl.crouching = false;
    }
    ctrl.jumpRequested = false;

    if (!groundedRef.current) {
      velYRef.current -= 19.6 * delta;
      posRef.current.y += velYRef.current * delta;
      if (posRef.current.y <= 0) {
        posRef.current.y = 0;
        velYRef.current = 0;
        groundedRef.current = true;
      } else {
        animState = 'jumping';
      }
    }

    // Update 3D group transform
    if (groupRef.current) {
      groupRef.current.position.copy(posRef.current);
      groupRef.current.rotation.y = rotYRef.current;
    }

    // Procedural limb animation
    if (animState === 'walking' || animState === 'running') {
      walkCycleRef.current += delta * (animState === 'running' ? 14 : 8.5);
    } else {
      walkCycleRef.current += delta * 2;
    }

    const swing =
      animState === 'walking' || animState === 'running'
        ? Math.sin(walkCycleRef.current) * (animState === 'running' ? 0.75 : 0.48)
        : animState === 'jumping'
          ? 0.45
          : 0;

    if (leftLegRef.current && rightLegRef.current) {
      leftLegRef.current.rotation.x = swing;
      rightLegRef.current.rotation.x = -swing;
    }
    if (leftArmRef.current && rightArmRef.current) {
      leftArmRef.current.rotation.x = -swing * 0.85;
      rightArmRef.current.rotation.x = swing * 0.85;
    }
    if (torsoRef.current) {
      const targetY = animState === 'crouching' ? 0.78 : 1.08;
      torsoRef.current.position.y = THREE.MathUtils.lerp(
        torsoRef.current.position.y,
        targetY,
        delta * 10
      );
      torsoRef.current.rotation.x = animState === 'crouching' ? 0.28 : animState === 'running' ? 0.14 : 0;
    }

    // Sync store
    state.updatePlayer({
      position: [posRef.current.x, posRef.current.y, posRef.current.z],
      rotationY: rotYRef.current,
      speed,
      animState,
      isGrounded: groundedRef.current,
    });
  });

  const firstPerson = useGameStore((s) => s.camera.firstPerson);
  const gameplayMode = useGameStore((s) => s.gameplayMode);

  return (
    <group
      ref={groupRef}
      position={[0, 0, 12]}
      visible={!firstPerson && gameplayMode === 'walking'}
    >
      {/* Torso + Head */}
      <group ref={torsoRef} position={[0, 1.08, 0]}>
        {/* Jacket / Torso */}
        <mesh position={[0, 0.18, 0]} castShadow>
          <boxGeometry args={[0.5, 0.62, 0.28]} />
          <meshStandardMaterial color="#0f172a" roughness={0.65} />
        </mesh>
        {/* Cyan jacket stripe */}
        <mesh position={[0, 0.2, 0.145]}>
          <boxGeometry args={[0.1, 0.56, 0.02]} />
          <meshStandardMaterial color="#38bdf8" emissive="#0284c7" emissiveIntensity={0.4} />
        </mesh>

        {/* Head */}
        <mesh position={[0, 0.68, 0]} castShadow>
          <sphereGeometry args={[0.19, 16, 16]} />
          <meshStandardMaterial color="#e2b49a" roughness={0.6} />
        </mesh>
        {/* Hair */}
        <mesh position={[0, 0.76, -0.02]} castShadow>
          <sphereGeometry args={[0.195, 14, 14, 0, Math.PI * 2, 0, Math.PI * 0.58]} />
          <meshStandardMaterial color="#1e293b" roughness={0.8} />
        </mesh>

        {/* Left Arm */}
        <group ref={leftArmRef} position={[-0.33, 0.42, 0]}>
          <mesh position={[0, -0.24, 0]} castShadow>
            <boxGeometry args={[0.15, 0.54, 0.16]} />
            <meshStandardMaterial color="#1e293b" roughness={0.65} />
          </mesh>
        </group>

        {/* Right Arm */}
        <group ref={rightArmRef} position={[0.33, 0.42, 0]}>
          <mesh position={[0, -0.24, 0]} castShadow>
            <boxGeometry args={[0.15, 0.54, 0.16]} />
            <meshStandardMaterial color="#1e293b" roughness={0.65} />
          </mesh>
        </group>
      </group>

      {/* Left Leg */}
      <group ref={leftLegRef} position={[-0.14, 0.75, 0]}>
        <mesh position={[0, -0.35, 0]} castShadow>
          <boxGeometry args={[0.19, 0.7, 0.2]} />
          <meshStandardMaterial color="#334155" roughness={0.8} />
        </mesh>
        <mesh position={[0, -0.7, 0.04]} castShadow>
          <boxGeometry args={[0.2, 0.1, 0.28]} />
          <meshStandardMaterial color="#020617" roughness={0.5} />
        </mesh>
      </group>

      {/* Right Leg */}
      <group ref={rightLegRef} position={[0.14, 0.75, 0]}>
        <mesh position={[0, -0.35, 0]} castShadow>
          <boxGeometry args={[0.19, 0.7, 0.2]} />
          <meshStandardMaterial color="#334155" roughness={0.8} />
        </mesh>
        <mesh position={[0, -0.7, 0.04]} castShadow>
          <boxGeometry args={[0.2, 0.1, 0.28]} />
          <meshStandardMaterial color="#020617" roughness={0.5} />
        </mesh>
      </group>
    </group>
  );
}
