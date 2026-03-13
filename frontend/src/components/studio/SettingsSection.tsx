import { useEffect, useState } from 'react';
import { Bot, Lock, Shield, Zap } from 'lucide-react';
import { useChat } from '@/stores/chat';
import { api } from '@/lib/api';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { useToasts } from '@/stores/toasts';

const AUTONOMY_OPTIONS = [
  {
    value: 'guided',
    label: 'Guided',
    icon: Shield,
    description: 'Review and approve every important decision.',
    selectedClass: 'border-sky-500/40 bg-sky-500/8 ring-1 ring-sky-500/15',
    iconClass: 'text-sky-500',
  },
  {
    value: 'auto_minor',
    label: 'Semi-autonomous',
    icon: Zap,
    description: 'Auto-decide minor details, ask for major choices.',
    selectedClass: 'border-amber-500/40 bg-amber-500/8 ring-1 ring-amber-500/15',
    iconClass: 'text-amber-500',
  },
  {
    value: 'auto_all',
    label: 'Fully autonomous',
    icon: Bot,
    description: 'Make decisions automatically unless input is required.',
    selectedClass: 'border-violet-500/40 bg-violet-500/8 ring-1 ring-violet-500/15',
    iconClass: 'text-violet-500',
  },
] as const;

export function SettingsSection() {
  const activeId = useChat((s) => s.activeConversationId);
  const [title, setTitle] = useState('');
  const [workspace, setWorkspace] = useState('');
  const [autonomy, setAutonomy] = useState('guided');
  const [loading, setLoading] = useState(false);
  const addToast = useToasts((s) => s.addToast);

  useEffect(() => {
    if (!activeId) return;
    (async () => {
      try {
        const data = await api.getConversation(activeId) as Record<string, unknown>;
        setTitle((data.title as string) ?? '');
        setWorkspace((data.workspace_root as string) ?? '');
        setAutonomy((data.autonomy_level as string) ?? 'guided');
      } catch { /* ignore */ }
    })();
  }, [activeId]);

  const save = async () => {
    if (!activeId) return;
    setLoading(true);
    try {
      await api.updateProjectSettings(activeId, { title, autonomy_level: autonomy });
      addToast('Project settings saved', 'info');
    } catch (e) {
      addToast(e instanceof Error ? e.message : 'Failed to save settings', 'error');
    }
    setLoading(false);
  };

  if (!activeId) {
    return (
      <div className="rounded-[10px] border border-border/60 bg-white p-3 dark:bg-black">
        <p className="py-8 text-center text-[12px] text-muted-foreground/60">
          Select a project to view settings.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-4 rounded-[10px] border border-border/60 bg-white p-3 dark:bg-black">
      <div className="space-y-1.5">
        <label className="block text-[11px] font-medium leading-none text-muted-foreground">Project Title</label>
        <input
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          className="w-full rounded-md border border-border bg-background px-2.5 py-1.5 text-[12px] outline-none focus:ring-1 focus:ring-primary/40"
        />
      </div>
      <div className="space-y-1.5">
        <div className="flex items-center gap-1.5 leading-none">
          <label className="block text-[11px] font-medium leading-none text-muted-foreground">Workspace Root</label>
          <Tooltip>
            <TooltipTrigger className="inline-flex h-4 w-4 items-center justify-center rounded-full text-muted-foreground/65 transition-colors hover:text-foreground">
              <Lock className="h-3 w-3" />
            </TooltipTrigger>
            <TooltipContent>
              This cannot be changed once the project is created.
            </TooltipContent>
          </Tooltip>
        </div>
        <p className="text-[12px] text-muted-foreground/80 font-mono truncate">{workspace || 'Not set'}</p>
      </div>
      <div className="space-y-1.5">
        <label className="block text-[11px] font-medium leading-none text-muted-foreground">Autonomy Level</label>
        <div className="space-y-1.5">
          {AUTONOMY_OPTIONS.map(({ value, label, icon: Icon, description, selectedClass, iconClass }) => (
            <label
              key={value}
              className={`flex cursor-pointer items-start gap-2.5 rounded-md border p-2.5 transition-colors ${
                autonomy === value
                  ? selectedClass
                  : 'border-border/60 bg-background/70 hover:border-border hover:bg-muted/20'
              }`}
            >
              <Icon className={`mt-0.5 h-4 w-4 shrink-0 ${autonomy === value ? iconClass : 'text-muted-foreground'}`} />
              <div>
                <div className="text-[12px] font-medium text-foreground">{label}</div>
                <div className="text-[11px] text-muted-foreground">{description}</div>
              </div>
            </label>
          ))}
        </div>
      </div>
      <button
        onClick={save}
        disabled={loading}
        className="w-full rounded-full px-3 py-2 text-[12px] font-medium text-sky-600 transition-colors hover:text-black disabled:opacity-50 dark:text-sky-400 dark:hover:text-white"
      >
        {loading ? 'Saving...' : 'Save'}
      </button>
    </div>
  );
}
