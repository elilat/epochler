import { motion } from 'framer-motion';
import { User } from 'lucide-react';
import type { Message } from '@/stores/chat';
import { useChat } from '@/stores/chat';
import { ChatMarkdown } from './ChatMarkdown';
import { InlineDecisionCard } from './InlineDecisionCard';
import darkIcon from '@/assets/epochler-logo-icon-dark-mode.png';
import lightIcon from '@/assets/epochler-logo-icon-light-mode.png';

interface ChatMessageProps {
  message: Message;
  index?: number;
}

export function ChatMessage({ message, index = 0 }: ChatMessageProps) {
  const isUser = message.role === 'user';
  const decisions = useChat((s) => s.decisions);
  const decisionIds = Array.isArray(message.metadata?.decision_ids)
    ? (message.metadata?.decision_ids as string[])
    : [];
  const attachedDecisions = decisionIds
    .map((decisionId) => decisions.find((decision) => decision.id === decisionId))
    .filter((decision): decision is (typeof decisions)[number] => !!decision);
  return (
    <motion.div
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.2, delay: Math.min(index * 0.03, 0.15), ease: 'easeOut' }}
      className={`flex w-full px-3.5 py-3 sm:px-5 ${isUser ? 'justify-end' : 'justify-start'}`}
    >
      <div className={`flex max-w-[min(90%,44rem)] gap-2 ${isUser ? 'flex-row-reverse' : 'flex-row'}`}>
        <div className="mt-px flex h-5 w-5 shrink-0 items-center justify-center text-foreground">
          {isUser ? (
            <User className="h-4 w-4" />
          ) : (
            <>
              <img src={lightIcon} alt="" className="block h-5 w-5 object-contain dark:hidden" />
              <img src={darkIcon} alt="" className="hidden h-5 w-5 object-contain dark:block" />
            </>
          )}
        </div>
        <div className="min-w-0 flex-1 space-y-2.5">
          <div className={`text-[14px] leading-5 text-foreground ${
            isUser
              ? 'rounded-[11px] rounded-tr-md border border-zinc-300/80 bg-zinc-200 px-3.5 py-2.5 dark:border-white/12 dark:bg-zinc-700'
              : 'px-1'
          }`}>
            {isUser ? (
              <p className="whitespace-pre-wrap">{message.content}</p>
            ) : (
              <ChatMarkdown content={message.content} />
            )}
          </div>
          {!isUser && attachedDecisions.length ? (
            <div className="space-y-2.5">
              {attachedDecisions.map((decision) => (
                <InlineDecisionCard key={decision.id} decision={decision} />
              ))}
            </div>
          ) : null}
        </div>
      </div>
    </motion.div>
  );
}
