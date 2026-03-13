import { useState, useEffect, useCallback, useRef } from 'react';
import { FolderKanban, X } from 'lucide-react';
import { useAuth } from '@/stores/auth';
import { useChat } from '@/stores/chat';
import { useExperiments } from '@/stores/experiments';
import { useToasts } from '@/stores/toasts';
import { useWebSocket } from '@/hooks/useWebSocket';
import { WsSendProvider } from '@/hooks/useWsSend';
import { TooltipProvider } from '@/components/ui/tooltip';
import { Sidebar } from '@/components/layout/Sidebar';
import { LoginScreen } from '@/components/layout/LoginScreen';
import { ProjectCreateDialog } from '@/components/layout/ProjectCreateDialog';
import { StudioTab } from '@/components/studio/StudioTab';
import { SettingsPanel } from '@/components/settings/SettingsPanel';

const PANEL_KEY = 'epochler-context-panel-open';

function parseRoute(): { conversationId: string | null } {
  const parts = window.location.pathname.split('/').filter(Boolean);
  if (parts[0] === 'c' && parts[1]) {
    return { conversationId: parts[1] };
  }
  return { conversationId: null };
}

function buildPath(conversationId: string | null): string {
  if (conversationId) {
    return `/c/${conversationId}`;
  }
  return '/';
}

function Toasts() {
  const toasts = useToasts((s) => s.toasts);
  const dismiss = useToasts((s) => s.dismissToast);

  if (toasts.length === 0) return null;

  return (
    <div className="fixed bottom-4 right-4 z-[200] flex max-w-sm flex-col gap-2">
      {toasts.map((t) => (
        <div
          key={t.id}
          className={`flex items-center gap-2 rounded-full border px-3.5 py-3 text-[13px] shadow-[0_18px_55px_-28px_rgba(0,0,0,0.55)] backdrop-blur-xl animate-in slide-in-from-bottom-2 fade-in duration-200 ${
            t.type === 'error'
              ? 'border-destructive/30 bg-destructive/10 text-destructive'
              : 'border-border/70 bg-card/92 text-foreground'
          }`}
        >
          <span className="flex-1">{t.message}</span>
          <button onClick={() => dismiss(t.id)} className="shrink-0 self-center transition-opacity hover:opacity-70">
            <X className="h-3 w-3" />
          </button>
        </div>
      ))}
    </div>
  );
}

function WelcomeScreen({ onCreateProject, hasProjects }: { onCreateProject: () => void; hasProjects: boolean }) {
  return (
    <div className="flex flex-1 items-center justify-center px-6">
      <div className="max-w-sm space-y-4 text-center">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-[0.6rem] border border-border/70 bg-primary/8 shadow-sm">
          <FolderKanban className="h-6 w-6 text-primary" />
        </div>
        <div>
          <h2 className="text-[19px] font-semibold tracking-[-0.01em]">{hasProjects ? 'Select a Project' : 'Welcome to Epochler'}</h2>
          <p className="mt-1 text-[13px] leading-6 text-muted-foreground">
            {hasProjects
              ? 'Choose a project from the sidebar, or create a new one.'
              : 'Create a project to start your autonomous ML research pipeline.'}
          </p>
        </div>
        <button
          onClick={onCreateProject}
          className="inline-flex items-center gap-2 rounded-full bg-primary px-4 py-2.5 text-[13px] font-medium text-primary-foreground transition-colors duration-150 hover:bg-primary/90"
        >
          {hasProjects ? 'New Project' : 'Create Your First Project'}
        </button>
      </div>
    </div>
  );
}

function MainApp() {
  const initial = useRef(parseRoute());
  const [showCreateDialog, setShowCreateDialog] = useState(false);
  const [showDefaults, setShowDefaults] = useState(false);
  const [panelOpen, setPanelOpen] = useState(() => {
    const stored = localStorage.getItem(PANEL_KEY);
    if (stored !== null) return stored === 'true';
    return window.innerWidth >= 1200;
  });
  const activeConversationId = useChat((s) => s.activeConversationId);
  const conversations = useChat((s) => s.conversations);
  const contractId = useChat((s) => s.contractId);
  const selectConversation = useChat((s) => s.selectConversation);
  const { send } = useWebSocket();
  const skipPush = useRef(false);

  useEffect(() => {
    localStorage.setItem(PANEL_KEY, String(panelOpen));
  }, [panelOpen]);

  useEffect(() => {
    const { conversationId } = initial.current;
    if (conversationId) {
      selectConversation(conversationId);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (activeConversationId) {
      setShowDefaults(false);
    }
  }, [activeConversationId]);

  useEffect(() => {
    if (skipPush.current) {
      skipPush.current = false;
      return;
    }
    const path = buildPath(activeConversationId);
    if (window.location.pathname !== path) {
      window.history.pushState(null, '', path);
    }
  }, [activeConversationId]);

  const handlePopState = useCallback(() => {
    const { conversationId } = parseRoute();
    skipPush.current = true;
    if (conversationId) {
      selectConversation(conversationId);
    } else {
      selectConversation(null);
    }
  }, [selectConversation]);

  useEffect(() => {
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, [handlePopState]);

  useEffect(() => {
    if (contractId) {
      useExperiments.getState().loadExperiments(contractId);
      useExperiments.getState().loadActivities(contractId);
    } else {
      useExperiments.getState().clearAll();
    }
  }, [contractId]);

  const handleSendMessage = (content: string) => {
    if (!activeConversationId) return;
    send({
      type: 'chat_message',
      conversation_id: activeConversationId,
      content,
    });
  };

  return (
    <TooltipProvider>
    <WsSendProvider send={send}>
      <div className="flex h-screen bg-background text-foreground antialiased">
        <Sidebar
          onCreateProject={() => setShowCreateDialog(true)}
          onOpenDefaults={() => {
            selectConversation(null);
            setShowDefaults(true);
          }}
        />
        <div className="flex flex-1 flex-col min-w-0">
          {activeConversationId ? (
            <div className="flex-1 min-h-0 overflow-hidden">
              <StudioTab
                onSend={handleSendMessage}
                panelOpen={panelOpen}
                onTogglePanel={() => setPanelOpen(!panelOpen)}
              />
            </div>
          ) : showDefaults ? (
            <SettingsPanel />
          ) : (
            <WelcomeScreen onCreateProject={() => setShowCreateDialog(true)} hasProjects={conversations.length > 0} />
          )}
        </div>
      </div>
      <Toasts />
      <ProjectCreateDialog open={showCreateDialog} onOpenChange={setShowCreateDialog} />
    </WsSendProvider>
    </TooltipProvider>
  );
}

export default function App() {
  const authenticated = useAuth((s) => s.authenticated);

  if (!authenticated) {
    return <LoginScreen />;
  }

  return <MainApp />;
}
