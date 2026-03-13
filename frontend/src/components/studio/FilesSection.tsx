import { useState, useEffect, useCallback } from 'react';
import { Folder, ChevronRight, Loader2, Image, FileText, RefreshCw } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useChat } from '@/stores/chat';
import { api } from '@/lib/api';

interface FileEntry {
  name: string;
  type: 'dir' | 'file';
  size: number | null;
  modified: number | null;
}

interface FileContent {
  path: string;
  type: 'image' | 'text' | 'binary' | 'dir';
  data?: string;
  content?: string;
  language?: string;
  mime?: string;
  name?: string;
  size?: number;
  entries?: FileEntry[];
}

export function FilesSection() {
  const convId = useChat((s) => s.activeConversationId);
  const [path, setPath] = useState('');
  const [entries, setEntries] = useState<FileEntry[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [viewFile, setViewFile] = useState<FileContent | null>(null);
  const [fileLoading, setFileLoading] = useState(false);
  const [breadcrumbs, setBreadcrumbs] = useState<string[]>(['']);

  const fetchDir = useCallback(async (dirPath: string) => {
    if (!convId) return;
    setLoading(true);
    setError('');
    setViewFile(null);
    try {
      const res = await api.getWorkspaceFiles(convId, dirPath || undefined) as unknown as FileContent;
      if (res.type === 'dir' && res.entries) {
        setEntries(res.entries as FileEntry[]);
        setPath(dirPath);
        const parts = dirPath ? dirPath.split('/').filter(Boolean) : [];
        setBreadcrumbs(['', ...parts]);
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to load directory');
    } finally {
      setLoading(false);
    }
  }, [convId]);

  useEffect(() => {
    fetchDir('');
  }, [fetchDir]);

  const handleClick = async (entry: FileEntry) => {
    if (entry.type === 'dir') {
      const newPath = path ? `${path}/${entry.name}` : entry.name;
      fetchDir(newPath);
    } else {
      if (!convId) return;
      setFileLoading(true);
      try {
        const filePath = path ? `${path}/${entry.name}` : entry.name;
        const res = await api.getWorkspaceFiles(convId, filePath) as unknown as FileContent;
        setViewFile(res);
      } catch (e) {
        setError(e instanceof Error ? e.message : 'Failed to load file');
      } finally {
        setFileLoading(false);
      }
    }
  };

  const navigateBreadcrumb = (index: number) => {
    const newPath = breadcrumbs.slice(1, index + 1).join('/');
    fetchDir(newPath);
  };

  if (!convId) {
    return (
      <div className="rounded-[10px] border border-border/60 bg-white p-3 dark:bg-black">
        <p className="py-8 text-center text-[12px] text-muted-foreground">
          No project selected.
        </p>
      </div>
    );
  }

  if (viewFile) {
    return (
      <div className="space-y-3 rounded-[10px] border border-border/60 bg-white p-3 dark:bg-black">
        <div className="flex min-w-0 items-center gap-1 leading-none">
          <button
            onClick={() => setViewFile(null)}
            className="shrink-0 text-[11px] leading-none text-muted-foreground transition-colors hover:text-foreground"
          >
            &larr; Back
          </button>
          <span className="min-w-0 truncate text-[11px] text-muted-foreground">{viewFile.path}</span>
        </div>
        {viewFile.type === 'image' && viewFile.data && (
          <img src={viewFile.data} alt={viewFile.path} className="w-full rounded-md border border-border/60" />
        )}
        {viewFile.type === 'text' && viewFile.content != null && (
          <div className="max-h-[500px] overflow-auto rounded-xl border border-border/60 bg-muted/50">
            <pre className="p-2 text-[11px] font-mono leading-relaxed whitespace-pre-wrap">
              {viewFile.content.split('\n').slice(0, 500).join('\n')}
              {(viewFile.content.split('\n').length > 500) && '\n... (truncated)'}
            </pre>
          </div>
        )}
        {viewFile.type === 'binary' && (
          <div className="text-[12px] text-muted-foreground text-center py-4">
            Binary file ({viewFile.name}, {viewFile.size ? `${(viewFile.size / 1024).toFixed(1)} KB` : 'unknown size'})
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-1.5 rounded-[10px] border border-border/60 bg-white p-3 dark:bg-black">
      {/* Breadcrumbs */}
      <div className="flex items-center gap-1.5 leading-none">
        <div className="min-w-0 flex-1 overflow-x-auto">
          <div className="flex items-center gap-1 whitespace-nowrap">
            {breadcrumbs.map((part, i) => (
              <span key={i} className="flex items-center gap-1">
                {i > 0 && <ChevronRight className="h-3 w-3 shrink-0 text-muted-foreground/40" />}
                <button
                  onClick={() => navigateBreadcrumb(i)}
                  className="text-[11px] leading-none text-muted-foreground transition-colors hover:text-foreground"
                >
                  {i === 0 ? 'root' : part}
                </button>
              </span>
            ))}
          </div>
        </div>
        <Button variant="ghost" size="icon" className="h-5 w-5 shrink-0" onClick={() => fetchDir(path)}>
          <RefreshCw className="h-3 w-3" />
        </Button>
      </div>

      {error && (
        <div className="text-[12px] text-red-500 bg-red-500/5 rounded-md p-2 flex items-center gap-2">
          {error}
          <Button variant="ghost" size="sm" className="h-5 text-[10px] ml-auto" onClick={() => fetchDir(path)}>Retry</Button>
        </div>
      )}

      {loading ? (
        <div className="flex items-center justify-center py-8">
          <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" />
        </div>
      ) : entries.length === 0 && !error ? (
        <p className="py-8 text-center text-[12px] text-muted-foreground">
          Workspace is empty. Files will appear here as the pipeline runs.
        </p>
      ) : (
        <div className="space-y-px">
          {entries.map((entry) => {
            const isImage = entry.type === 'file' && /\.(png|jpg|jpeg|gif|svg)$/i.test(entry.name);
            return (
              <button
                key={entry.name}
                onClick={() => handleClick(entry)}
                className="flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-[12px] hover:bg-muted/40 transition-colors"
              >
                {entry.type === 'dir' ? (
                  <Folder className="h-3.5 w-3.5 text-blue-500 shrink-0" />
                ) : isImage ? (
                  <Image className="h-3.5 w-3.5 text-purple-500 shrink-0" />
                ) : (
                  <FileText className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
                )}
                <span className="flex-1 truncate text-left">{entry.name}</span>
                {fileLoading && <Loader2 className="h-3 w-3 animate-spin" />}
                {entry.size != null && (
                  <span className="text-[10px] text-muted-foreground/60 shrink-0">
                    {entry.size < 1024 ? `${entry.size}B` : `${(entry.size / 1024).toFixed(1)}K`}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
