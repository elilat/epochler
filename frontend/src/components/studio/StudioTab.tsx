import { useEffect, useMemo, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useChat } from '@/stores/chat';
import { useExperiments } from '@/stores/experiments';
import { ContextPanel, type ContextTab } from './ContextPanel';
import { ChatPane } from '@/components/chat/ChatPane';

interface StudioTabProps {
  onSend: (content: string) => void;
  panelOpen: boolean;
  onTogglePanel: () => void;
}

function getAutoContextTab(conversationState: string, currentPhase: string | null): ContextTab {
  if (conversationState === 'running' || conversationState === 'paused') {
    return 'runs';
  }
  if (currentPhase === 'analysis' || conversationState === 'completed' || conversationState === 'reviewing_results') {
    return 'files';
  }
  return 'spec';
}

export function StudioTab({ onSend, panelOpen, onTogglePanel }: StudioTabProps) {
  const [contextTab, setContextTab] = useState<ContextTab>('spec');
  const [userOverrideActive, setUserOverrideActive] = useState(false);

  const activeConversationId = useChat((s) => s.activeConversationId);
  const conversationState = useChat((s) => s.conversationState);
  const currentPhase = useExperiments((s) => s.currentPhase);

  const autoContextTab = useMemo<ContextTab>(
    () => getAutoContextTab(conversationState, currentPhase),
    [conversationState, currentPhase],
  );

  useEffect(() => {
    setUserOverrideActive(false);
  }, [activeConversationId]);

  const activeContextTab = userOverrideActive
    ? contextTab
    : autoContextTab;

  const handleTabChange = (tab: ContextTab) => {
    setContextTab(tab);
    setUserOverrideActive(true);
  };

  return (
    <div className="flex h-full min-h-0 bg-background">
      <div className="flex flex-1 flex-col min-w-0 min-h-0">
        <ChatPane onSend={onSend} panelOpen={panelOpen} onTogglePanel={onTogglePanel} />
      </div>

      <AnimatePresence initial={false}>
        {panelOpen && (
          <motion.div
            className="h-full shrink-0 p-3 pl-2.5"
            initial={{ width: 0, opacity: 0 }}
            animate={{ width: 416, opacity: 1 }}
            exit={{ width: 0, opacity: 0 }}
            transition={{ duration: 0.22, ease: [0.4, 0, 0.2, 1] }}
          >
            <div className="h-full overflow-hidden rounded-[18px] border border-border/60 bg-surface/55">
              <ContextPanel activeTab={activeContextTab} onTabChange={handleTabChange} />
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
