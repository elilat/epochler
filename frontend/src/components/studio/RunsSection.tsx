import { useState } from 'react';
import { Loader2, ChevronDown } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { Badge } from '@/components/ui/badge';
import { Tooltip, TooltipTrigger, TooltipContent } from '@/components/ui/tooltip';
import { useExperiments, type Experiment } from '@/stores/experiments';
import { useChat } from '@/stores/chat';
import { PHASE_LABELS, PHASE_ORDER, getPhaseStateSummary, type PhaseUiStatus } from './phaseStatus';

function fmtMetric(v: unknown): string {
  if (typeof v === 'number') return Number.isInteger(v) ? String(v) : v.toFixed(4);
  return String(v);
}

function PhaseDot({ status }: { status: PhaseUiStatus }) {
  const tone = status === 'completed'
    ? 'bg-emerald-500'
    : status === 'running'
      ? 'bg-blue-500'
      : status === 'paused'
        ? 'bg-yellow-500'
        : status === 'failed' || status === 'stopped'
          ? 'bg-destructive'
          : status === 'ready'
            ? 'bg-foreground/45'
            : status === 'invalidated'
              ? 'bg-violet-500'
              : 'bg-muted-foreground/25';

  return (
    <div className="relative flex h-4 w-4 items-center justify-center">
      {status === 'running' && (
        <motion.span
          className="absolute h-5.5 w-5.5 rounded-full bg-blue-500/18"
          animate={{ scale: [1, 1.7, 1], opacity: [0.55, 0.12, 0.55] }}
          transition={{ duration: 2, repeat: Infinity, ease: 'easeInOut' }}
        />
      )}
      <span className={`relative z-10 h-2.5 w-2.5 rounded-full ${tone}`} />
    </div>
  );
}

function getPhaseStatusLabel(status: PhaseUiStatus, experimentCount: number) {
  if (status === 'running') return experimentCount > 0 ? `${experimentCount} experiment(s)` : 'running';
  if (status === 'paused') return 'paused';
  if (status === 'failed') return 'error';
  if (status === 'stopped') return 'stopped';
  if (status === 'completed') return 'completed';
  if (status === 'ready') return 'ready';
  if (status === 'invalidated') return 'invalidated';
  if (status === 'skipped') return 'skipped';
  return 'pending';
}

