import { useState, useMemo } from 'react';
import { ChevronDown } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { Badge } from '@/components/ui/badge';

const HIDDEN_KEYS = new Set(['lock_state', 'fingerprint', 'id', 'created_at', 'updated_at']);

function isEmpty(value: unknown): boolean {
  if (value == null || value === '') return true;
  if (Array.isArray(value) && value.length === 0) return true;
  if (typeof value === 'object' && !Array.isArray(value) && Object.keys(value as object).length === 0) return true;
  return false;
}

function SpecValue({ value, depth = 0 }: { value: unknown; depth?: number }) {
  if (value == null || value === '') {
    return <span className="text-muted-foreground/60 italic">Not set</span>;
  }
  if (typeof value === 'boolean') return <span>{value ? 'Yes' : 'No'}</span>;
  if (typeof value === 'number' || typeof value === 'string') return <span>{String(value)}</span>;

  if (Array.isArray(value)) {
    if (value.length === 0) return <span className="text-muted-foreground/60 italic">None</span>;
    const allPrimitive = value.every((v) => typeof v !== 'object' || v === null);
    if (allPrimitive) return <span>{value.join(', ')}</span>;
    return (
      <div className="space-y-1 mt-1">
        {value.map((item, i) => (
          <div key={i} className="rounded border border-border/60 bg-background/80 p-1.5">
            <SpecValue value={item} depth={depth + 1} />
          </div>
        ))}
      </div>
    );
  }

  if (typeof value === 'object') {
    const entries = Object.entries(value as Record<string, unknown>).filter(
      ([k, v]) => !HIDDEN_KEYS.has(k) && !isEmpty(v),
    );
    if (entries.length === 0) return <span className="text-muted-foreground/60 italic">Not set</span>;
    return (
      <div className={`space-y-1 ${depth > 0 ? '' : 'mt-1'}`}>
        {entries.map(([k, v]) => (
          <div key={k}>
            <span className="text-[10px] text-muted-foreground font-medium uppercase tracking-wide">
              {k.replace(/_/g, ' ')}
            </span>
            <div className="text-[11px] pl-1.5">
              <SpecValue value={v} depth={depth + 1} />
            </div>
          </div>
        ))}
      </div>
    );
  }

  return <span>{String(value)}</span>;
}

function buildSummary(value: unknown, label: string): string {
  if (!value || typeof value !== 'object') return '';
  const obj = value as Record<string, unknown>;

  switch (label) {
    case 'Dataset': {
      const parts: string[] = [];
      if (obj.format) parts.push(String(obj.format).toUpperCase());
      if (obj.num_rows) parts.push(`${obj.num_rows} rows`);
      if (obj.num_features) parts.push(`${obj.num_features} features`);
      if (obj.target_column) parts.push(`target: ${obj.target_column}`);
      return parts.join(', ') || 'Dataset configured';
    }
    case 'Preprocessing': {
      const transforms = obj.transforms;
      if (Array.isArray(transforms)) return `${transforms.length} transform(s)`;
      return 'Preprocessing configured';
    }
    case 'Model': {
      const parts: string[] = [];
      if (obj.framework) parts.push(String(obj.framework));
      if (obj.architecture) parts.push(String(obj.architecture));
      if (obj.allowed_families && Array.isArray(obj.allowed_families)) parts.push(obj.allowed_families.join(', '));
      return parts.join(' — ') || 'Model configured';
    }
    case 'Evaluation': {
      const parts: string[] = [];
      if (obj.primary_metric) parts.push(String(obj.primary_metric));
      if (obj.split_strategy) parts.push(String(obj.split_strategy));
      return parts.join(', ') || 'Evaluation configured';
    }
    case 'Target': {
      const parts: string[] = [];
      if (obj.target_threshold != null) parts.push(`threshold: ${obj.target_threshold}`);
      if (obj.threshold_direction) parts.push(String(obj.threshold_direction).replace(/_/g, ' '));
      return parts.join(', ') || 'Target configured';
    }
    default:
      return '';
  }
}

interface SpecCardProps {
  label: string;
  icon: React.ElementType;
  accentClass: string;
  value: unknown;
  status?: string;
}

export function SpecCard({ label, icon: Icon, accentClass, value, status }: SpecCardProps) {
  const [expanded, setExpanded] = useState(false);
  const hasContent = !isEmpty(value);
  const summary = useMemo(() => buildSummary(value, label), [value, label]);

  const filteredValue = useMemo(() => {
    if (typeof value !== 'object' || value === null || Array.isArray(value)) return value;
    const obj = value as Record<string, unknown>;
    const filtered: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(obj)) {
      if (!HIDDEN_KEYS.has(k) && !isEmpty(v)) filtered[k] = v;
    }
    return Object.keys(filtered).length > 0 ? filtered : null;
  }, [value]);

  const textColor = accentClass.split(' ')[0];
  const statusLabel = status === 'frozen' ? 'Approved' : status === 'proposed' ? 'Proposed' : null;
  const statusClass = status === 'frozen'
    ? 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400 border-0'
    : status === 'proposed'
      ? 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400 border-0'
      : 'text-muted-foreground';
  const canToggle = Boolean(hasContent && filteredValue);

  return (
    <div
      className={`overflow-hidden rounded-[10px] border border-border/80 bg-card transition-colors duration-150 ${canToggle ? 'cursor-pointer hover:border-border' : ''}`}
      onClick={() => {
        if (canToggle) setExpanded((prev) => !prev);
      }}
      onKeyDown={(e) => {
        if (!canToggle) return;
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          setExpanded((prev) => !prev);
        }
      }}
      role={canToggle ? 'button' : undefined}
      tabIndex={canToggle ? 0 : undefined}
      aria-expanded={canToggle ? expanded : undefined}
    >
      <div className="flex items-start gap-2.5 p-2.5">
        <div className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${accentClass}/10`}>
          <Icon className={`h-4 w-4 ${textColor}`} />
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2">
            <span className="text-[13px] font-semibold">{label}</span>
            {statusLabel ? (
              <Badge className={`text-[10px] ${statusClass}`}>{statusLabel}</Badge>
            ) : (
              <Badge variant="outline" className="text-[10px] text-muted-foreground/60">Not set</Badge>
            )}
          </div>
          {hasContent && summary && (
            <p className="text-[11px] text-muted-foreground mt-0.5 truncate">{summary}</p>
          )}
        </div>
        {canToggle && (
          <div className="mt-1 shrink-0 text-muted-foreground transition-colors">
            <motion.div
              animate={{ rotate: expanded ? 180 : 0 }}
              transition={{ duration: 0.2 }}
            >
              <ChevronDown className="h-3.5 w-3.5" />
            </motion.div>
          </div>
        )}
      </div>
      <AnimatePresence initial={false}>
        {expanded && !!filteredValue && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.2, ease: [0.4, 0, 0.2, 1] }}
            className="overflow-hidden"
          >
            <div className="border-t border-border/60 px-2.5 py-2 text-[11px] leading-relaxed">
              <SpecValue value={filteredValue} />
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
