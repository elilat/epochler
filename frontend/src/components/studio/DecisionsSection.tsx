import { motion } from 'framer-motion';
import {
  CheckCircle2,
  XCircle,
  MessageSquare,
  Clock,
  Lightbulb,
} from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { useChat } from '@/stores/chat';

function formatTime(value: string) {
  try {
    return new Date(value).toLocaleString(undefined, {
      month: 'numeric',
      day: 'numeric',
      hour: 'numeric',
      minute: '2-digit',
      hour12: true,
    });
  } catch {
    return value;
  }
}

const STATUS_STYLES: Record<string, { bg: string; icon: React.ElementType }> = {
  approved:    { bg: 'bg-green-500/10 text-green-700 dark:text-green-300 border-green-500/20', icon: CheckCircle2 },
  rejected:    { bg: 'bg-red-500/10 text-red-700 dark:text-red-300 border-red-500/20', icon: XCircle },
  proposed:    { bg: 'bg-blue-500/10 text-blue-700 dark:text-blue-300 border-blue-500/20', icon: Lightbulb },
  superseded:  { bg: 'bg-zinc-500/10 text-zinc-500 dark:text-zinc-400 border-zinc-500/20', icon: Clock },
  needs_input: { bg: 'bg-amber-500/10 text-amber-700 dark:text-amber-300 border-amber-500/20', icon: MessageSquare },
};

export function DecisionsSection() {
  const decisions = useChat((s) => s.decisions);
  const sorted = [...decisions].sort((a, b) => a.created_at.localeCompare(b.created_at));

  if (sorted.length === 0) {
    return (
      <div className="rounded-[10px] border border-border/60 bg-white p-3 dark:bg-black">
        <p className="py-8 text-center text-[12px] text-muted-foreground/60">
          No decisions yet.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-1.5 rounded-[10px] border border-border/60 bg-white p-3 dark:bg-black">
      {sorted.map((d, idx) => {
        const cfg = STATUS_STYLES[d.status] ?? STATUS_STYLES.proposed;
        const StatusIcon = cfg.icon;
        return (
          <motion.div
            key={d.id}
            initial={{ opacity: 0, y: 4 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: idx * 0.03, duration: 0.2 }}
            className="rounded-[10px] border border-border/60 bg-background/80 p-2.5 transition-colors duration-150 hover:bg-muted/30"
          >
            <div className="flex items-start gap-2">
              <StatusIcon className={`mt-0.5 h-3.5 w-3.5 shrink-0 ${cfg.bg.includes('green') ? 'text-green-500' : cfg.bg.includes('red') ? 'text-red-500' : cfg.bg.includes('blue') ? 'text-blue-500' : cfg.bg.includes('amber') ? 'text-amber-500' : 'text-zinc-400'}`} />
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="text-[12px] font-medium">{d.title}</span>
                  <Badge className={`border text-[9px] ${cfg.bg}`}>{d.status}</Badge>
                </div>
                <p className="mt-0.5 line-clamp-2 text-[10px] text-muted-foreground">{d.summary}</p>
                {d.user_note && (
                  <p className="mt-1 border-l-2 border-muted-foreground/20 pl-1.5 text-[10px] italic text-muted-foreground/70">
                    {d.user_note}
                  </p>
                )}
              </div>
              <span className="shrink-0 text-[9px] text-muted-foreground/50">{formatTime(d.created_at)}</span>
            </div>
          </motion.div>
        );
      })}
    </div>
  );
}
