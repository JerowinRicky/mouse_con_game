import { create } from 'zustand';
import { BUILT_IN_PROFILES } from '@/profiles/defaultProfiles';
import type {
  ControlProfile,
  GestureMappingRule,
} from '@/input-engine/mapping/MappingTypes';

const STORAGE_KEY = 'gesture_city_profiles_v1';

interface PersistedProfiles {
  version: 1;
  activeProfileId: string;
  profiles: ControlProfile[];
}

function loadInitialProfiles(): PersistedProfiles {
  try {
    if (typeof localStorage !== 'undefined') {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as PersistedProfiles;
        if (parsed?.version === 1 && Array.isArray(parsed.profiles) && parsed.profiles.length > 0) {
          return parsed;
        }
      }
    }
  } catch {
    // Fallback to built-in
  }
  return {
    version: 1,
    activeProfileId: 'default',
    profiles: structuredClone(BUILT_IN_PROFILES),
  };
}

function persistProfiles(state: { activeProfileId: string; profiles: ControlProfile[] }): void {
  try {
    if (typeof localStorage !== 'undefined') {
      const payload: PersistedProfiles = {
        version: 1,
        activeProfileId: state.activeProfileId,
        profiles: state.profiles,
      };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    }
  } catch {
    // Ignore storage errors
  }
}

export interface ProfileStore {
  activeProfileId: string;
  profiles: ControlProfile[];

  getActiveProfile: () => ControlProfile;
  setActiveProfile: (id: string) => void;
  duplicateProfile: (id: string, newName: string) => ControlProfile | null;
  renameProfile: (id: string, newName: string) => void;
  deleteProfile: (id: string) => void;
  resetProfiles: () => void;

  addRule: (rule: GestureMappingRule) => void;
  updateRule: (ruleId: string, patch: Partial<GestureMappingRule>) => void;
  deleteRule: (ruleId: string) => void;

  exportProfileJson: (id: string) => string;
  importProfileJson: (jsonStr: string) => { ok: boolean; error?: string; profile?: ControlProfile };
}

const initial = loadInitialProfiles();

export const useProfileStore = create<ProfileStore>((set, get) => ({
  activeProfileId: initial.activeProfileId,
  profiles: initial.profiles,

  getActiveProfile: () => {
    const s = get();
    return s.profiles.find((p) => p.id === s.activeProfileId) ?? s.profiles[0];
  },

  setActiveProfile: (id) =>
    set((s) => {
      const next = { ...s, activeProfileId: id };
      persistProfiles(next);
      return { activeProfileId: id };
    }),

  duplicateProfile: (id, newName) => {
    const src = get().profiles.find((p) => p.id === id);
    if (!src) return null;
    const copy: ControlProfile = {
      ...structuredClone(src),
      id: `custom_${Date.now()}`,
      name: newName.trim() || `${src.name} Copy`,
      builtIn: false,
    };
    set((s) => {
      const profiles = [...s.profiles, copy];
      persistProfiles({ activeProfileId: copy.id, profiles });
      return { profiles, activeProfileId: copy.id };
    });
    return copy;
  },

  renameProfile: (id, newName) =>
    set((s) => {
      const profiles = s.profiles.map((p) =>
        p.id === id ? { ...p, name: newName.trim() || p.name } : p
      );
      persistProfiles({ activeProfileId: s.activeProfileId, profiles });
      return { profiles };
    }),

  deleteProfile: (id) =>
    set((s) => {
      const target = s.profiles.find((p) => p.id === id);
      if (!target || target.builtIn) return s;
      const profiles = s.profiles.filter((p) => p.id !== id);
      const activeProfileId =
        s.activeProfileId === id ? profiles[0]?.id ?? 'default' : s.activeProfileId;
      persistProfiles({ activeProfileId, profiles });
      return { profiles, activeProfileId };
    }),

  resetProfiles: () =>
    set(() => {
      const fresh = structuredClone(BUILT_IN_PROFILES);
      persistProfiles({ activeProfileId: 'default', profiles: fresh });
      return { profiles: fresh, activeProfileId: 'default' };
    }),

  addRule: (rule) =>
    set((s) => {
      const profiles = s.profiles.map((p) =>
        p.id === s.activeProfileId ? { ...p, rules: [...p.rules, rule] } : p
      );
      persistProfiles({ activeProfileId: s.activeProfileId, profiles });
      return { profiles };
    }),

  updateRule: (ruleId, patch) =>
    set((s) => {
      const profiles = s.profiles.map((p) =>
        p.id === s.activeProfileId
          ? {
              ...p,
              rules: p.rules.map((r) => (r.id === ruleId ? { ...r, ...patch } : r)),
            }
          : p
      );
      persistProfiles({ activeProfileId: s.activeProfileId, profiles });
      return { profiles };
    }),

  deleteRule: (ruleId) =>
    set((s) => {
      const profiles = s.profiles.map((p) =>
        p.id === s.activeProfileId
          ? { ...p, rules: p.rules.filter((r) => r.id !== ruleId) }
          : p
      );
      persistProfiles({ activeProfileId: s.activeProfileId, profiles });
      return { profiles };
    }),

  exportProfileJson: (id) => {
    const p = get().profiles.find((prof) => prof.id === id) ?? get().getActiveProfile();
    return JSON.stringify(p, null, 2);
  },

  importProfileJson: (jsonStr) => {
    try {
      const parsed = JSON.parse(jsonStr) as ControlProfile;
      if (parsed.version !== 1 || !parsed.name || !Array.isArray(parsed.rules)) {
        return { ok: false, error: 'Invalid profile JSON schema (expected version: 1).' };
      }
      const imported: ControlProfile = {
        ...parsed,
        id: `imported_${Date.now()}`,
        builtIn: false,
      };
      set((s) => {
        const profiles = [...s.profiles, imported];
        persistProfiles({ activeProfileId: imported.id, profiles });
        return { profiles, activeProfileId: imported.id };
      });
      return { ok: true, profile: imported };
    } catch (e) {
      return { ok: false, error: (e as Error).message };
    }
  },
}));
