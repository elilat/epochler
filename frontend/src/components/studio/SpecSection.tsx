import { Database, Wand2, Brain, BarChart3, Crosshair } from 'lucide-react';
import { useChat } from '@/stores/chat';
import { SpecCard } from './SpecCard';

const SPEC_CARDS = [
  { key: 'dataset', label: 'Dataset', icon: Database, accentClass: 'text-blue-500 bg-blue-500' },
  { key: 'preprocessing', label: 'Preprocessing', icon: Wand2, accentClass: 'text-violet-500 bg-violet-500' },
  { key: 'model_spec', label: 'Model', icon: Brain, accentClass: 'text-amber-500 bg-amber-500' },
  { key: 'eval_spec', label: 'Evaluation', icon: BarChart3, accentClass: 'text-teal-500 bg-teal-500' },
] as const;

function getLockState(obj: unknown): string | undefined {
  if (typeof obj !== 'object' || obj === null) return undefined;
  return (obj as Record<string, unknown>).lock_state as string | undefined;
}

export function SpecSection() {
  const contract = useChat((s) => s.contract);

  if (!contract) {
    return (
      <div className="rounded-[10px] border border-border/60 bg-white p-3 dark:bg-black">
        <p className="py-8 text-center text-[12px] text-muted-foreground">
          Start chatting to define your ML spec.
        </p>
      </div>
    );
  }

  const c = contract as Record<string, unknown>;

  const targetValue = c.target_threshold != null ? {
    target_threshold: c.target_threshold,
    threshold_direction: c.threshold_direction,
    budget_minutes: c.budget_minutes,
    max_experiments: c.max_experiments,
  } : null;

  return (
    <div className="space-y-2 rounded-[10px] border border-border/60 bg-white p-3 dark:bg-black">
      {SPEC_CARDS.map(({ key, label, icon, accentClass }) => (
        <SpecCard
          key={key}
          label={label}
          icon={icon}
          accentClass={accentClass}
          value={c[key]}
          status={getLockState(c[key])}
        />
      ))}
      <SpecCard
        label="Target"
        icon={Crosshair}
        accentClass="text-rose-500 bg-rose-500"
        value={targetValue}
        status={c.target_threshold != null ? 'frozen' : undefined}
      />
    </div>
  );
}
