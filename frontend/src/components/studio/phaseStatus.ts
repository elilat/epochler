export const PHASE_ORDER = [
  'discovery',
  'preprocessing',
  'featurization_or_materialization',
  'training',
  'evaluation',
  'analysis',
] as const;

export const PHASE_LABELS: Record<(typeof PHASE_ORDER)[number], string> = {
  discovery: 'Discovery',
  preprocessing: 'Preprocessing',
  featurization_or_materialization: 'Features',
  training: 'Training',
  evaluation: 'Evaluation',
  analysis: 'Analysis',
};

export type PhaseUiStatus =
  | 'pending'
  | 'ready'
  | 'running'
  | 'paused'
  | 'completed'
  | 'failed'
  | 'stopped'
  | 'invalidated'
  | 'skipped';

function getContractPhases(contract: Record<string, unknown> | null): Record<string, { status?: string }> {
  if (!contract || typeof contract !== 'object') return {};
  const phases = (contract as { phases?: unknown }).phases;
  if (!phases || typeof phases !== 'object') return {};
  return phases as Record<string, { status?: string }>;
}

export function getPhaseStateSummary(
  contract: Record<string, unknown> | null,
  conversationState: string,
  fallbackPhase: string | null,
) {
  type PhaseName = (typeof PHASE_ORDER)[number];
  const contractPhases = getContractPhases(contract);
  const rawStatuses = Object.fromEntries(
    PHASE_ORDER.map((phase) => [phase, contractPhases[phase]?.status ?? 'pending']),
  ) as Record<string, string>;

  let currentPhase: PhaseName | null =
    PHASE_ORDER.find((phase) => rawStatuses[phase] === 'running')
    ?? null;

  if (!currentPhase && fallbackPhase && rawStatuses[fallbackPhase] !== 'completed') {
    currentPhase = fallbackPhase as PhaseName;
  }

  if (!currentPhase && (conversationState === 'failed' || conversationState === 'stopped')) {
    currentPhase = PHASE_ORDER.find((phase) => rawStatuses[phase] === 'failed') ?? (fallbackPhase as PhaseName | null) ?? null;
  }

  const phaseStatuses = Object.fromEntries(
    PHASE_ORDER.map((phase) => {
      let status = rawStatuses[phase] as PhaseUiStatus;

      if (phase === currentPhase) {
        if (conversationState === 'running' && status !== 'completed') status = 'running';
        else if (conversationState === 'paused') status = 'paused';
        else if (conversationState === 'stopped') status = 'stopped';
        else if (conversationState === 'failed') status = 'failed';
      }

      return [phase, status];
    }),
  ) as Record<string, PhaseUiStatus>;

  const completedPhases = PHASE_ORDER.filter((phase) => phaseStatuses[phase] === 'completed');

  return {
    currentPhase,
    completedPhases,
    phaseStatuses,
  };
}
