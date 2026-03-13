import { useState, useEffect } from 'react';
import { FolderOpen, Zap, Shield, Bot } from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { PathBrowser } from '@/components/chat/PathBrowser';
import { useChat } from '@/stores/chat';
import { api } from '@/lib/api';

const AUTONOMY_OPTIONS = [
  { value: 'guided', label: 'Guided', icon: Shield, description: 'Agent asks before every major decision' },
  { value: 'auto_minor', label: 'Semi-autonomous', icon: Zap, description: 'Agent decides minor things, asks for major ones' },
  { value: 'auto_all', label: 'Fully autonomous', icon: Bot, description: 'Agent decides everything unless it needs your input' },
] as const;

interface ProjectCreateDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function ProjectCreateDialog({ open, onOpenChange }: ProjectCreateDialogProps) {
  const [title, setTitle] = useState('');
  const [workspaceRoot, setWorkspaceRoot] = useState('');
  const [autonomy, setAutonomy] = useState('guided');
  const [browsing, setBrowsing] = useState(false);
  const [creating, setCreating] = useState(false);

  const createConversation = useChat((s) => s.createConversation);

  useEffect(() => {
    if (open) {
      setTitle('');
      setCreating(false);
      api.getSettings().then((s) => {
        setWorkspaceRoot(s.workspace_root || '');
        setAutonomy(s.autonomy_level || 'guided');
      }).catch(() => {});
    }
  }, [open]);

  const canCreate = title.trim().length > 0;

  const handleCreate = async () => {
    if (!canCreate || creating) return;
    setCreating(true);
    try {
      await createConversation({
        title: title.trim(),
        workspace_root: workspaceRoot.trim(),
        autonomy_level: autonomy,
      });
      onOpenChange(false);
    } catch {
      setCreating(false);
    }
  };

  return (
    <>
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>New Project</DialogTitle>
          </DialogHeader>

          <div className="space-y-4">
            <div className="space-y-1.5">
              <label className="text-[12px] font-medium">Project Title</label>
              <Input
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g., Iris Classification PoC"
                onKeyDown={(e) => e.key === 'Enter' && handleCreate()}
                autoFocus
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-[12px] font-medium">Workspace Root</label>
              <div className="grid w-full max-w-full grid-cols-[minmax(0,1fr)_auto] items-center gap-1.5 overflow-hidden">
                <Input
                  value={workspaceRoot}
                  onChange={(e) => setWorkspaceRoot(e.target.value)}
                  placeholder="/path/to/workspace"
                  className="min-w-0 w-full max-w-full font-mono text-xs"
                />
                <Button size="sm" variant="outline" onClick={() => setBrowsing(true)} className="shrink-0">
                  <FolderOpen className="h-3.5 w-3.5" />
                </Button>
              </div>
              <p className="text-[11px] text-muted-foreground">Default from settings. Cannot be changed after creation.</p>
            </div>

            <div className="space-y-1.5">
              <label className="text-[12px] font-medium">Agent Autonomy</label>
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
          </div>

          <DialogFooter>
            <Button onClick={handleCreate} disabled={!canCreate || creating} className="transition-transform duration-150 active:scale-[0.97]">
              {creating ? 'Creating...' : 'Create Project'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <PathBrowser
        open={browsing}
        onOpenChange={setBrowsing}
        onSelect={(path) => setWorkspaceRoot(path)}
      />
    </>
  );
}
