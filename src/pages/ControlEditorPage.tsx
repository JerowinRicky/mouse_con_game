import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  Copy,
  Download,
  Plus,
  RotateCcw,
  Sliders,
  Trash2,
  Upload,
} from 'lucide-react';
import { useGameStore } from '@/store/gameStore';
import { useProfileStore } from '@/profiles/profileStore';
import {
  ALL_GAME_ACTIONS,
  type ActionExecutionType,
  type GameActionId,
  type GestureMappingRule,
  type MappingContext,
  type TriggerSource,
} from '@/input-engine/mapping/MappingTypes';
import { detectMappingConflicts } from '@/input-engine/conflict-resolver/ConflictResolver';
import type { MouseButtonName } from '@/input-engine/types';
import type { RecognizedGestureKind } from '@/input-engine/gestures/GestureRecognizer';

const GESTURE_OPTIONS: RecognizedGestureKind[] = [
  'up',
  'down',
  'left',
  'right',
  'up_left',
  'up_right',
  'down_left',
  'down_right',
  'circle',
  'reverse_circle',
  'square',
  'triangle',
  'zigzag',
  'wave',
  'figure_eight',
  'spiral',
];

export function ControlEditorPage() {
  const setScreen = useGameStore((s) => s.setScreen);
  const hasStartedGame = useGameStore((s) => s.hasStartedGame);

  const profiles = useProfileStore((s) => s.profiles);
  const activeProfileId = useProfileStore((s) => s.activeProfileId);
  const setActiveProfile = useProfileStore((s) => s.setActiveProfile);
  const duplicateProfile = useProfileStore((s) => s.duplicateProfile);
  const renameProfile = useProfileStore((s) => s.renameProfile);
  const deleteProfile = useProfileStore((s) => s.deleteProfile);
  const resetProfiles = useProfileStore((s) => s.resetProfiles);
  const addRule = useProfileStore((s) => s.addRule);
  const updateRule = useProfileStore((s) => s.updateRule);
  const deleteRule = useProfileStore((s) => s.deleteRule);
  const exportProfileJson = useProfileStore((s) => s.exportProfileJson);
  const importProfileJson = useProfileStore((s) => s.importProfileJson);

  const activeProfile =
    profiles.find((p) => p.id === activeProfileId) ?? profiles[0];

  const [contextFilter, setContextFilter] = useState<'all' | MappingContext>('all');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [importText, setImportText] = useState('');
  const [showImportBox, setShowImportBox] = useState(false);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  const conflicts = useMemo(
    () => detectMappingConflicts(activeProfile.rules),
    [activeProfile.rules]
  );

  const filteredRules = activeProfile.rules.filter(
    (r) => contextFilter === 'all' || r.context === contextFilter
  );

  const handleAddRule = () => {
    const newRule: GestureMappingRule = {
      id: `rule_${Date.now()}`,
      name: 'New Custom Gesture Mapping',
      enabled: true,
      context: contextFilter === 'all' ? 'walking' : contextFilter,
      action: 'jump',
      executionType: 'trigger',
      triggerSource: 'gesture',
      gestureKind: 'up',
      sensitivity: 1.0,
      minDistancePx: 40,
      maxDistancePx: 1500,
      minSpeedPxPerSec: 200,
      maxDurationMs: 800,
      angleToleranceDeg: 25,
      activationDelayMs: 0,
      cooldownMs: 300,
      priority: 5,
      exclusive: true,
    };
    addRule(newRule);
    setEditingId(newRule.id);
  };

  const handleExport = () => {
    const json = exportProfileJson(activeProfile.id);
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `gesture-city-${activeProfile.name.toLowerCase().replace(/\s+/g, '-')}.json`;
    a.click();
    URL.revokeObjectURL(url);
    setStatusMsg(`Exported "${activeProfile.name}" JSON.`);
  };

  return (
    <div className="fixed inset-0 z-40 bg-slate-950 flex flex-col overflow-hidden">
      {/* Header */}
      <header className="flex flex-wrap items-center justify-between gap-3 px-6 py-3.5 border-b border-slate-800 bg-slate-950/90">
        <div className="flex items-center gap-3">
          <button
            onClick={() => setScreen(hasStartedGame ? 'playing' : 'main_menu')}
            className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-xl bg-slate-900 border border-slate-800 hover:border-cyan-500/50 text-sm text-slate-200 cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            Back
          </button>
          <div className="flex items-center gap-2">
            <Sliders className="w-5 h-5 text-cyan-400" />
            <h1 className="text-lg font-bold text-white tracking-wide">
              CONTROL & GESTURE EDITOR
            </h1>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={handleExport}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-900 border border-slate-800 text-xs text-slate-200 hover:border-cyan-500/50 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            Export JSON
          </button>
          <button
            onClick={() => setShowImportBox(!showImportBox)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-900 border border-slate-800 text-xs text-slate-200 hover:border-cyan-500/50 cursor-pointer"
          >
            <Upload className="w-3.5 h-3.5" />
            Import JSON
          </button>
          <button
            onClick={() => {
              resetProfiles();
              setStatusMsg('Reset all profiles to factory defaults.');
            }}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-900 border border-slate-800 text-xs text-rose-300 hover:border-rose-500/50 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Reset Defaults
          </button>
        </div>
      </header>

      {statusMsg && (
        <div className="mx-6 mt-3 px-4 py-2 rounded-xl bg-cyan-500/15 border border-cyan-500/40 text-xs text-cyan-200">
          {statusMsg}
        </div>
      )}

      {showImportBox && (
        <div className="mx-6 mt-3 p-4 rounded-xl bg-slate-900 border border-slate-700 space-y-2">
          <textarea
            value={importText}
            onChange={(e) => setImportText(e.target.value)}
            placeholder="Paste exported profile JSON here..."
            rows={4}
            className="w-full p-2.5 rounded-lg bg-slate-950 border border-slate-800 text-xs font-mono text-slate-200"
          />
          <div className="flex justify-end gap-2">
            <button
              onClick={() => {
                const res = importProfileJson(importText);
                if (res.ok && res.profile) {
                  setStatusMsg(`Imported profile "${res.profile.name}".`);
                  setShowImportBox(false);
                  setImportText('');
                } else {
                  setStatusMsg(`Import failed: ${res.error}`);
                }
              }}
              className="px-3 py-1.5 rounded-lg bg-cyan-500 text-slate-950 font-semibold text-xs cursor-pointer"
            >
              Confirm Import
            </button>
          </div>
        </div>
      )}

      <div className="flex-1 grid grid-cols-1 lg:grid-cols-12 min-h-0 p-4 gap-4 overflow-hidden">
        {/* Left: Profiles & Conflicts */}
        <aside className="lg:col-span-4 flex flex-col gap-4 overflow-y-auto pr-1">
          {/* Profile Selector */}
          <div className="p-4 rounded-2xl bg-slate-900/70 border border-slate-800 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-xs font-semibold uppercase tracking-wider text-cyan-400">
                Input Profiles
              </h2>
              <button
                onClick={() => {
                  const p = duplicateProfile(
                    activeProfile.id,
                    `${activeProfile.name} Custom`
                  );
                  if (p) setStatusMsg(`Duplicated profile as "${p.name}".`);
                }}
                className="inline-flex items-center gap-1 text-xs text-cyan-300 hover:text-cyan-200 cursor-pointer"
              >
                <Copy className="w-3.5 h-3.5" /> Duplicate
              </button>
            </div>

            <div className="space-y-1.5">
              {profiles.map((p) => (
                <div
                  key={p.id}
                  onClick={() => setActiveProfile(p.id)}
                  className={`p-2.5 rounded-xl border cursor-pointer flex items-center justify-between gap-2 ${
                    p.id === activeProfile.id
                      ? 'bg-cyan-500/15 border-cyan-400/60 text-white'
                      : 'bg-slate-950/60 border-slate-800 text-slate-300 hover:border-slate-700'
                  }`}
                >
                  <div className="min-w-0">
                    <div className="text-sm font-semibold truncate">{p.name}</div>
                    <div className="text-[11px] text-slate-400 truncate">
                      {p.description}
                    </div>
                  </div>
                  {!p.builtIn && (
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        deleteProfile(p.id);
                      }}
                      className="p-1.5 text-slate-400 hover:text-rose-400 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              ))}
            </div>

            {!activeProfile.builtIn && (
              <div className="pt-2 border-t border-slate-800 flex items-center gap-2">
                <input
                  type="text"
                  value={activeProfile.name}
                  onChange={(e) => renameProfile(activeProfile.id, e.target.value)}
                  className="flex-1 px-2.5 py-1.5 rounded-lg bg-slate-950 border border-slate-700 text-xs text-white"
                />
              </div>
            )}
          </div>

          {/* Conflict Resolver Panel */}
          <div className="p-4 rounded-2xl bg-slate-900/70 border border-slate-800 space-y-2.5">
            <div className="flex items-center justify-between">
              <h2 className="text-xs font-semibold uppercase tracking-wider text-amber-400 flex items-center gap-1.5">
                <AlertTriangle className="w-4 h-4" />
                Conflict Inspector ({conflicts.length})
              </h2>
            </div>
            {conflicts.length === 0 ? (
              <p className="text-xs text-emerald-400">
                No mapping conflicts detected in "{activeProfile.name}".
              </p>
            ) : (
              <div className="space-y-2">
                {conflicts.map((c) => (
                  <div
                    key={c.id}
                    className={`p-2.5 rounded-xl border text-xs space-y-1.5 ${
                      c.severity === 'high'
                        ? 'bg-rose-500/10 border-rose-500/40 text-rose-200'
                        : 'bg-amber-500/10 border-amber-500/40 text-amber-200'
                    }`}
                  >
                    <div>{c.reason}</div>
                    <div className="flex gap-2">
                      <button
                        onClick={() =>
                          updateRule(c.ruleA.id, { priority: c.ruleA.priority + 2 })
                        }
                        className="px-2 py-1 rounded bg-slate-900 text-cyan-300 text-[11px] cursor-pointer"
                      >
                        Prioritize "{c.ruleA.name.slice(0, 16)}"
                      </button>
                      <button
                        onClick={() => updateRule(c.ruleB.id, { enabled: false })}
                        className="px-2 py-1 rounded bg-slate-900 text-rose-300 text-[11px] cursor-pointer"
                      >
                        Disable 2nd
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </aside>

        {/* Right: Mappings List & Editor */}
        <section className="lg:col-span-8 flex flex-col gap-3 min-h-0">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-1.5">
              {(['all', 'walking', 'driving', 'global'] as const).map((ctx) => (
                <button
                  key={ctx}
                  onClick={() => setContextFilter(ctx)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-medium capitalize border cursor-pointer ${
                    contextFilter === ctx
                      ? 'bg-cyan-500/20 border-cyan-400 text-cyan-300'
                      : 'bg-slate-900 border-slate-800 text-slate-400'
                  }`}
                >
                  {ctx}
                </button>
              ))}
            </div>

            <button
              onClick={handleAddRule}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-semibold text-xs cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              Add Mapping
            </button>
          </div>

          <div className="flex-1 overflow-y-auto space-y-2.5 pr-1">
            {filteredRules.map((rule) => {
              const isEditing = editingId === rule.id;
              return (
                <div
                  key={rule.id}
                  className="p-3.5 rounded-2xl bg-slate-900/75 border border-slate-800 space-y-3"
                >
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <input
                        type="checkbox"
                        checked={rule.enabled}
                        onChange={(e) =>
                          updateRule(rule.id, { enabled: e.target.checked })
                        }
                        className="accent-cyan-400 w-4 h-4 cursor-pointer"
                      />
                      <div className="min-w-0">
                        <div className="text-sm font-semibold text-white truncate">
                          {rule.name}
                        </div>
                        <div className="text-xs text-slate-400">
                          <span className="text-cyan-300 uppercase">{rule.context}</span> •{' '}
                          Action: <span className="text-white">{rule.action}</span> •{' '}
                          Priority: {rule.priority}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => setEditingId(isEditing ? null : rule.id)}
                        className="px-3 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs text-slate-200 cursor-pointer"
                      >
                        {isEditing ? 'Done' : 'Edit'}
                      </button>
                      <button
                        onClick={() => deleteRule(rule.id)}
                        className="p-1.5 rounded-lg bg-slate-950 text-slate-400 hover:text-rose-400 cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  {isEditing && (
                    <div className="pt-3 border-t border-slate-800 grid grid-cols-2 md:grid-cols-3 gap-3 text-xs">
                      <label className="space-y-1">
                        <span className="text-slate-400">Name</span>
                        <input
                          type="text"
                          value={rule.name}
                          onChange={(e) => updateRule(rule.id, { name: e.target.value })}
                          className="w-full px-2 py-1.5 rounded bg-slate-950 border border-slate-700 text-white"
                        />
                      </label>

                      <label className="space-y-1">
                        <span className="text-slate-400">Game Action</span>
                        <select
                          value={rule.action}
                          onChange={(e) =>
                            updateRule(rule.id, { action: e.target.value as GameActionId })
                          }
                          className="w-full px-2 py-1.5 rounded bg-slate-950 border border-slate-700 text-white"
                        >
                          {ALL_GAME_ACTIONS.map((a) => (
                            <option key={a.id} value={a.id}>
                              {a.label} ({a.context})
                            </option>
                          ))}
                        </select>
                      </label>

                      <label className="space-y-1">
                        <span className="text-slate-400">Trigger Source</span>
                        <select
                          value={rule.triggerSource}
                          onChange={(e) =>
                            updateRule(rule.id, {
                              triggerSource: e.target.value as TriggerSource,
                            })
                          }
                          className="w-full px-2 py-1.5 rounded bg-slate-950 border border-slate-700 text-white"
                        >
                          <option value="mouse_button">Mouse Button</option>
                          <option value="gesture">Gesture</option>
                          <option value="wheel">Mouse Wheel</option>
                          <option value="touchpad">Touchpad</option>
                          <option value="sequence">Sequence</option>
                        </select>
                      </label>

                      {rule.triggerSource === 'mouse_button' && (
                        <label className="space-y-1">
                          <span className="text-slate-400">Button</span>
                          <select
                            value={rule.button ?? 'left'}
                            onChange={(e) =>
                              updateRule(rule.id, {
                                button: e.target.value as MouseButtonName,
                              })
                            }
                            className="w-full px-2 py-1.5 rounded bg-slate-950 border border-slate-700 text-white"
                          >
                            <option value="left">Left</option>
                            <option value="right">Right</option>
                            <option value="middle">Middle</option>
                            <option value="back">Back</option>
                            <option value="forward">Forward</option>
                          </select>
                        </label>
                      )}

                      {rule.triggerSource === 'gesture' && (
                        <label className="space-y-1">
                          <span className="text-slate-400">Gesture Shape</span>
                          <select
                            value={rule.gestureKind ?? 'up'}
                            onChange={(e) =>
                              updateRule(rule.id, {
                                gestureKind: e.target.value as RecognizedGestureKind,
                              })
                            }
                            className="w-full px-2 py-1.5 rounded bg-slate-950 border border-slate-700 text-white"
                          >
                            {GESTURE_OPTIONS.map((g) => (
                              <option key={g} value={g}>
                                {g}
                              </option>
                            ))}
                          </select>
                        </label>
                      )}

                      <label className="space-y-1">
                        <span className="text-slate-400">Execution Type</span>
                        <select
                          value={rule.executionType}
                          onChange={(e) =>
                            updateRule(rule.id, {
                              executionType: e.target.value as ActionExecutionType,
                            })
                          }
                          className="w-full px-2 py-1.5 rounded bg-slate-950 border border-slate-700 text-white"
                        >
                          <option value="trigger">Trigger</option>
                          <option value="hold">Hold</option>
                          <option value="toggle">Toggle</option>
                          <option value="continuous_axis">Continuous Axis</option>
                          <option value="analog">Analog</option>
                          <option value="context_dependent">Context Dependent</option>
                        </select>
                      </label>

                      <label className="space-y-1">
                        <span className="text-slate-400">Sensitivity ({rule.sensitivity})</span>
                        <input
                          type="number"
                          step={0.1}
                          min={0.1}
                          max={3}
                          value={rule.sensitivity}
                          onChange={(e) =>
                            updateRule(rule.id, {
                              sensitivity: parseFloat(e.target.value) || 1,
                            })
                          }
                          className="w-full px-2 py-1.5 rounded bg-slate-950 border border-slate-700 text-white"
                        />
                      </label>

                      <label className="space-y-1">
                        <span className="text-slate-400">Min Speed (px/s)</span>
                        <input
                          type="number"
                          step={50}
                          min={0}
                          value={rule.minSpeedPxPerSec}
                          onChange={(e) =>
                            updateRule(rule.id, {
                              minSpeedPxPerSec: parseInt(e.target.value, 10) || 0,
                            })
                          }
                          className="w-full px-2 py-1.5 rounded bg-slate-950 border border-slate-700 text-white"
                        />
                      </label>

                      <label className="space-y-1">
                        <span className="text-slate-400">Cooldown (ms)</span>
                        <input
                          type="number"
                          step={50}
                          min={0}
                          value={rule.cooldownMs}
                          onChange={(e) =>
                            updateRule(rule.id, {
                              cooldownMs: parseInt(e.target.value, 10) || 0,
                            })
                          }
                          className="w-full px-2 py-1.5 rounded bg-slate-950 border border-slate-700 text-white"
                        />
                      </label>

                      <label className="space-y-1">
                        <span className="text-slate-400">Priority (1-10)</span>
                        <input
                          type="number"
                          min={1}
                          max={10}
                          value={rule.priority}
                          onChange={(e) =>
                            updateRule(rule.id, {
                              priority: parseInt(e.target.value, 10) || 5,
                            })
                          }
                          className="w-full px-2 py-1.5 rounded bg-slate-950 border border-slate-700 text-white"
                        />
                      </label>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </section>
      </div>
    </div>
  );
}
