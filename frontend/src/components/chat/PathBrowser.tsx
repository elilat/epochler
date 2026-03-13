import { useState, useEffect, useCallback } from 'react';
import { Folder, File, ArrowUp, Loader2 } from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { ScrollArea } from '@/components/ui/scroll-area';
import { api } from '@/lib/api';

interface Entry {
  name: string;
  type: 'dir' | 'file';
  size: number | null;
}

interface PathBrowserProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSelect: (path: string, type?: 'dir' | 'file') => void;
}

export function PathBrowser({ open, onOpenChange, onSelect }: PathBrowserProps) {
  const [currentPath, setCurrentPath] = useState('~');
  const [parentPath, setParentPath] = useState('~');
  const [entries, setEntries] = useState<Entry[]>([]);
  const [loading, setLoading] = useState(false);
  const [inputPath, setInputPath] = useState('~');
  const [error, setError] = useState('');

  const browse = useCallback(async (path: string) => {
    setLoading(true);
    setError('');
    try {
      const res = await api.browse(path);
      setCurrentPath(res.path);
      setParentPath(res.parent);
      setEntries(res.entries);
      setInputPath(res.path);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to browse');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (open) browse('~');
  }, [open, browse]);

  const handleNavigate = (entry: Entry) => {
    if (entry.type === 'dir') {
      browse(`${currentPath}/${entry.name}`);
    }
  };

  const handleGoUp = () => {
    if (parentPath !== currentPath) browse(parentPath);
  };

  const handleInputGo = () => {
    browse(inputPath);
  };

  const handleSelect = (path?: string, type: 'dir' | 'file' = 'dir') => {
    onSelect(path ?? currentPath, type);
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg min-w-0 overflow-hidden">
        <DialogHeader>
          <DialogTitle>Browse Filesystem</DialogTitle>
        </DialogHeader>

        <div className="grid w-full max-w-full grid-cols-[minmax(0,1fr)_auto] items-center gap-1.5 overflow-hidden">
          <Input
            value={inputPath}
            onChange={(e) => setInputPath(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleInputGo()}
            className="min-w-0 w-full max-w-full text-xs font-mono"
          />
          <Button size="sm" variant="outline" onClick={handleInputGo} className="shrink-0 whitespace-nowrap transition-transform duration-150 active:scale-[0.97]">Go</Button>
        </div>

        {error && <p className="text-xs text-destructive">{error}</p>}

        <ScrollArea className="h-64 w-full max-w-full overflow-hidden rounded-md border border-border/50">
          {loading ? (
            <div className="flex items-center justify-center p-8">
              <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" />
            </div>
          ) : (
            <div className="w-full overflow-hidden">
              <button
                onClick={handleGoUp}
                className="flex w-full min-w-0 items-center gap-2 px-2.5 py-1.5 text-[13px] hover:bg-muted/40 transition-colors duration-150 border-b border-border/30"
              >
                <ArrowUp className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
                <span className="text-muted-foreground">..</span>
              </button>
              {entries.map((entry) => (
                <button
                  key={entry.name}
                  onClick={() => entry.type === 'dir' ? handleNavigate(entry) : handleSelect(`${currentPath}/${entry.name}`, 'file')}
                  className="flex w-full min-w-0 items-center gap-2 px-2.5 py-1.5 text-[13px] hover:bg-muted/40 transition-colors duration-150 border-b border-border/20 last:border-0"
                >
                  {entry.type === 'dir' ? (
                    <Folder className="h-3.5 w-3.5 shrink-0 text-indigo-500" />
                  ) : (
                    <File className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
                  )}
                  <span className="min-w-0 flex-1 text-left truncate">{entry.name}</span>
                  {entry.size != null && (
                    <span className="shrink-0 text-[11px] text-muted-foreground/60">
                      {entry.size < 1024 ? `${entry.size} B` : `${(entry.size / 1024).toFixed(1)} KB`}
                    </span>
                  )}
                </button>
              ))}
              {entries.length === 0 && (
                <div className="px-3 py-3 text-xs text-muted-foreground text-center">Empty directory</div>
              )}
            </div>
          )}
        </ScrollArea>

        <div className="grid w-full max-w-full grid-cols-[minmax(0,1fr)_auto] items-center gap-2 overflow-hidden">
          <p className="min-w-0 flex-1 truncate text-[11px] text-muted-foreground/70">{currentPath}</p>
          <Button size="sm" onClick={() => handleSelect(currentPath, 'dir')} className="shrink-0 whitespace-nowrap transition-transform duration-150 active:scale-[0.97]">
            Select This Folder
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
