import { CheckCircle2, Circle, Loader2, Activity } from 'lucide-react';
import { motion } from 'framer-motion';
import { useChat } from '@/stores/chat';
import { useExperiments } from '@/stores/experiments';

const PHASE_ORDER = ['discovery', 'preprocessing', 'featurization_or_materialization', 'training', 'evaluation', 'analysis'];
const PHASE_LABELS: Record<string, string> = {
  discovery: 'Discovery',
  preprocessing: 'Preprocessing',
  featurization_or_materialization: 'Features',
  training: 'Training',
  evaluation: 'Evaluation',
  analysis: 'Analysis',
};

export function RunTrackerCard() {
  const conversationState = useChat((s) => s.conversationState);
  const currentPhase = useExperiments((s) => s.currentPhase);
  const completedPhases = useExperiments((s) => s.completedPhases);
  const experiments = useExperiments((s) => s.experiments);
  const bestMetricValue = useExperiments((s) => s.bestMetricValue);
  const currentActivity = useExperiments((s) => s.currentActivity);

  const isRunning = conversationState === 'running';
  const isPaused = conversationState === 'paused';
  const isComplete = conversationState === 'completed' || conversationState === 'reviewing_results';
  const isFailed = conversationState === 'failed' || conversationState === 'stopped';

  if (!isRunning && !isPaused && !isComplete && !isFailed) return null;

  const completedSet = new Set(completedPhases);

  const borderColor = isComplete
    ? 'border-green-500/40'
    : isFailed
      ? 'border-red-500/40'
      : isPaused
        ? 'border-yellow-500/40'
        : 'border-blue-500/40';

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.2 }}
      className={`mx-4 my-2 rounded-lg border ${borderColor} bg-card p-3 space-y-2`}
    >
      <div className="flex items-center gap-2">
        {isRunning ? (
          <Loader2 className="h-3.5 w-3.5 text-blue-500 animate-spin" />
        ) : isComplete ? (
          <CheckCircle2 className="h-3.5 w-3.5 text-green-500" />
        ) : (
          <Activity className="h-3.5 w-3.5 text-muted-foreground" />
        )}
        <span className="text-[12px] font-medium">
          {isRunning ? 'Pipeline Running' : isPaused ? 'Pipeline Paused' : isComplete ? 'Pipeline Complete' : 'Pipeline Stopped'}
        </span>
      </div>

      {/* Phase dots */}
      <div className="flex items-center gap-1.5">
        {PHASE_ORDER.map((phase) => {
          const isDone = completedSet.has(phase);
          const isCurrent = phase === currentPhase;
          return (
            <div key={phase} className="flex items-center gap-1" title={PHASE_LABELS[phase]}>
              {isDone ? (
                <CheckCircle2 className="h-3 w-3 text-green-500" />
              ) : isCurrent ? (
                <Loader2 className="h-3 w-3 text-blue-500 animate-spin" />
              ) : (
                <Circle className="h-3 w-3 text-muted-foreground/30" />
              )}
              <span className={`text-[10px] ${isDone ? 'text-green-600 dark:text-green-400' : isCurrent ? 'text-blue-600 dark:text-blue-400' : 'text-muted-foreground/40'}`}>
                {PHASE_LABELS[phase]}
              </span>
            </div>
          );
        })}
      </div>

      {/* Stats */}
      <div className="flex items-center gap-3 text-[11px] text-muted-foreground">
        {experiments.length > 0 && (
          <span>{experiments.length} experiment(s)</span>
        )}
        {bestMetricValue != null && (
          <span className="text-green-600 dark:text-green-400">
            Best: {typeof bestMetricValue === 'number' ? bestMetricValue.toFixed(4) : bestMetricValue}
          </span>
        )}
      </div>

      {/* Latest activity */}
      {currentActivity?.summary && isRunning && (
        <p className="text-[11px] text-muted-foreground truncate">
          {currentActivity.summary}
        </p>
      )}
    </motion.div>
  );
}
