import { useEffect, useMemo, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Button } from '@/components/ui/button';
import { useChat } from '@/stores/chat';
import { useWsSend } from '@/hooks/useWsSend';
import { ChatMessage } from './ChatMessage';
import { StreamingMessage } from './StreamingMessage';
import { ChatInput } from './ChatInput';
import { MissionControl } from '@/components/studio/MissionControl';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { Bot, Play, Sparkles, PanelRightClose, PanelRightOpen } from 'lucide-react';
import { QuickPrompts } from '@/components/studio/QuickPrompts';

const PLACEHOLDERS: Record<string, string> = {
  draft: 'Describe your ML task or point to a dataset...',
  needs_input: 'Answer to continue...',
  ready_to_preprocess: 'Chat or tap Start to begin preprocessing...',
  ready_to_train: 'Chat or tap Start to begin training...',
  running: 'Ask about current progress...',
  paused: 'Pipeline paused. Ask for status or resume...',
  reviewing_results: 'Discuss results or next steps...',
  completed: 'Pipeline complete. Ask about results...',
  failed: 'Discuss what went wrong or tap Retry...',
  stopped: 'Pipeline stopped. Discuss next steps...',
};

interface ChatPaneProps {
  onSend: (content: string) => void;
  panelOpen?: boolean;
  onTogglePanel?: () => void;
}

