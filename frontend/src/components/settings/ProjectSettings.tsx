import { useState, useEffect } from 'react';
import { Lock, Shield, Zap, Bot } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { useChat } from '@/stores/chat';
import { api } from '@/lib/api';
import { useToasts } from '@/stores/toasts';

const AUTONOMY_OPTIONS = [
  { value: 'guided', label: 'Guided', icon: Shield, description: 'Agent asks before every major decision' },
  { value: 'auto_minor', label: 'Semi-autonomous', icon: Zap, description: 'Agent decides minor things, asks for major ones' },
  { value: 'auto_all', label: 'Fully autonomous', icon: Bot, description: 'Agent decides everything unless it needs your input' },
] as const;

export function ProjectSettings() {
  const activeId = useChat((s) => s.activeConversationId);
  const conversations = useChat((s) => s.conversations);
  const addToast = useToasts((s) => s.addToast);
  const updateConversationTitle = useChat((s) => s.updateConversationTitle);

  const _conv = conversations.find((c) => c.id === activeId);
  void _conv;

  const [title, setTitle] = useState('');
  const [workspaceRoot, setWorkspaceRoot] = useState('');
  const [autonomy, setAutonomy] = useState('guided');
  const [saving, setSaving] = useState(false);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    if (!activeId) return;
    api.getConversation(activeId).then((data: Record<string, unknown>) => {
      setTitle((data.title as string) || '');
      setWorkspaceRoot((data.workspace_root as string) || '');
      setAutonomy((data.autonomy_level as string) || 'guided');
      setLoaded(true);
    }).catch(() => {
      addToast('Failed to load project settings', 'error');
    });
  }, [activeId, addToast]);

  const handleSave = async () => {
    if (!activeId) return;
    setSaving(true);
    try {
      const result = await api.updateProjectSettings(activeId, {
        title: title.trim() || undefined,
        autonomy_level: autonomy,
      });
      if (result.title) {
        updateConversationTitle(activeId, result.title);
      }
      addToast('Project settings saved', 'info');
    } catch (e) {
      addToast(e instanceof Error ? e.message : 'Failed to save', 'error');
    } finally {
      setSaving(false);
    }
  };

  if (!activeId || !loaded) {
    return (
      <div className="flex h-full items-center justify-center text-muted-foreground text-[13px]">
        {!activeId ? 'No project selected.' : 'Loading...'}
      </div>
    );
  }

  return (
    <div className="flex h-full flex-col overflow-auto p-4">
      <div className="mx-auto max-w-md space-y-5">
        <h2 className="text-base font-semibold">Project Settings</h2>

        <div className="space-y-1.5">
          <label className="text-[13px] font-medium">Project Title</label>
          <Input
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Project name"
          />
        </div>

        <div className="space-y-1.5">
          <div className="flex items-center gap-1.5">
            <label className="text-[13px] font-medium">Workspace Root</label>
            <Lock className="h-3 w-3 text-muted-foreground" />
          </div>
          <div className="rounded-md border border-border/60 bg-muted/30 px-3 py-2 text-[13px] font-mono text-muted-foreground">
            {workspaceRoot || '(default)'}
          </div>
          <p className="text-[11px] text-muted-foreground">Set when the project was created.</p>
        </div>

        <div className="space-y-2">
          <label className="text-[13px] font-medium">Agent Autonomy</label>
          <div className="space-y-1.5">
            {AUTONOMY_OPTIONS.map(({ value, label, icon: Icon, description }) => (
              <button
                key={value}
                onClick={() => setAutonomy(value)}
                className={`flex w-full items-start gap-3 rounded-lg border p-3 text-left transition-all duration-150 ${
                  autonomy === value
                    ? 'border-primary/50 bg-primary/5 ring-1 ring-primary/20'
                    : 'border-border hover:border-border/80 hover:bg-muted/30'
                }`}
              >
                <Icon className={`h-4 w-4 shrink-0 mt-0.5 ${autonomy === value ? 'text-primary' : 'text-muted-foreground'}`} />
                <div>
                  <div className="text-[13px] font-medium">{label}</div>
                  <div className="text-[11px] text-muted-foreground">{description}</div>
                </div>
              </button>
            ))}
          </div>
        </div>

        <Button onClick={handleSave} disabled={saving}>
          {saving ? 'Saving...' : 'Save'}
        </Button>
      </div>
    </div>
  );
}
