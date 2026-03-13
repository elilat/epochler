import { useState } from 'react';
import { Check, CircleDot, X, Loader2 } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { useChat, type Decision } from '@/stores/chat';
import { useWsSend } from '@/hooks/useWsSend';

const statusTone: Record<string, string> = {
  approved: 'bg-green-500/10 text-green-700 dark:text-green-300',
  proposed: 'bg-blue-500/10 text-blue-700 dark:text-blue-300',
  needs_input: 'bg-amber-500/10 text-amber-700 dark:text-amber-300',
  rejected: 'bg-destructive/10 text-destructive',
  completed: 'bg-green-500/10 text-green-700 dark:text-green-300',
  superseded: 'bg-muted text-muted-foreground',
  blocked: 'bg-amber-500/10 text-amber-700 dark:text-amber-300',
};

const statusSurfaceTone: Record<string, string> = {
  approved: 'border-green-500/35 bg-green-500/[0.07] dark:bg-green-500/[0.09]',
  proposed: 'border-blue-500/35 bg-blue-500/[0.07] dark:bg-blue-500/[0.09]',
  needs_input: 'border-amber-500/38 bg-amber-500/[0.08] dark:bg-amber-500/[0.1]',
  rejected: 'border-destructive/35 bg-destructive/[0.07] dark:bg-destructive/[0.1]',
  completed: 'border-emerald-500/35 bg-emerald-500/[0.07] dark:bg-emerald-500/[0.09]',
  superseded: 'border-border/70 bg-muted/45 dark:bg-muted/30',
  blocked: 'border-orange-500/35 bg-orange-500/[0.07] dark:bg-orange-500/[0.1]',
};

interface InlineDecisionCardProps {
  decision: Decision;
}

export function InlineDecisionCard({ decision }: InlineDecisionCardProps) {
  const send = useWsSend();
  const activeId = useChat((s) => s.activeConversationId);
  const isStreaming = useChat((s) => s.isStreaming);
  const [pending, setPending] = useState(false);

  const needsInput = decision.status === 'needs_input';
  const isProposed = decision.status === 'proposed';
  const isApproved = decision.status === 'approved';
  const isResolved = !['proposed', 'needs_input'].includes(decision.status);
  const showPending = pending && !isResolved && !isStreaming;
  const surfaceTone = statusSurfaceTone[decision.status] ?? 'border-border/60 bg-background/82';

  const act = (action: 'approve' | 'request_changes' | 'reject' | 'revoke') => {
    if (!activeId) return;
    setPending(true);
    send({
      type: 'decision_action',
      conversation_id: activeId,
      decision_id: decision.id,
      action,
    });
  };

  return (
    <div className={`rounded-[10px] border p-3.5 shadow-sm backdrop-blur-[2px] transition-colors duration-200 ${
      surfaceTone
    } ${
      isResolved ? 'opacity-85' : 'opacity-100'
    }`}>
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="text-[13px] font-medium leading-5 text-foreground">{decision.title || decision.type}</p>
          <p className="mt-0.5 text-[10px] uppercase tracking-[0.16em] text-muted-foreground">{decision.type.replaceAll('_', ' ')}</p>
        </div>
        <Badge variant="secondary" className={`rounded-full border-0 px-2 text-[10px] font-medium ${statusTone[decision.status] ?? 'bg-muted text-muted-foreground'}`}>
          {decision.status.replaceAll('_', ' ')}
        </Badge>
      </div>

      <p className="mt-2.5 text-[12px] font-medium leading-5 text-foreground">{decision.summary}</p>
      {decision.rationale ? (
        <p className="mt-1.5 text-[12px] leading-5 text-muted-foreground">{decision.rationale}</p>
      ) : null}

      {decision.downstream_impact.length ? (
        <p className="mt-2 text-[11px] text-muted-foreground">
          Impact: {decision.downstream_impact.slice(0, 2).join(' · ')}
        </p>
      ) : null}

      {needsInput && decision.required_user_input.length > 0 && (
        <div className="mt-3">
          <div className="rounded-2xl border border-amber-500/20 bg-amber-500/6 p-3">
            {decision.required_user_input.map((item) => (
              <p key={item} className="text-[12px] leading-5 text-foreground">{item}</p>
            ))}
          </div>
        </div>
      )}

      {(isProposed || (needsInput && decision.required_user_input.length === 0)) && !showPending ? (
        <div className="mt-3 flex flex-wrap gap-1.5">
          <Button size="xs" className="rounded-full px-2.5" onClick={() => act('approve')}>
            <Check className="h-3 w-3" />
            Approve
          </Button>
          <Button size="xs" variant="outline" className="rounded-full px-2.5" onClick={() => act('request_changes')}>
            <CircleDot className="h-3 w-3" />
            Revise
          </Button>
          <Button size="xs" variant="ghost" className="rounded-full px-2.5" onClick={() => act('reject')}>
            <X className="h-3 w-3" />
            Reject
          </Button>
        </div>
      ) : null}

      {isApproved && !showPending ? (
        <div className="mt-3">
          <Button size="xs" variant="ghost" className="rounded-full px-2.5 text-muted-foreground hover:text-destructive" onClick={() => act('revoke')}>
            <X className="h-3 w-3" />
            Revoke Approval
          </Button>
        </div>
      ) : null}

      {showPending ? (
        <div className="mt-3 flex items-center gap-2 text-[11px] text-muted-foreground">
          <Loader2 className="h-3 w-3 animate-spin" />
          Processing...
        </div>
      ) : null}
    </div>
  );
}
