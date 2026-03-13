import { useChat } from '@/stores/chat';

const PROMPTS: Record<string, string[]> = {
  draft: [],
  needs_input: ['What do you need from me?'],
  ready_to_preprocess: ['Review the full spec', 'Explain what preprocessing will do'],
  ready_to_train: ['Summarize the pipeline plan'],
  ready_to_run: ['Summarize the pipeline plan'],
  running: ['What\'s the current progress?', 'How is training going?'],
  paused: ['Why was this paused?', 'Should we continue?'],
  reviewing_results: ['Summarize the results', 'What should we try next?'],
  completed: ['Generate a final report', 'What were the key findings?'],
  failed: ['What went wrong?', 'How can we fix this?'],
  stopped: ['What happened so far?', 'Should we restart?'],
};

interface QuickPromptsProps {
  onSend: (text: string) => void;
}

export function QuickPrompts({ onSend }: QuickPromptsProps) {
  const conversationState = useChat((s) => s.conversationState);
  const messages = useChat((s) => s.messages);

  const chips = PROMPTS[conversationState] ?? [];

  if (chips.length === 0 && conversationState === 'draft' && messages.length > 0) {
    return (
      <div className="flex items-center justify-end gap-2 px-4 pb-1">
        <button
          onClick={() => onSend('Summarize what we\'ve discussed')}
          className="rounded-full border border-border/50 bg-muted/50 px-3 py-1 text-[11px] text-muted-foreground transition-colors duration-150 hover:bg-muted/70 hover:text-foreground"
        >
          Summarize what we've discussed
        </button>
      </div>
    );
  }

  if (chips.length === 0) return null;

  return (
    <div className="flex flex-wrap items-center justify-end gap-2 px-4 pb-1">
      {chips.map((text) => (
        <button
          key={text}
          onClick={() => onSend(text)}
          className="rounded-full border border-border/50 bg-muted/50 px-3 py-1 text-[11px] text-muted-foreground transition-colors duration-150 hover:bg-muted/70 hover:text-foreground"
        >
          {text}
        </button>
      ))}
    </div>
  );
}