export function ChatPane({ onSend, panelOpen, onTogglePanel }: ChatPaneProps) {
  const messages = useChat((s) => s.messages);
  const isStreaming = useChat((s) => s.isStreaming);
  const streamingContent = useChat((s) => s.streamingContent);
  const activeId = useChat((s) => s.activeConversationId);
  const conversationState = useChat((s) => s.conversationState);
  const readiness = useChat((s) => s.readiness);
  const conversations = useChat((s) => s.conversations);
  const bottomRef = useRef<HTMLDivElement>(null);
  const scrollRegionRef = useRef<HTMLDivElement>(null);
  const composerRef = useRef<HTMLDivElement>(null);
  const shouldAutoScrollRef = useRef(true);
  const send = useWsSend();
  const [composerHeight, setComposerHeight] = useState(120);

  const conv = useMemo(
    () => conversations.find((c) => c.id === activeId),
    [conversations, activeId],
  );

  const placeholder = useMemo(() => {
    if (messages.length === 0) return PLACEHOLDERS.draft;
    return PLACEHOLDERS[conversationState] ?? 'Message the agent...';
  }, [conversationState, messages.length]);

  useEffect(() => {
    if (!composerRef.current || typeof ResizeObserver === 'undefined') return;

    const updateHeight = () => {
      setComposerHeight(composerRef.current?.getBoundingClientRect().height ?? 120);
    };

    updateHeight();
    const observer = new ResizeObserver(updateHeight);
    observer.observe(composerRef.current);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const viewport = scrollRegionRef.current?.querySelector<HTMLElement>('[data-slot="scroll-area-viewport"]');
    if (!viewport) return;

    const handleScroll = () => {
      const distanceFromBottom = viewport.scrollHeight - viewport.scrollTop - viewport.clientHeight;
      shouldAutoScrollRef.current = distanceFromBottom < 96;
    };

    handleScroll();
    viewport.addEventListener('scroll', handleScroll, { passive: true });
    return () => viewport.removeEventListener('scroll', handleScroll);
  }, []);

  useEffect(() => {
    if (!shouldAutoScrollRef.current) return;
    bottomRef.current?.scrollIntoView({ behavior: streamingContent ? 'auto' : 'smooth' });
  }, [messages.length, streamingContent]);

  useEffect(() => {
    shouldAutoScrollRef.current = true;
  }, [activeId]);

  const handleStartDiscovery = () => {
    if (!activeId) return;
    send({ type: 'start_discovery', conversation_id: activeId });
  };

  if (!activeId) {
    return (
      <div className="flex flex-1 flex-col items-center justify-center text-muted-foreground space-y-3">
        <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-accent/60">
          <Bot className="h-6 w-6" />
        </div>
        <div className="text-center space-y-0.5">
          <p className="text-base font-medium text-foreground">Welcome to Epochler</p>
          <p className="text-[13px]">Create a project to begin.</p>
        </div>
      </div>
    );
  }

  const isEmpty = messages.length === 0 && !isStreaming;

  return (
    <div className="relative flex flex-1 min-h-0 flex-col overflow-hidden bg-background">
      <div className="sticky top-0 z-30 shrink-0">
        <div className="pointer-events-none absolute inset-x-0 top-0 h-28 bg-gradient-to-b from-background via-background/96 to-transparent" />
        <div className="relative mx-auto flex w-full max-w-[50rem] items-start gap-2.5 px-3.5 pb-3.5 pt-[18px] sm:px-5">
          <div className="min-w-0 flex-1 space-y-2">
            <div className="min-w-0 space-y-1">
              <h1 className="truncate text-[18px] font-semibold tracking-[-0.01em] text-foreground">
                {conv?.title ?? 'Untitled Project'}
              </h1>
              {conv?.subtitle && (
                <p className="truncate text-[13px] text-muted-foreground/90">
                  {conv.subtitle}
                </p>
              )}
            </div>
            <MissionControl />
          </div>
          {onTogglePanel && (
            <Tooltip>
              <TooltipTrigger
                onClick={onTogglePanel}
                className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-[14px] text-muted-foreground border-border/70 border transition-colors duration-150 hover:bg-background/45 hover:text-foreground"
              >
                {panelOpen ? <PanelRightClose className="h-4 w-4" /> : <PanelRightOpen className="h-4 w-4" />}
              </TooltipTrigger>
              <TooltipContent side="left">
                {panelOpen ? 'Hide right sidebar' : 'Show right sidebar'}
              </TooltipContent>
            </Tooltip>
          )}
        </div>
      </div>

      <div ref={scrollRegionRef} className="flex-1 min-h-0">
        <ScrollArea className="h-full scrollbar-visible">
          <div
            className="mx-auto flex min-h-full w-full max-w-[50rem] flex-col px-3.5 sm:px-5"
            style={{ paddingBottom: composerHeight + 24 }}
          >
            <div className="pt-2" />
          {isEmpty ? (
            <div className="flex flex-1 flex-col items-center justify-center px-4 py-24 text-center">
              <div className="flex h-16 w-16 items-center justify-center rounded-[0.7rem] border border-border/70 bg-accent/45 shadow-sm">
                <Bot className="h-7 w-7 text-accent-foreground/90" />
              </div>
              <div className="mt-6 space-y-2">
                <p className="text-[17px] font-semibold tracking-[-0.01em] text-foreground">
                  Ready to build an ML pipeline
                </p>
                <p className="mx-auto max-w-md text-[13px] leading-6 text-muted-foreground">
                  Let the agent explore your workspace and propose decisions, or describe your task below.
                </p>
              </div>
              <Button onClick={handleStartDiscovery} className="mt-6 gap-2 rounded-full px-4" size="lg">
                <Sparkles className="h-4 w-4" />
                Start Discovery
              </Button>
            </div>
          ) : (
            <>
              {messages.map((msg, i) => (
                <ChatMessage key={msg.id} message={msg} index={i} />
              ))}
              {isStreaming && <StreamingMessage content={streamingContent} />}
            </>
          )}
            <div ref={bottomRef} className="h-8 shrink-0" />
          </div>
        </ScrollArea>
      </div>

      <div className="pointer-events-none absolute inset-x-0 bottom-0 z-20 h-36 bg-gradient-to-t from-background via-background/96 to-transparent" />
      <div ref={composerRef} className="pointer-events-none absolute inset-x-0 bottom-0 z-30 px-3.5 pb-4 sm:px-5">
        <div className="mx-auto w-full max-w-[50rem]">
          {!isStreaming && readiness?.can_run_preprocessing && !readiness?.can_run_training && (
            <div className="pointer-events-auto flex justify-center pb-5">
              <motion.div
                animate={{ y: [0, -4, 0] }}
                transition={{ duration: 2, repeat: Infinity, ease: 'easeInOut' }}
              >
                <Button
                  size="sm"
                  className="gap-2 rounded-full border border-emerald-500/25 bg-emerald-300/50 px-5 py-5 text-[13px] font-medium text-emerald-700 shadow-sm hover:bg-emerald-300/100 dark:text-emerald-300 dark:bg-emerald-300/50 dark:hover:bg-black"
                  variant="ghost"
                  onClick={() => {
                    if (activeId) send({ type: 'run_control', conversation_id: activeId, action: 'start' });
                  }}
                >
                  <Play className="h-3 w-3 fill-current" />
                  Start Preprocessing
                </Button>
              </motion.div>
            </div>
          )}
          {!isStreaming && !(readiness?.can_run_preprocessing && !readiness?.can_run_training) && (
            <div className="pointer-events-auto pb-2">
              <QuickPrompts onSend={onSend} />
            </div>
          )}
          <div className="pointer-events-auto">
            <ChatInput
              onSend={onSend}
              onStop={() => {
                if (activeId) send({ type: 'stop_generation', conversation_id: activeId });
              }}
              disabled={isStreaming}
              isStreaming={isStreaming}
              lockedPlaceholder={placeholder}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
