import { useEffect, useState, useMemo } from 'react';
import {
  Plus, Trash2, FolderKanban, Settings,
  PanelLeftClose, PanelLeftOpen, Loader2,
  Moon, Sun, Pin,
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { useChat, type ConversationSummary } from '@/stores/chat';
import { DeleteProjectDialog } from './DeleteProjectDialog';
import darkIcon from '@/assets/epochler-logo-icon-dark-mode.png';
import lightIcon from '@/assets/epochler-logo-icon-light-mode.png';
import darkText from '@/assets/epochler-logo-text-dark-mode.png';
import lightText from '@/assets/epochler-logo-text-light-mode.png';

const COLLAPSE_KEY = 'epochler-sidebar-collapsed';
const PINNED_KEY = 'epochler-pinned-projects';
const ICON_W = 'w-9';
const COLLAPSED_W = 44;
const EXPANDED_W = 232;

interface SidebarProps {
  onCreateProject: () => void;
  onOpenDefaults: () => void;
}

function formatCreatedAt(iso: string) {
  try {
    return new Date(iso).toLocaleString(undefined, {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
      hour: 'numeric',
      minute: '2-digit',
      hour12: true,
    });
  } catch {
    return iso;
  }
}

function IconCol({ children, className = '' }: { children: React.ReactNode; className?: string }) {
  return (
    <span className={`${ICON_W} shrink-0 flex items-center justify-center ${className}`}>
      {children}
    </span>
  );
}

function useTheme() {
  const [dark, setDark] = useState(() => {
    if (typeof window === 'undefined') return false;
    return localStorage.getItem('theme') === 'dark' ||
      (!localStorage.getItem('theme') && window.matchMedia('(prefers-color-scheme: dark)').matches);
  });
  useEffect(() => {
    document.documentElement.classList.toggle('dark', dark);
    localStorage.setItem('theme', dark ? 'dark' : 'light');
  }, [dark]);
  return { dark, toggle: () => setDark((d) => !d) };
}

function usePinnedProjects() {
  const [pinned, setPinned] = useState<Set<string>>(() => {
    try {
      const stored = localStorage.getItem(PINNED_KEY);
      return stored ? new Set(JSON.parse(stored) as string[]) : new Set();
    } catch {
      return new Set();
    }
  });

  const toggle = (id: string) => {
    setPinned((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      localStorage.setItem(PINNED_KEY, JSON.stringify([...next]));
      return next;
    });
  };

  return { pinned, toggle };
}

function ProjectTooltipContent({ conv }: { conv: ConversationSummary }) {
  return (
    <div className="max-w-[240px] space-y-0.5">
      <p className="text-[12px] font-semibold leading-snug">{conv.title}</p>
      {conv.subtitle && (
        <p className="text-[11px] text-muted-foreground italic leading-snug">{conv.subtitle}</p>
      )}
      <p className="text-[10px] text-muted-foreground/70">{formatCreatedAt(conv.created_at)}</p>
    </div>
  );
}

export function Sidebar({ onCreateProject, onOpenDefaults }: SidebarProps) {
  const conversations = useChat((s) => s.conversations);
  const activeId = useChat((s) => s.activeConversationId);
  const loadConversations = useChat((s) => s.loadConversations);
  const selectConversation = useChat((s) => s.selectConversation);
  const deleteConversation = useChat((s) => s.deleteConversation);
  const theme = useTheme();
  const { pinned, toggle: togglePin } = usePinnedProjects();

  const [collapsed, setCollapsed] = useState(() => localStorage.getItem(COLLAPSE_KEY) === 'true');
  const [logoHovered, setLogoHovered] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<ConversationSummary | null>(null);
  const [collapsedTooltipsReady, setCollapsedTooltipsReady] = useState(() => localStorage.getItem(COLLAPSE_KEY) === 'true');
  const [sidebarTransitioning, setSidebarTransitioning] = useState(false);
  const [activeTooltipId, setActiveTooltipId] = useState<string | null>(null);
  const [tooltipEpoch, setTooltipEpoch] = useState(0);

  useEffect(() => { loadConversations(); }, [loadConversations]);

  useEffect(() => {
    setActiveTooltipId(null);
    setTooltipEpoch((value) => value + 1);
    setSidebarTransitioning(true);
    setCollapsedTooltipsReady(false);
    const timeout = window.setTimeout(() => {
      setSidebarTransitioning(false);
      if (collapsed) {
        setCollapsedTooltipsReady(true);
      }
    }, 220);
    return () => window.clearTimeout(timeout);
  }, [collapsed]);

  const toggleCollapse = () => {
    const next = !collapsed;
    setActiveTooltipId(null);
    setTooltipEpoch((value) => value + 1);
    setCollapsedTooltipsReady(false);
    setSidebarTransitioning(true);
    setCollapsed(next);
    localStorage.setItem(COLLAPSE_KEY, String(next));
  };

  const goHome = () => {
    selectConversation(null);
    window.history.pushState(null, '', '/');
    window.dispatchEvent(new PopStateEvent('popstate'));
  };

  const { pinnedList, unpinnedList } = useMemo(() => {
    const pinnedArr: ConversationSummary[] = [];
    const unpinnedArr: ConversationSummary[] = [];
    for (const conv of conversations) {
      if (pinned.has(conv.id)) pinnedArr.push(conv);
      else unpinnedArr.push(conv);
    }
    return { pinnedList: pinnedArr, unpinnedList: unpinnedArr };
  }, [conversations, pinned]);

  const tooltipsEnabled = collapsed && collapsedTooltipsReady && !sidebarTransitioning;

  const renderProject = (conv: ConversationSummary) => {
    const isRunning = conv.state === 'running';
    const isActive = activeId === conv.id;
    const isPinned = pinned.has(conv.id);
    const tooltipId = `project-${conv.id}`;

    return (
      <motion.div
        key={conv.id}
        className="px-1 py-0.5"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: 0.15 }}
      >
        <Tooltip
          key={`${tooltipEpoch}-${tooltipId}`}
          open={tooltipsEnabled && activeTooltipId === tooltipId}
          onOpenChange={(open) => {
            setActiveTooltipId((current) => (
              open && tooltipsEnabled ? tooltipId : current === tooltipId ? null : current
            ));
          }}
        >
          <TooltipTrigger
            onClick={() => selectConversation(conv.id)}
            className={`group flex w-full min-w-0 items-center overflow-hidden rounded-[14px] transition-[background-color,color] duration-150 ${
              isActive
                ? 'bg-background/85 text-foreground'
                : 'text-muted-foreground hover:bg-background/55 hover:text-foreground'
            }`}
          >
            <IconCol className="py-[7px]">
              {isRunning ? (
                <Loader2 className="h-4 w-4 animate-spin text-blue-500" />
              ) : (
                <FolderKanban className="h-4 w-4" />
              )}
            </IconCol>
            <div className={`min-w-0 flex-1 py-1.5 pr-1 text-left transition-opacity duration-150 ${collapsed ? 'opacity-0' : 'opacity-100'}`}>
              <div className="flex items-center gap-1">
                <span className="truncate text-[13px] font-medium">{conv.title}</span>
                {isRunning && <Loader2 className="h-3 w-3 shrink-0 animate-spin text-blue-500" />}
              </div>
            </div>
            {!collapsed && (
              <div className="mr-1.5 flex shrink-0 items-center gap-1 opacity-0 transition-opacity duration-150 group-hover:opacity-100">
                <Pin
                  className={`h-3 w-3 cursor-pointer transition-colors ${isPinned ? 'fill-primary text-primary' : 'text-muted-foreground/50 hover:text-foreground'}`}
                  onClick={(e) => {
                    e.stopPropagation();
                    togglePin(conv.id);
                  }}
                />
                <Trash2
                  className="h-3 w-3 cursor-pointer text-muted-foreground/50 transition-colors hover:text-destructive"
                  onClick={(e) => {
                    e.stopPropagation();
                    setDeleteTarget(conv);
                  }}
                />
              </div>
            )}
          </TooltipTrigger>
          {tooltipsEnabled && <TooltipContent side="right" className="p-2">
            <ProjectTooltipContent conv={conv} />
          </TooltipContent>}
        </Tooltip>
      </motion.div>
    );
  };

  return (
    <>
    <motion.div
      className="flex h-full min-h-0 shrink-0 flex-col border-r border-sidebar-border/80 bg-sidebar/95"
      animate={{ width: collapsed ? COLLAPSED_W : EXPANDED_W }}
      transition={{ duration: 0.2, ease: [0.4, 0, 0.2, 1] }}
      style={{ overflow: 'hidden' }}
    >
      {/* Header: Logo row */}
      <div className="flex min-h-[52px] items-center shrink-0 px-1">
        {collapsed ? (
          <Tooltip
            key={`${tooltipEpoch}-expand`}
            open={tooltipsEnabled && activeTooltipId === 'expand'}
            onOpenChange={(open) => {
              setActiveTooltipId((current) => (
                open && tooltipsEnabled ? 'expand' : current === 'expand' ? null : current
              ));
            }}
          >
            <TooltipTrigger
              onClick={toggleCollapse}
              onMouseEnter={() => setLogoHovered(true)}
              onMouseLeave={() => setLogoHovered(false)}
              className={`${ICON_W} shrink-0 h-9 flex items-center justify-center rounded-[14px] transition-colors duration-150 hover:bg-background/45`}
            >
              <AnimatePresence mode="wait" initial={false}>
                {logoHovered ? (
                  <motion.div
                    key="expand"
                    initial={{ opacity: 0, scale: 0.8 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.8 }}
                    transition={{ duration: 0.12 }}
                  >
                    <PanelLeftOpen className="h-5 w-5 text-muted-foreground" />
                  </motion.div>
                ) : (
                  <motion.div
                    key="logo"
                    initial={{ opacity: 0, scale: 0.8 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.8 }}
                    transition={{ duration: 0.12 }}
                  >
                    <img src={lightIcon} alt="" className="block h-7 w-7 object-contain dark:hidden" />
                    <img src={darkIcon} alt="" className="hidden h-7 w-7 object-contain dark:block" />
                  </motion.div>
                )}
              </AnimatePresence>
            </TooltipTrigger>
            {tooltipsEnabled && <TooltipContent side="right">Expand sidebar</TooltipContent>}
          </Tooltip>
        ) : (
          <>
            <button
              onClick={goHome}
              className={`${ICON_W} shrink-0 h-9 flex items-center justify-center rounded-[14px] transition-opacity hover:opacity-80`}
              aria-label="Go to Epochler home"
            >
              <img src={lightIcon} alt="" className="block h-7 w-7 object-contain dark:hidden" />
              <img src={darkIcon} alt="" className="hidden h-7 w-7 object-contain dark:block" />
            </button>
            <button onClick={goHome} className="flex min-w-0 items-center transition-opacity hover:opacity-80">
              <img src={lightText} alt="Epochler" className="block h-7 w-auto object-contain dark:hidden" />
              <img src={darkText} alt="Epochler" className="hidden h-7 w-auto object-contain dark:block" />
            </button>
            <div className="flex-1" />
            <button
              onClick={toggleCollapse}
              className="mr-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-[14px] text-muted-foreground transition-colors duration-150 hover:bg-background/45 hover:text-foreground"
            >
              <PanelLeftClose className="h-4 w-4" />
            </button>
          </>
        )}
      </div>

      {/* New Project */}
      <div className="px-1 py-0.5">
        <Tooltip
          key={`${tooltipEpoch}-new-project`}
          open={tooltipsEnabled && activeTooltipId === 'new-project'}
          onOpenChange={(open) => {
            setActiveTooltipId((current) => (
              open && tooltipsEnabled ? 'new-project' : current === 'new-project' ? null : current
            ));
          }}
        >
          <TooltipTrigger
            onClick={onCreateProject}
            className="flex h-9 w-full min-w-0 items-center overflow-hidden rounded-full text-muted-foreground transition-colors duration-150 hover:bg-background/45 hover:text-foreground"
          >
            <IconCol>
              <Plus className="h-4 w-4" />
            </IconCol>
            <div className={`min-w-0 flex-1 py-1.5 pr-1 text-left transition-opacity duration-150 ${collapsed ? 'opacity-0' : 'opacity-100'}`}>
              <span className="whitespace-nowrap text-[13px] font-medium">New Project</span>
            </div>
          </TooltipTrigger>
          {tooltipsEnabled && <TooltipContent side="right">New Project</TooltipContent>}
        </Tooltip>
      </div>

      {/* Project List */}
      <ScrollArea className="scrollbar-hidden mt-3 flex-1 min-h-0 overflow-hidden">
        <div className="pb-2">
          {pinnedList.length > 0 && (
            <>
              <AnimatePresence>
                {pinnedList.map(renderProject)}
              </AnimatePresence>
              {unpinnedList.length > 0 && (
                <div className="mx-4 my-3 border-t border-border/45" />
              )}
            </>
          )}
          <AnimatePresence>
            {unpinnedList.map(renderProject)}
          </AnimatePresence>
        </div>
      </ScrollArea>

      {/* Footer */}
      <div className="shrink-0 border-t border-border/60 px-0 pt-2.5 pb-2.5">
        <div className="px-1">
          <Tooltip
            key={`${tooltipEpoch}-settings`}
            open={tooltipsEnabled && activeTooltipId === 'settings'}
            onOpenChange={(open) => {
              setActiveTooltipId((current) => (
                open && tooltipsEnabled ? 'settings' : current === 'settings' ? null : current
              ));
            }}
          >
            <TooltipTrigger
              onClick={onOpenDefaults}
              className="flex h-9 w-full min-w-0 items-center overflow-hidden rounded-full text-muted-foreground transition-colors duration-150 hover:bg-background/45 hover:text-foreground"
            >
              <IconCol>
                <Settings className="h-3.5 w-3.5" />
              </IconCol>
              <div className={`min-w-0 flex-1 py-1.5 pr-1 text-left transition-opacity duration-150 ${collapsed ? 'opacity-0' : 'opacity-100'}`}>
                <span className="whitespace-nowrap text-[12px]">Settings</span>
              </div>
            </TooltipTrigger>
            {tooltipsEnabled && <TooltipContent side="right">Settings</TooltipContent>}
          </Tooltip>
        </div>
        <div className="mt-1 px-1">
          <Tooltip
            key={`${tooltipEpoch}-theme`}
            open={tooltipsEnabled && activeTooltipId === 'theme'}
            onOpenChange={(open) => {
              setActiveTooltipId((current) => (
                open && tooltipsEnabled ? 'theme' : current === 'theme' ? null : current
              ));
            }}
          >
            <TooltipTrigger
              onClick={theme.toggle}
              className="flex h-9 w-full min-w-0 items-center overflow-hidden rounded-full text-muted-foreground transition-colors duration-150 hover:bg-background/45 hover:text-foreground"
            >
              <IconCol>
                {theme.dark ? <Sun className="h-3.5 w-3.5" /> : <Moon className="h-3.5 w-3.5" />}
              </IconCol>
              <div className={`min-w-0 flex-1 py-1.5 pr-1 text-left transition-opacity duration-150 ${collapsed ? 'opacity-0' : 'opacity-100'}`}>
                <span className="whitespace-nowrap text-[12px]">
                  {theme.dark ? 'Light mode' : 'Dark mode'}
                </span>
              </div>
            </TooltipTrigger>
            {tooltipsEnabled && <TooltipContent side="right">{theme.dark ? 'Dark mode' : 'Light mode'}</TooltipContent>}
          </Tooltip>
        </div>
      </div>
    </motion.div>

    <DeleteProjectDialog
      open={deleteTarget !== null}
      onOpenChange={(open) => { if (!open) setDeleteTarget(null); }}
      projectTitle={deleteTarget?.title ?? ''}
      onConfirm={async (deleteFiles) => {
        if (deleteTarget) {
          await deleteConversation(deleteTarget.id, deleteFiles);
          setDeleteTarget(null);
        }
      }}
    />
    </>
  );
}
