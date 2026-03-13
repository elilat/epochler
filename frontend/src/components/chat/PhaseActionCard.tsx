import { useState } from 'react';
import { Play, CheckCircle2, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useChat } from '@/stores/chat';
import { useWsSend } from '@/hooks/useWsSend';

const LABELS: Record<string, { title: string; verb: string }> = {
  start_preprocessing: { title: 'Ready to Preprocess', verb: 'Start Preprocessing' },
  start_training: { title: 'Ready to Train', verb: 'Start Training' },
};

const DONE_STATES = new Set(['running', 'paused', 'reviewing_results', 'completed', 'failed', 'stopped']);

interface PhaseActionCardProps {
  action: string;
  summary: string;
}

export function PhaseActionCard({ action, summary }: PhaseActionCardProps) {
  const send = useWsSend();
  const activeId = useChat((s) => s.activeConversationId);
  const conversationState = useChat((s) => s.conversationState);
  const readiness = useChat((s) => s.readiness);
  const [fired, setFired] = useState(false);

  // Phase is still actionable only if readiness says so and we haven't moved past it
  const phaseStillRelevant =
    action === 'start_preprocessing'
      ? readiness?.can_run_preprocessing === true
      : action === 'start_training'
        ? readiness?.can_run_training === true
        : true;

  const pipelineMoved = DONE_STATES.has(conversationState);
  const resolved = !phaseStillRelevant || pipelineMoved || fired;
  const isLaunching = fired && !DONE_STATES.has(conversationState);
  const label = LABELS[action] ?? { title: 'Ready', verb: 'Start' };

  const handleStart = () => {
    if (!activeId) return;
    setFired(true);
    send({ type: 'run_control', conversation_id: activeId, action: 'start' });
  };

  return (
    <div className={`rounded-[7px] border bg-card p-3 shadow-sm transition-colors duration-200 ${
      resolved ? 'border-border/60 opacity-60' : 'border-emerald-500/30 bg-emerald-500/5'
    }`}>
      <div className="flex items-center justify-between gap-2">
        <p className={`text-[13px] font-medium ${resolved ? 'text-muted-foreground' : 'text-foreground'}`}>
          {label.title}
        </p>
        {resolved && (
          <CheckCircle2 className="h-3.5 w-3.5 text-green-500 shrink-0" />
        )}
      </div>
      <p className="mt-1 text-[12px] text-muted-foreground">{summary}</p>

      {!resolved ? (
        <div className="mt-3">
          <Button size="sm" className="h-7 gap-1 text-[11px]" onClick={handleStart}>
            <Play className="h-3 w-3" />
            {label.verb}
          </Button>
        </div>
      ) : null}

      {isLaunching ? (
        <div className="mt-3 flex items-center gap-2 text-[11px] text-muted-foreground">
          <Loader2 className="h-3 w-3 animate-spin" />
          Starting...
        </div>
      ) : null}
    </div>
  );
}
