import { motion } from 'framer-motion';
import { Loader2, Pause, Play, Square, CheckCircle2, AlertCircle, Clock, MessageSquare, Eye, RotateCcw } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { useChat } from '@/stores/chat';
import { useExperiments } from '@/stores/experiments';
import { useWsSend } from '@/hooks/useWsSend';
import { PHASE_LABELS, PHASE_ORDER, getPhaseStateSummary, type PhaseUiStatus } from './phaseStatus';

const STATUS_CONFIG: Record<string, { label: string; color: string; containerBorder: string; dotColor: string; icon?: React.ElementType; spinner?: boolean }> = {
  idle:              { label: 'Idle',           color: 'border-border/70 bg-muted/80 text-muted-foreground', containerBorder: 'border-black/15 dark:border-white/15', dotColor: 'bg-muted-foreground/45' },
  thinking:          { label: 'Thinking',       color: 'border-blue-500/15 bg-blue-500/10 text-blue-700 dark:text-blue-300', containerBorder: 'border-blue-500/18 dark:border-blue-400/20', dotColor: 'bg-blue-500', icon: Loader2, spinner: true },
  awaiting_approval: { label: 'Your Review',    color: 'border-amber-500/15 bg-amber-500/10 text-amber-700 dark:text-amber-300', containerBorder: 'border-amber-500/20 dark:border-amber-400/22', dotColor: 'bg-amber-500', icon: Clock },
  awaiting_input:    { label: 'Your Input',     color: 'border-amber-500/15 bg-amber-500/10 text-amber-700 dark:text-amber-300', containerBorder: 'border-amber-500/20 dark:border-amber-400/22', dotColor: 'bg-amber-500', icon: MessageSquare },
  ready_to_run:      { label: 'Ready',          color: 'border-emerald-500/15 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300', containerBorder: 'border-emerald-500/18 dark:border-emerald-400/20', dotColor: 'bg-emerald-500', icon: Play },
  running:           { label: 'Running',        color: 'border-blue-500/15 bg-blue-500/10 text-blue-700 dark:text-blue-300', containerBorder: 'border-blue-500/18 dark:border-blue-400/20', dotColor: 'bg-blue-500', icon: Loader2, spinner: true },
  paused:            { label: 'Paused',         color: 'border-yellow-500/15 bg-yellow-500/10 text-yellow-700 dark:text-yellow-300', containerBorder: 'border-yellow-500/18 dark:border-yellow-400/20', dotColor: 'bg-yellow-500', icon: Pause },
  reviewing:         { label: 'Review Results', color: 'border-violet-500/15 bg-violet-500/10 text-violet-700 dark:text-violet-300', containerBorder: 'border-violet-500/18 dark:border-violet-400/20', dotColor: 'bg-violet-500', icon: Eye },
  completed:         { label: 'Complete',       color: 'border-emerald-500/15 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300', containerBorder: 'border-emerald-500/18 dark:border-emerald-400/20', dotColor: 'bg-emerald-500', icon: CheckCircle2 },
  error:             { label: 'Error',          color: 'border-destructive/20 bg-destructive/10 text-destructive', containerBorder: 'border-destructive/22 dark:border-destructive/28', dotColor: 'bg-destructive', icon: AlertCircle },
};