function ExperimentCard({ exp }: { exp: Experiment }) {
  const [expanded, setExpanded] = useState(false);
  const isRunning = exp.status === 'running';
  const statusClass = isRunning
    ? 'bg-blue-500/10 text-blue-700 dark:text-blue-400 border-blue-500/20'
    : exp.status === 'keep'
      ? 'bg-green-500/10 text-green-700 dark:text-green-400 border-green-500/20'
      : exp.status === 'crash'
        ? 'bg-red-500/10 text-red-700 dark:text-red-400 border-red-500/20'
        : 'bg-zinc-500/10 text-zinc-600 dark:text-zinc-400 border-zinc-500/20';

  const primaryMetric = Object.entries(exp.metrics || {}).find(([k]) => !k.startsWith('_'));

  const fullSummary = [
    primaryMetric ? `${primaryMetric[0]}: ${String(primaryMetric[1])}` : '',
    exp.hypothesis || '',
  ].filter(Boolean).join('\n');

  return (
    <div className="overflow-hidden rounded-md border border-border/60">
      <Tooltip>
        <TooltipTrigger
            onClick={() => setExpanded(!expanded)}
            className="grid w-full grid-cols-[auto_auto_auto_minmax(0,1fr)_auto] items-center gap-2 px-2.5 py-1.5 text-left hover:bg-muted/30 transition-colors duration-150"
          >
            <span className="text-[11px] text-muted-foreground font-mono">#{exp.run_number}</span>
            <Badge className={`text-[10px] border ${statusClass}`}>
              {isRunning && <Loader2 className="mr-0.5 h-2.5 w-2.5 animate-spin inline" />}
              {exp.status}
            </Badge>
            {primaryMetric ? (
              <span className="text-[11px] font-mono">{primaryMetric[0]}: {fmtMetric(primaryMetric[1])}</span>
            ) : <span />}
            <span className="overflow-hidden text-ellipsis whitespace-nowrap text-[11px] text-muted-foreground">
              {isRunning && !exp.hypothesis ? 'Generating code...' : exp.hypothesis}
            </span>
            <motion.div
              animate={{ rotate: expanded ? 180 : 0 }}
              transition={{ duration: 0.2 }}
            >
              <ChevronDown className="h-3 w-3" />
            </motion.div>
        </TooltipTrigger>
        {fullSummary && !expanded && (
          <TooltipContent side="left" className="max-w-72 whitespace-pre-wrap border border-border/60 bg-zinc-100 text-[11px] text-zinc-800 **:bg-zinc-100 **:fill-zinc-100 dark:bg-zinc-800 dark:text-zinc-200 dark:**:bg-zinc-800 dark:**:fill-zinc-800">
            {fullSummary}
          </TooltipContent>
        )}
      </Tooltip>
      <AnimatePresence initial={false}>
        {expanded && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.2, ease: [0.4, 0, 0.2, 1] }}
            className="overflow-hidden"
          >
            <div className="border-t border-border/60 px-2.5 py-2 space-y-2 text-[11px]">
              {exp.hypothesis && (
                <div>
                  <span className="font-medium text-muted-foreground">Hypothesis</span>
                  <p className="mt-0.5">{exp.hypothesis}</p>
                </div>
              )}
              {isRunning ? (
                <div className="flex items-center gap-1.5 text-blue-500">
                  <Loader2 className="h-3 w-3 animate-spin" />
                  <span>Training in progress...</span>
                </div>
              ) : (
                <div>
                  <span className="font-medium text-muted-foreground">Result</span>
                  <div className="mt-0.5 font-mono text-[10px]">
                    {Object.entries(exp.metrics || {})
                      .filter(([k]) => !k.startsWith('_'))
                      .map(([k, v]) => (
                        <Tooltip key={k}>
                          <TooltipTrigger className="mr-3 cursor-default">
                            {k}: {fmtMetric(v)}
                          </TooltipTrigger>
                          <TooltipContent side="top" className="text-[11px] font-mono">
                            {k}: {String(v)}
                          </TooltipContent>
                        </Tooltip>
                      ))}
                  </div>
                  {exp.verdict_reason && (
                    <p className="mt-1 text-muted-foreground">{exp.verdict_reason}</p>
                  )}
                </div>
              )}
              {exp.timing_seconds != null && (
                <p className="text-muted-foreground">Time: {exp.timing_seconds.toFixed(1)}s</p>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export function RunsSection() {
  const experiments = useExperiments((s) => s.experiments);
  const currentActivity = useExperiments((s) => s.currentActivity);
  const conversationState = useChat((s) => s.conversationState);
  const contract = useChat((s) => s.contract);
  const { phaseStatuses } = getPhaseStateSummary(
    contract,
    conversationState,
    currentActivity?.phase_name ?? null,
  );

  const hasAnyActivity = PHASE_ORDER.some((phase) => phaseStatuses[phase] !== 'pending');

  if (!hasAnyActivity) {
    return (
      <div className="rounded-[10px] border border-border/60 bg-white p-3 dark:bg-black">
        <p className="py-8 text-center text-[12px] text-muted-foreground/60">
          The pipeline hasn't started yet.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-1.5 rounded-[10px] border border-border/60 bg-white p-3 dark:bg-black">
      {PHASE_ORDER.map((phase, idx) => {
        const status = phaseStatuses[phase];
        const phaseExperiments = phase === 'training' ? experiments : [];
        const statusLabel = getPhaseStatusLabel(status, phaseExperiments.length);
        const statusTone = status === 'completed'
          ? 'text-emerald-600 dark:text-emerald-400'
          : status === 'running'
            ? 'text-blue-600 dark:text-blue-400'
            : status === 'paused'
              ? 'text-yellow-600 dark:text-yellow-400'
              : status === 'failed' || status === 'stopped'
                ? 'text-destructive'
                : status === 'ready'
                  ? 'text-foreground/70'
                  : status === 'invalidated'
                    ? 'text-violet-600 dark:text-violet-400'
                    : 'text-muted-foreground/45';

        return (
          <motion.div
            key={phase}
            initial={{ opacity: 0, y: 4 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: idx * 0.05, duration: 0.2 }}
          >
            <div className="flex items-center gap-2 py-1">
              <PhaseDot status={status} />
              <span className="text-[12px] font-medium">{PHASE_LABELS[phase]}</span>
              <span className={`text-[10px] font-medium ${statusTone}`}>{statusLabel}</span>
            </div>
            {phase === 'training' && phaseExperiments.length > 0 && (
              <div className="ml-5 space-y-1 mb-1">
                {phaseExperiments.map((exp) => (
                  <ExperimentCard key={exp.id} exp={exp} />
                ))}
              </div>
            )}
          </motion.div>
        );
      })}
    </div>
  );
}
