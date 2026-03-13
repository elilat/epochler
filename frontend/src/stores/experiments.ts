import { create } from 'zustand';
import { api } from '@/lib/api';

export interface Experiment {
  id: string;
  contract_id: string;
  run_number: number;
  created_at: string;
  hypothesis: string;
  code_diff: string;
  metrics: Record<string, unknown>;
  timing_seconds: number | null;
  memory_peak_mb: number | null;
  status: 'keep' | 'discard' | 'verify' | 'crash' | 'running';
  verdict_reason: string;
  lessons_learned: string;
  next_direction: string;
  search_queries: Array<{ query: string; summary: string }>;
}

export interface Activity {
  timestamp: string;
  activity_type: string;
  summary: string;
  detail: string;
  experiment_id: string | null;
  phase_name?: string | null;
}

interface ExperimentsState {
  experiments: Experiment[];
  activities: Activity[];
  currentActivity: Activity | null;
  trainingOutput: string[];
  contractId: string | null;
  bestMetricValue: number | null;
  currentPhase: string | null;
  completedPhases: string[];

  setContractId: (id: string) => void;
  loadExperiments: (contractId: string) => Promise<void>;
  loadActivities: (contractId: string) => Promise<void>;
  addExperiment: (exp: Experiment) => void;
  upsertExperiment: (exp: Experiment) => void;
  updateExperiment: (id: string, patch: Partial<Experiment>) => void;
  addActivity: (act: Activity) => void;
  setCurrentActivity: (act: Activity | null) => void;
  setCompletedFromContract: (phases: Record<string, { status: string }>) => void;
  appendTrainingLine: (line: string) => void;
  clearTrainingOutput: () => void;
  clearAll: () => void;
}

const PHASE_ORDER = ['discovery', 'preprocessing', 'featurization_or_materialization', 'training', 'evaluation', 'analysis'];

function derivePhases(activities: Activity[], incoming: Activity | null) {
  const completed = new Set<string>();
  const seen = new Set<string>();

  for (const a of activities) {
    if (a.phase_name) {
      seen.add(a.phase_name);
      if (a.activity_type === 'logging') {
        completed.add(a.phase_name);
      }
    }
  }

  const current = incoming?.phase_name ?? null;
  if (current) {
    const idx = PHASE_ORDER.indexOf(current);
    for (let i = 0; i < idx; i++) {
      completed.add(PHASE_ORDER[i]);
    }
  }

  // If we see activities for later phases, earlier phases must be done
  for (const phase of seen) {
    const idx = PHASE_ORDER.indexOf(phase);
    for (let i = 0; i < idx; i++) {
      completed.add(PHASE_ORDER[i]);
    }
  }

  return {
    currentPhase: current,
    completedPhases: PHASE_ORDER.filter((p) => completed.has(p)),
  };
}

export const useExperiments = create<ExperimentsState>((set) => ({
  experiments: [],
  activities: [],
  currentActivity: null,
  trainingOutput: [],
  contractId: null,
  bestMetricValue: null,
  currentPhase: null,
  completedPhases: [],

  setContractId: (id: string) => set({ contractId: id }),

  loadExperiments: async (contractId: string) => {
    try {
      const exps = await api.listExperiments(contractId);
      set({ experiments: exps as unknown as Experiment[], contractId });
    } catch {
      /* ignore */
    }
  },

  loadActivities: async (contractId: string) => {
    try {
      const loaded = await api.getActivity(contractId) as unknown as Activity[];
      const last = loaded.length > 0 ? loaded[loaded.length - 1] : null;
      const { currentPhase, completedPhases } = derivePhases(loaded, last);
      set({ activities: loaded, currentPhase, completedPhases });
    } catch {
      /* ignore */
    }
  },

  addExperiment: (exp: Experiment) =>
    set((s) => {
      const exps = s.experiments.some((e) => e.id === exp.id)
        ? s.experiments.map((e) => (e.id === exp.id ? exp : e))
        : [...s.experiments, exp];
      const keptExps = exps.filter((e) => e.status === 'keep');
      const best = keptExps.length > 0 ? keptExps[keptExps.length - 1] : null;
      return {
        experiments: exps,
        bestMetricValue: best ? (Object.values(best.metrics)[0] as number) : s.bestMetricValue,
      };
    }),

  upsertExperiment: (exp: Experiment) =>
    set((s) => {
      const exists = s.experiments.some((e) => e.id === exp.id);
      return {
        experiments: exists
          ? s.experiments.map((e) => (e.id === exp.id ? exp : e))
          : [...s.experiments, exp],
      };
    }),

  updateExperiment: (id: string, patch: Partial<Experiment>) =>
    set((s) => ({
      experiments: s.experiments.map((e) =>
        e.id === id ? { ...e, ...patch } : e,
      ),
    })),

  addActivity: (act: Activity) =>
    set((s) => {
      const newActivities = [...s.activities, act];
      const { currentPhase, completedPhases } = derivePhases(newActivities, act);
      return { activities: newActivities, currentActivity: act, currentPhase, completedPhases };
    }),

  setCurrentActivity: (act: Activity | null) =>
    set({ currentActivity: act }),

  setCompletedFromContract: (phases: Record<string, { status: string }>) =>
    set(() => {
      const completed = PHASE_ORDER.filter((p) => phases[p]?.status === 'completed');
      return { completedPhases: completed, currentPhase: null };
    }),

  appendTrainingLine: (line: string) =>
    set((s) => ({ trainingOutput: [...s.trainingOutput.slice(-500), line] })),

  clearTrainingOutput: () => set({ trainingOutput: [] }),

  clearAll: () => set({
    experiments: [],
    activities: [],
    currentActivity: null,
    trainingOutput: [],
    contractId: null,
    bestMetricValue: null,
    currentPhase: null,
    completedPhases: [],
  }),
}));