export function MissionControl() {
  const send = useWsSend();
  const activeId = useChat((s) => s.activeConversationId);
  const contract = useChat((s) => s.contract);
  const agentStatus = useChat((s) => s.agentStatus);
  const agentStatusDetail = useChat((s) => s.agentStatusDetail);
  const readiness = useChat((s) => s.readiness);
  const conversationState = useChat((s) => s.conversationState);
  const isStreaming = useChat((s) => s.isStreaming);
  const streamingContent = useChat((s) => s.streamingContent);
  const currentActivity = useExperiments((s) => s.currentActivity);
  const bestMetricValue = useExperiments((s) => s.bestMetricValue);

  const emit = (action: string) => {
    if (!activeId) return;
    send({ type: 'run_control', conversation_id: activeId, action });
  };

  if (!activeId) return null;

  const cfg = STATUS_CONFIG[agentStatus] ?? STATUS_CONFIG.idle;
  const IconComp = cfg.icon;

  const rawStatus = isStreaming
    ? streamingContent.trim().split('\n').filter((l) => l && !l.startsWith('\x02')).pop() || null
    : null;
  const liveDetail = rawStatus?.replace(/^\[\w+\]\s*/, '') ?? null;

  const detail = agentStatus === 'thinking' && liveDetail
    ? liveDetail
    : agentStatus === 'running' && currentActivity?.summary
      ? currentActivity.summary
      : agentStatusDetail;

  const canStart = agentStatus === 'ready_to_run';
  const { phaseStatuses } = getPhaseStateSummary(
    contract,
    conversationState,
    currentActivity?.phase_name ?? null,
  );

  const getPhaseColor = (status: PhaseUiStatus) => {
    if (status === 'completed') return '#10b981';
    if (status === 'running') return '#3b82f6';
    if (status === 'paused') return '#eab308';
    if (status === 'failed' || status === 'stopped') return 'var(--destructive)';
    if (status === 'ready') return 'color-mix(in oklab, var(--foreground) 45%, transparent)';
    return 'var(--border)';
  };

  return (
    <div className={`flex flex-wrap items-center justify-between gap-2 rounded-[24px] border bg-background/80 px-3 py-2.5 shadow-[0_8px_24px_-24px_rgba(0,0,0,0.35)] backdrop-blur-sm ${cfg.containerBorder}`}>
      <div className="flex min-w-0 flex-1 flex-wrap items-center gap-1.5">
        <Badge className={`h-6 shrink-0 rounded-full border px-2.5 text-[11px] font-medium ${cfg.color}`}>
          {IconComp && <IconComp className={`mr-1 h-3.5 w-3.5 ${cfg.spinner ? 'animate-spin' : ''}`} />}
          {cfg.label}
        </Badge>

        <div className="flex shrink-0 items-center gap-0 rounded-full bg-muted/55 px-[9px] py-1">
          {PHASE_ORDER.map((phase, i) => {
            const status = phaseStatuses[phase];
            const isCurrent = status === 'running';
            const tone = getPhaseColor(status);
            const nextTone = i < PHASE_ORDER.length - 1
              ? getPhaseColor(phaseStatuses[PHASE_ORDER[i + 1]])
              : tone;

            return (
              <div key={phase} className="flex items-center" title={PHASE_LABELS[phase]}>
                <div className="relative flex h-3 w-2 items-center justify-center">
                  {isCurrent && (
                    <motion.span
                      className="absolute h-4.5 w-4.5 rounded-full bg-blue-500/18"
                      animate={{ scale: [1, 1.7, 1], opacity: [0.55, 0.12, 0.55] }}
                      transition={{ duration: 2, repeat: Infinity, ease: 'easeInOut' }}
                    />
                  )}
                  <div className="relative z-10 h-[7px] w-[7px] rounded-full" style={{ backgroundColor: tone }} />
                </div>
                {i < PHASE_ORDER.length - 1 && (
                  <div
                    className="-mx-px h-0.5 w-3.5 rounded-full"
                    style={{ background: `linear-gradient(to right, ${tone}, ${nextTone})` }}
                  />
                )}
              </div>
            );
          })}
        </div>

        {bestMetricValue != null && (conversationState === 'running' || conversationState === 'paused' || conversationState === 'reviewing_results' || conversationState === 'completed') && (
          <Badge variant="outline" className="h-6 shrink-0 rounded-full border-emerald-500/20 bg-emerald-500/5 px-2 text-[10px] font-medium text-emerald-700 dark:text-emerald-300">
            Best: {typeof bestMetricValue === 'number' ? bestMetricValue.toFixed(4) : bestMetricValue}
          </Badge>
        )}

        {detail && (
          <Tooltip>
            <TooltipTrigger className="min-w-0 max-w-full rounded-full bg-muted/55 px-2.5 py-1 text-left transition-colors hover:bg-muted/80">
              <span className="block max-w-[min(46vw,22rem)] truncate text-[11px] text-muted-foreground">
                {detail}
              </span>
            </TooltipTrigger>
            <TooltipContent className="max-w-md whitespace-pre-wrap break-words">
              {detail}
            </TooltipContent>
          </Tooltip>
        )}
      </div>

      <div className="flex shrink-0 flex-wrap items-center gap-[5px]">
        {canStart && (
          <Button size="xs" className="rounded-full px-2.5" onClick={() => emit('start')}>
            <Play className="h-3 w-3" />
            {readiness?.can_run_preprocessing && !readiness?.can_run_training ? 'Preprocess' : 'Start'}
          </Button>
        )}
        {(conversationState === 'failed' || conversationState === 'stopped') && (
          <>
            <Button size="xs" className="rounded-full px-2.5" onClick={() => emit('start')}>
              <Play className="h-3 w-3" /> Resume
            </Button>
            <Button size="xs" variant="outline" className="rounded-full px-2.5" onClick={() => emit('restart')}>
              <RotateCcw className="h-3 w-3" /> Restart
            </Button>
          </>
        )}
        {conversationState === 'running' && (
          <>
            <Button size="xs" variant="outline" className="rounded-full px-2.5" onClick={() => emit('pause')}>
              <Pause className="h-3 w-3" /> Pause
            </Button>
            <Button size="xs" variant="destructive" className="rounded-full px-2.5" onClick={() => emit('stop')}>
              <Square className="h-3 w-3" /> Stop
            </Button>
          </>
        )}
        {conversationState === 'paused' && (
          <>
            <Button size="xs" className="rounded-full px-2.5" onClick={() => emit('resume')}>
              <Play className="h-3 w-3" /> Resume
            </Button>
            <Button size="xs" variant="destructive" className="rounded-full px-2.5" onClick={() => emit('stop')}>
              <Square className="h-3 w-3" /> Stop
            </Button>
          </>
        )}
        {conversationState !== 'running' && conversationState !== 'paused' && conversationState !== 'completed' && readiness?.can_finalize && (
          <Button size="xs" variant="outline" className="rounded-full px-2.5" onClick={() => emit('finalize')}>
            Finalize
          </Button>
        )}
      </div>
    </div>
  );
}
