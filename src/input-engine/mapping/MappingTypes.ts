import type { MouseButtonEventKind, MouseButtonName } from '@/input-engine/types';
import type { RecognizedGestureKind } from '@/input-engine/gestures/GestureRecognizer';
import type { TouchpadGestureKind } from '@/input-engine/adapters/touchpad/TouchpadTracker';

export type GameActionId =
  | 'walk_forward'
  | 'walk_backward'
  | 'turn_left'
  | 'turn_right'
  | 'run'
  | 'jump'
  | 'super_jump'
  | 'crouch'
  | 'interact'
  | 'enter_vehicle'
  | 'accelerate'
  | 'brake'
  | 'reverse'
  | 'steer_left'
  | 'steer_right'
  | 'handbrake'
  | 'horn'
  | 'toggle_headlights'
  | 'toggle_engine'
  | 'exit_vehicle'
  | 'special_driving_action'
  | 'camera_orbit'
  | 'camera_zoom_in'
  | 'camera_zoom_out'
  | 'toggle_first_person'
  | 'pause_menu';

export type ActionExecutionType =
  | 'trigger'
  | 'hold'
  | 'toggle'
  | 'continuous_axis'
  | 'analog'
  | 'repeated'
  | 'sequence'
  | 'context_dependent';

export type MappingContext = 'walking' | 'driving' | 'global';

export type TriggerSource =
  | 'mouse_button'
  | 'gesture'
  | 'wheel'
  | 'touchpad'
  | 'sequence';

export interface GestureMappingRule {
  id: string;
  name: string;
  enabled: boolean;
  context: MappingContext;
  action: GameActionId;
  executionType: ActionExecutionType;
  triggerSource: TriggerSource;

  // Trigger specifics
  button?: MouseButtonName;
  buttonEvent?: MouseButtonEventKind | 'hold';
  gestureKind?: RecognizedGestureKind;
  wheelDirection?: 'up' | 'down' | 'left' | 'right';
  touchpadKind?: TouchpadGestureKind;
  sequence?: string[];

  // Thresholds & tuning
  sensitivity: number;
  minDistancePx: number;
  maxDistancePx: number;
  minSpeedPxPerSec: number;
  maxDurationMs: number;
  angleToleranceDeg: number;
  activationDelayMs: number;
  cooldownMs: number;
  priority: number;
  exclusive: boolean;
}

export interface ControlProfile {
  version: 1;
  id: string;
  name: string;
  description: string;
  builtIn: boolean;
  rules: GestureMappingRule[];
}

export const ALL_GAME_ACTIONS: Array<{ id: GameActionId; label: string; context: MappingContext }> = [
  { id: 'walk_forward', label: 'Walk Forward', context: 'walking' },
  { id: 'walk_backward', label: 'Walk Backward', context: 'walking' },
  { id: 'turn_left', label: 'Turn Left', context: 'walking' },
  { id: 'turn_right', label: 'Turn Right', context: 'walking' },
  { id: 'run', label: 'Run / Sprint', context: 'walking' },
  { id: 'jump', label: 'Jump', context: 'walking' },
  { id: 'super_jump', label: 'Super Jump', context: 'walking' },
  { id: 'crouch', label: 'Crouch', context: 'walking' },
  { id: 'interact', label: 'Interact', context: 'walking' },
  { id: 'enter_vehicle', label: 'Enter Vehicle', context: 'walking' },
  { id: 'accelerate', label: 'Accelerate', context: 'driving' },
  { id: 'brake', label: 'Brake', context: 'driving' },
  { id: 'reverse', label: 'Reverse', context: 'driving' },
  { id: 'steer_left', label: 'Steer Left', context: 'driving' },
  { id: 'steer_right', label: 'Steer Right', context: 'driving' },
  { id: 'handbrake', label: 'Handbrake', context: 'driving' },
  { id: 'horn', label: 'Horn', context: 'driving' },
  { id: 'toggle_headlights', label: 'Toggle Headlights', context: 'driving' },
  { id: 'toggle_engine', label: 'Engine Start/Stop', context: 'driving' },
  { id: 'exit_vehicle', label: 'Exit Vehicle', context: 'driving' },
  { id: 'special_driving_action', label: 'Special Driving Boost', context: 'driving' },
  { id: 'camera_orbit', label: 'Orbit Camera', context: 'global' },
  { id: 'camera_zoom_in', label: 'Zoom In', context: 'global' },
  { id: 'camera_zoom_out', label: 'Zoom Out', context: 'global' },
  { id: 'toggle_first_person', label: 'Toggle 1st/3rd Person', context: 'global' },
  { id: 'pause_menu', label: 'Pause Menu', context: 'global' },
];
