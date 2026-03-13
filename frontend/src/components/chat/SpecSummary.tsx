import { useMemo, useState } from 'react';
import { ChevronDown, ChevronRight } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { useChat } from '@/stores/chat';

function compact(value: unknown): string {
  if (value == null) return 'Not set';
  if (Array.isArray(value)) return value.length ? value.map(compact).join(', ') : 'Not set';
  if (typeof value === 'object') {
    const entries = Object.entries(value as Record<string, unknown>)
      .filter(([, item]) => item != null && item !== '' && (!Array.isArray(item) || item.length > 0));
    return entries.length ? entries.slice(0, 3).map(([key, item]) => `${key}: ${compact(item)}`).join(' | ') : 'Not set';
  }
  return String(value);
}

export function SpecSummary() {
  const [open, setOpen] = useState(false);
  const contract = useChat((s) => s.contract);

  const items = useMemo(() => {
    if (!contract) return [];
    return [
      ['Dataset', contract.dataset],
      ['Preprocessing', contract.preprocessing],
      ['Model', contract.model_spec],
      ['Evaluation', contract.eval_spec],
      ['Target', {
        target_threshold: contract.target_threshold,
        threshold_direction: contract.threshold_direction,
        budget_minutes: contract.budget_minutes,
        max_experiments: contract.max_experiments,
      }],
    ] satisfies Array<[string, unknown]>;
  }, [contract]);

  if (!contract) return null;

  const phases = ((contract.phases as Record<string, Record<string, unknown>> | undefined) ?? {});
  const phaseOrder = ((contract.phase_order as string[] | undefined) ?? Object.keys(phases));

  return (
    <div className="border-b border-border/60 bg-muted/20 px-4 py-2">
      <Button
        type="button"
        variant="ghost"
        className="h-auto px-0 py-0 text-[12px] font-medium hover:bg-transparent"
        onClick={() => setOpen((value) => !value)}
      >
        {open ? <ChevronDown className="mr-1 h-3.5 w-3.5" /> : <ChevronRight className="mr-1 h-3.5 w-3.5" />}
        Spec
      </Button>
      {open ? (
        <div className="mt-2 space-y-2">
          <div className="grid gap-2 md:grid-cols-2 xl:grid-cols-3">
            {items.map(([label, value]) => (
              <div key={label} className="rounded-lg border border-border bg-card p-2">
                <p className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">{label}</p>
                <p className="mt-1 text-[12px] text-foreground">{compact(value)}</p>
              </div>
            ))}
          </div>
          {phaseOrder.length ? (
            <div className="flex flex-wrap gap-1.5">
              {phaseOrder.map((phaseName) => {
                const phase = phases[phaseName];
                return (
                  <Badge key={phaseName} variant="outline" className="text-[11px]">
                    {String(phase?.label ?? phaseName)}: {String(phase?.status ?? 'pending')}
                  </Badge>
                );
              })}
            </div>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
