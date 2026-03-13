import { motion } from 'framer-motion';

const PHASES = [
  { key: 'discovery', label: 'Discovery' },
  { key: 'preprocessing', label: 'Preprocess' },
  { key: 'featurization_or_materialization', label: 'Features' },
  { key: 'training', label: 'Training' },
  { key: 'evaluation', label: 'Evaluation' },
  { key: 'analysis', label: 'Analysis' },
];

interface PhaseStepperProps {
  currentPhase: string | null;
  completedPhases: string[];
}

export function PhaseStepper({ currentPhase, completedPhases }: PhaseStepperProps) {
  const completedSet = new Set(completedPhases);

  return (
    <div className="rounded-xl border border-border bg-card px-4 py-3">
      <div className="flex items-center justify-between">
        {PHASES.map((phase, i) => {
          const isCompleted = completedSet.has(phase.key);
          const isCurrent = phase.key === currentPhase;
          const isPending = !isCompleted && !isCurrent;

          return (
            <div key={phase.key} className="flex items-center flex-1 last:flex-none">
              {/* Dot + label */}
              <div className="flex flex-col items-center gap-1.5 min-w-0">
                <div className="relative flex items-center justify-center">
                  {isCurrent && (
                    <motion.span
                      className="absolute h-5 w-5 rounded-full bg-primary/20"
                      animate={{ scale: [1, 1.5, 1], opacity: [0.5, 0.2, 0.5] }}
                      transition={{ duration: 2, repeat: Infinity, ease: 'easeInOut' }}
                    />
                  )}
                  <span
                    className={`relative z-10 h-2.5 w-2.5 rounded-full transition-colors duration-300 ${
                      isCompleted
                        ? 'bg-emerald-500'
                        : isCurrent
                          ? 'bg-primary'
                          : 'bg-muted-foreground/20'
                    }`}
                  />
                </div>
                <span
                  className={`text-[10px] leading-none font-medium whitespace-nowrap transition-colors duration-300 ${
                    isCompleted
                      ? 'text-emerald-600 dark:text-emerald-400'
                      : isCurrent
                        ? 'text-primary'
                        : isPending
                          ? 'text-muted-foreground/40'
                          : 'text-muted-foreground'
                  }`}
                >
                  {phase.label}
                </span>
              </div>

              {/* Connecting line */}
              {i < PHASES.length - 1 && (
                <div className="flex-1 mx-1.5 mt-[-14px]">
                  <div
                    className={`h-[1.5px] w-full transition-colors duration-300 ${
                      isCompleted ? 'bg-emerald-500/50' : 'bg-border/60'
                    }`}
                    style={isPending && !isCompleted ? { backgroundImage: 'repeating-linear-gradient(90deg, transparent, transparent 3px, currentColor 3px, currentColor 6px)', backgroundSize: '6px 1.5px', backgroundColor: 'transparent', color: 'var(--border)' } : undefined}
                  />
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
