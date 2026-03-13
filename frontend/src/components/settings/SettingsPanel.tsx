import { useState, useEffect } from 'react';
import { Bot, FolderOpen, LogOut, Shield, Zap } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { api } from '@/lib/api';
import { PathBrowser } from '@/components/chat/PathBrowser';
import { useAuth } from '@/stores/auth';
import { useToasts } from '@/stores/toasts';

const AUTONOMY_OPTIONS = [
  {
    value: 'guided',
    label: 'Guided',
    icon: Shield,
    description: 'I want to review and approve every decision.',
    selectedClass: 'border-sky-500/40 bg-sky-500/8 ring-1 ring-sky-500/15',
    iconClass: 'text-sky-500',
  },
  {
    value: 'auto_minor',
    label: 'Semi-autonomous',
    icon: Zap,
    description: 'Auto-decide minor details, ask me for key choices (dataset, model, target).',
    selectedClass: 'border-amber-500/40 bg-amber-500/8 ring-1 ring-amber-500/15',
    iconClass: 'text-amber-500',
  },
  {
    value: 'auto_all',
    label: 'Fully autonomous',
    icon: Bot,
    description: 'Make all decisions automatically. I\'ll override if needed.',
    selectedClass: 'border-violet-500/40 bg-violet-500/8 ring-1 ring-violet-500/15',
    iconClass: 'text-violet-500',
  },
] as const;

export function SettingsPanel() {
  const [workspaceRoot, setWorkspaceRoot] = useState('');
  const [autonomyLevel, setAutonomyLevel] = useState('guided');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [browseOpen, setBrowseOpen] = useState(false);
  const logout = useAuth((s) => s.logout);
  const addToast = useToasts((s) => s.addToast);

  useEffect(() => {
    api
      .getSettings()
      .then((s) => {
        setWorkspaceRoot(s.workspace_root ?? '');
        setAutonomyLevel(s.autonomy_level ?? 'guided');
      })
      .catch(() => addToast('Failed to load settings', 'error'))
      .finally(() => setLoading(false));
  }, [addToast]);

  const handleSave = async () => {
    setSaving(true);
    try {
      await api.updateSettings({ workspace_root: workspaceRoot, autonomy_level: autonomyLevel });
      addToast('Settings saved', 'info');
    } catch (e) {
      addToast(e instanceof Error ? e.message : 'Failed to save', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleBrowseSelect = (path: string) => {
    setWorkspaceRoot(path);
  };

  if (loading) {
    return (
      <div className="flex h-full items-center justify-center text-muted-foreground">
        Loading settings…
      </div>
    );
  }

  return (
    <div className="flex h-full flex-col overflow-auto p-4">
      <div className="mx-auto max-w-md space-y-6">
        <h2 className="text-base font-semibold">Default Settings</h2>
        <p className="text-[12px] text-muted-foreground -mt-2">
          These values are pre-filled when creating new projects.
        </p>

        <div className="space-y-1.5">
          <label className="block text-[11px] font-medium leading-none text-muted-foreground">Default workspace root</label>
          <p className="text-xs text-muted-foreground/70">
            Default directory for new project workspaces. Can be overridden per project.
          </p>
          <div className="grid w-full max-w-full grid-cols-[minmax(0,1fr)_auto] items-center gap-1.5 overflow-hidden">
            <Input
              value={workspaceRoot}
              onChange={(e) => setWorkspaceRoot(e.target.value)}
              placeholder="e.g. ~/epochler-workspaces"
              className="min-w-0 w-full max-w-full font-mono text-[13px]"
            />
            <Button variant="outline" size="icon" onClick={() => setBrowseOpen(true)} title="Browse" className="shrink-0 transition-transform duration-200 active:scale-90">
              <FolderOpen className="h-3.5 w-3.5" />
            </Button>
          </div>
        </div>

        <div className="space-y-1.5">
          <label className="block text-[11px] font-medium leading-none text-muted-foreground">Default agent autonomy</label>
          <p className="text-xs text-muted-foreground/70">
            Default autonomy level for new projects. Can be changed per project in project settings.
          </p>
          <div className="space-y-1.5">
            {AUTONOMY_OPTIONS.map(({ value, label, icon: Icon, description, selectedClass, iconClass }) => (
              <label
                key={value}
                className={`flex cursor-pointer items-start gap-2.5 rounded-md border p-2.5 transition-colors ${
                  autonomyLevel === value
                    ? selectedClass
                    : 'border-border/60 bg-background/70 hover:border-border hover:bg-muted/20'
                }`}
              >
                <input
                  type="radio"
                  name="autonomy"
                  value={value}
                  checked={autonomyLevel === value}
                  onChange={() => setAutonomyLevel(value)}
                  className="sr-only"
                />
                <Icon className={`mt-0.5 h-4 w-4 shrink-0 ${autonomyLevel === value ? iconClass : 'text-muted-foreground'}`} />
                <div>
                  <div className="text-[12px] font-medium text-foreground">{label}</div>
                  <div className="text-[11px] text-muted-foreground">{description}</div>
                </div>
              </label>
            ))}
          </div>
        </div>

        <button
          onClick={handleSave}
          disabled={saving}
          className="w-full rounded-full px-3 py-2 text-[12px] font-medium text-sky-600 transition-colors hover:text-black disabled:opacity-50 dark:text-sky-400 dark:hover:text-white"
        >
          {saving ? 'Saving…' : 'Save'}
        </button>

        <div className="border-t border-border/60 pt-4">
          <button
            onClick={logout}
            className="flex w-full items-center justify-center gap-2 rounded-full px-3 py-2 text-[12px] font-medium text-muted-foreground transition-colors hover:text-destructive"
          >
            <LogOut className="h-3.5 w-3.5" />
            Sign Out
          </button>
        </div>
      </div>

      <PathBrowser
        open={browseOpen}
        onOpenChange={setBrowseOpen}
        onSelect={handleBrowseSelect}
      />
    </div>
  );
}
