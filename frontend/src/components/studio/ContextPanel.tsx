import { motion, AnimatePresence } from 'framer-motion';
import { ScrollArea } from '@/components/ui/scroll-area';
import { SpecSection } from './SpecSection';
import { RunsSection } from './RunsSection';
import { DecisionsSection } from './DecisionsSection';
import { ActivitySection } from './ActivitySection';
import { ConsoleSection } from './ConsoleSection';
import { FilesSection } from './FilesSection';
import { SettingsSection } from './SettingsSection';

export type ContextTab = 'spec' | 'runs' | 'decisions' | 'activity' | 'console' | 'files' | 'settings';

interface ContextPanelProps {
  activeTab: ContextTab;
  onTabChange: (tab: ContextTab) => void;
}

const TABS: { id: ContextTab; label: string }[] = [
  { id: 'spec', label: 'Specs' },
  { id: 'runs', label: 'Runs' },
  { id: 'decisions', label: 'Decisions' },
  { id: 'activity', label: 'Activity' },
  { id: 'console', label: 'Console' },
  { id: 'files', label: 'Files' },
  { id: 'settings', label: 'Settings' },
];

export function ContextPanel({ activeTab, onTabChange }: ContextPanelProps) {
  return (
    <div className="flex h-full w-full flex-col bg-surface/25 dark:bg-muted/45">
      <div className="shrink-0 px-2.5 pb-1 pt-2.5">
        <div className="grid grid-cols-4 gap-1 p-1">
          {TABS.map((tab) => (
            <button
              key={tab.id}
              onClick={() => onTabChange(tab.id)}
              className={`relative min-w-0 rounded-[14px] px-1.5 py-1.5 text-[11.5px] font-medium transition-colors duration-150 text-center ${
                activeTab === tab.id
                  ? 'text-foreground'
                  : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              {activeTab === tab.id && (
                <motion.span
                  layoutId="context-tab-indicator"
                  className="absolute inset-0 rounded-[14px] border border-border/60 bg-background/95 dark:bg-black"
                  transition={{ duration: 0.2, ease: [0.4, 0, 0.2, 1] }}
                />
              )}
              <span className="relative z-10 block truncate">{tab.label}</span>
            </button>
          ))}
        </div>
      </div>

      <div className="flex-1 min-h-0 overflow-hidden">
        <ScrollArea className="h-full">
          <AnimatePresence mode="wait">
            <motion.div
              key={activeTab}
              initial={{ opacity: 0, y: 4 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              transition={{ duration: 0.15 }}
              className="px-3.5 pb-3.5 pt-2"
            >
              {activeTab === 'spec' && <SpecSection />}
              {activeTab === 'runs' && <RunsSection />}
              {activeTab === 'decisions' && <DecisionsSection />}
              {activeTab === 'activity' && <ActivitySection />}
              {activeTab === 'console' && <ConsoleSection />}
              {activeTab === 'files' && <FilesSection />}
              {activeTab === 'settings' && <SettingsSection />}
            </motion.div>
          </AnimatePresence>
        </ScrollArea>
      </div>
    </div>
  );
}
