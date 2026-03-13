import { useState } from 'react';
import { motion } from 'framer-motion';
import {
  Scale,
  Activity,
  AlertTriangle,
  Zap,
  FileCode2,
  Brain,
  Eye,
} from 'lucide-react';
import { useExperiments } from '@/stores/experiments';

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

const TYPE_CONFIG: Record<string, { color: string; icon: React.ElementType }> = {
  thinking:    { color: 'text-blue-500', icon: Brain },
  editing:     { color: 'text-violet-500', icon: FileCode2 },
  evaluating:  { color: 'text-teal-500', icon: Eye },
  deciding:    { color: 'text-amber-500', icon: Scale },
  logging:     { color: 'text-emerald-500', icon: Activity },
  error:       { color: 'text-red-500', icon: AlertTriangle },
  running:     { color: 'text-blue-500', icon: Zap },
};

export function ActivitySection() {
  const activities = useExperiments((s) => s.activities);
  const [limit, setLimit] = useState(100);
  const sorted = [...activities].reverse().slice(0, limit);

  if (activities.length === 0) {
    return (
      <div className="rounded-[10px] border border-border/60 bg-white p-3 dark:bg-black">
        <p className="py-8 text-center text-[12px] text-muted-foreground/60">
          Agent activity will stream here during planning and runs.
        </p>
      </div>
    );
  }

  return (
    <div className="rounded-[10px] border border-border/60 bg-white p-3 dark:bg-black">
      <div className="space-y-0.5">
        {sorted.map((act, index) => {
          const cfg = TYPE_CONFIG[act.activity_type] ?? TYPE_CONFIG.logging;
          const TypeIcon = cfg.icon;
          return (
            <motion.div
              key={`${act.timestamp}-${index}`}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: Math.min(index * 0.02, 0.3), duration: 0.15 }}
              className="flex items-start gap-2 rounded-md px-1 py-1.5 transition-colors duration-100 hover:bg-muted/20"
            >
              <TypeIcon className={`mt-0.5 h-3 w-3 shrink-0 ${cfg.color}`} />
              <div className="min-w-0 flex-1">
                <p className="text-[11px] leading-snug">{act.summary}</p>
                <div className="mt-0.5 flex items-center gap-1 text-[9px] text-muted-foreground/60">
                  <span className={`font-medium ${cfg.color}`}>{act.activity_type}</span>
                  {act.phase_name && (
                    <>
                      <span className="text-muted-foreground/30">·</span>
                      <span>{act.phase_name}</span>
                    </>
                  )}
                  <span className="text-muted-foreground/30">·</span>
                  <span>{formatTime(act.timestamp)}</span>
                </div>
              </div>
            </motion.div>
          );
        })}
        {activities.length > limit && (
          <button
            onClick={() => setLimit(limit + 100)}
            className="px-1 py-1 text-[10px] text-primary hover:underline"
          >
            Load more ({activities.length - limit} remaining)
          </button>
        )}
      </div>
    </div>
  );
}
