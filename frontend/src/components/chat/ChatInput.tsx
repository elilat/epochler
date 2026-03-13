import { useState, useRef, useEffect, type KeyboardEvent } from 'react';
import { Send, FolderOpen, Square, X, File as FileIcon, Folder } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { PathBrowser } from '@/components/chat/PathBrowser';

interface SelectedPath {
  path: string;
  type: 'dir' | 'file';
}

interface ChatInputProps {
  onSend: (content: string) => void;
  onStop?: () => void;
  disabled?: boolean;
  isStreaming?: boolean;
  lockedPlaceholder?: string;
}

export function ChatInput({ onSend, onStop, disabled, isStreaming, lockedPlaceholder }: ChatInputProps) {
  const [value, setValue] = useState('');
  const [browserOpen, setBrowserOpen] = useState(false);
  const [selectedPaths, setSelectedPaths] = useState<SelectedPath[]>([]);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
      textareaRef.current.style.height = Math.min(textareaRef.current.scrollHeight, 200) + 'px';
    }
  }, [value]);

  const handleSend = () => {
    const trimmed = value.trim();
    const composed = [trimmed, ...selectedPaths.map(({ path }) => path)]
      .filter(Boolean)
      .join('\n');

    if (!composed || disabled) return;
    onSend(composed);
    setValue('');
    setSelectedPaths([]);
  };

  const handleKeyDown = (e: KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const handlePathSelect = (path: string, type: 'dir' | 'file' = 'dir') => {
    setSelectedPaths((prev) => (
      prev.some((item) => item.path === path)
        ? prev
        : [...prev, { path, type }]
    ));
    textareaRef.current?.focus();
  };

  const removeSelectedPath = (path: string) => {
    setSelectedPaths((prev) => prev.filter((item) => item.path !== path));
    textareaRef.current?.focus();
  };

  const focusTextarea = () => {
    textareaRef.current?.focus();
  };

  const canSend = (!disabled && (value.trim().length > 0 || selectedPaths.length > 0));

  return (
    <>
      <div
        className="cursor-text rounded-[24px] border border-border/70 bg-background/92 shadow-[0_12px_38px_-30px_rgba(0,0,0,0.45)] backdrop-blur-xl transition-[border-color,box-shadow,background-color] duration-200 focus-within:border-ring/45 focus-within:shadow-[0_16px_44px_-34px_rgba(0,0,0,0.5)]"
        onClick={focusTextarea}
      >
        {selectedPaths.length > 0 && (
          <div className="flex flex-wrap gap-1.5 px-2.5 pt-2.5">
            {selectedPaths.map(({ path, type }) => {
              const label = path.split('/').filter(Boolean).pop() || path;
              const Icon = type === 'file' ? FileIcon : Folder;

              return (
                <div
                  key={path}
                  title={path}
                  className="inline-flex max-w-full items-center gap-1.5 rounded-full border border-border/60 bg-accent px-2.5 py-1 text-[12px] text-accent-foreground transition-colors hover:bg-accent/85"
                >
                  <Icon className="h-3.5 w-3.5 shrink-0" />
                  <span className="max-w-40 truncate">{label}</span>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      removeSelectedPath(path);
                    }}
                    className="rounded-full text-accent-foreground/70 transition-colors hover:text-accent-foreground"
                    aria-label={`Remove ${label}`}
                  >
                    <X className="h-3 w-3" />
                  </button>
                </div>
              );
            })}
          </div>
        )}

        <div className="flex items-end gap-1.5 px-2.5 py-2.5">
          <Button
            size="icon-sm"
            variant="ghost"
            onClick={(e) => { e.stopPropagation(); setBrowserOpen(true); }}
            disabled={disabled}
            className="mb-0.5 shrink-0 rounded-full text-muted-foreground transition-transform duration-200 active:scale-90"
            title="Browse files"
          >
            <FolderOpen className="h-3.5 w-3.5" />
          </Button>
          <textarea
            ref={textareaRef}
            rows={1}
            value={value}
            onChange={(e) => setValue(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder={lockedPlaceholder ?? "Describe your ML task or point to a dataset..."}
            disabled={disabled}
            className="min-h-[28px] flex-1 resize-none bg-transparent py-1 text-[14px] leading-6 text-foreground outline-none placeholder:text-muted-foreground/65 disabled:opacity-50"
            onClick={(e) => e.stopPropagation()}
          />
          {isStreaming ? (
            <Button
              size="icon-sm"
              variant="destructive"
              onClick={(e) => { e.stopPropagation(); onStop?.(); }}
              className="mb-0.5 shrink-0 rounded-full transition-transform duration-200 active:scale-90"
              title="Stop generating"
            >
              <Square className="h-3.5 w-3.5 fill-current" />
            </Button>
          ) : (
            <Button
              size="icon-sm"
              onClick={(e) => { e.stopPropagation(); handleSend(); }}
              disabled={!canSend}
              className="mb-0.5 shrink-0 rounded-full transition-transform duration-200 active:scale-90"
              title="Send message"
            >
              <Send className="h-3.5 w-3.5" />
            </Button>
          )}
        </div>
      </div>
      <PathBrowser
        open={browserOpen}
        onOpenChange={setBrowserOpen}
        onSelect={handlePathSelect}
      />
    </>
  );
}
