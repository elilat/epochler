import { create } from 'zustand';
import { api } from '@/lib/api';

export interface Message {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: string;
  metadata?: Record<string, unknown>;
}

export interface Decision {
  id: string;
  type: string;
  title: string;
  status: string;
  summary: string;
  rationale: string;
  evidence: string[];
  before: Record<string, unknown>;
  after: Record<string, unknown>;
  blocking_reasons: string[];
  downstream_impact: string[];
  required_user_input: string[];
  phase_impacts: string[];
  user_note?: string;
  created_at: string;
  updated_at: string;
}

export interface NextAction {
  id: string;
  action_type: string;
  label: string;
  description: string;
  decision_id?: string | null;
  phase_name?: string | null;
  enabled: boolean;
}

export interface Readiness {
  current_stage: string;
  can_run_preprocessing: boolean;
  can_run_training: boolean;
  can_finalize: boolean;
  blocking_reasons: string[];
  next_actions: NextAction[];
  reusable_artifacts: string[];
  active_decision_id?: string | null;
  pending_decision_count: number;
  summary: string;
  agent_status: string;
  agent_status_detail: string;
}

export interface ConversationSummary {
  id: string;
  title: string;
  subtitle: string;
  state: string;
  created_at: string;
  updated_at: string;
  message_count: number;
}

interface ChatState {
  conversations: ConversationSummary[];
  activeConversationId: string | null;
  conversationState: string;
  contractId: string | null;
  contract: Record<string, unknown> | null;
  messages: Message[];
  decisions: Decision[];
  readiness: Readiness | null;
  isStreaming: boolean;
  streamingContent: string;
  contractVersion: number;
  agentStatus: string;
  agentStatusDetail: string;
  progressMessages: string[];
  addProgress: (text: string) => void;
  clearProgress: () => void;
  loadConversations: () => Promise<void>;
  createConversation: (data: { title: string; workspace_root: string; autonomy_level: string }) => Promise<string>;
  selectConversation: (id: string | null) => Promise<void>;
  deleteConversation: (id: string, deleteFiles?: boolean) => Promise<void>;
  updateConversationState: (convId: string, state: string) => void;
  updateConversationSubtitle: (convId: string, subtitle: string) => void;
  addUserMessage: (msg: Message) => void;
  startStreaming: () => void;
  appendStreamChunk: (chunk: string) => void;
  flushStreamBuffer: () => void;
  endStreaming: (msg: Message | null) => void;
  setConversationState: (state: string) => void;
  setContractId: (id: string) => void;
  setWorkspace: (data: {
    contract?: Record<string, unknown> | null;
    decisions?: Decision[];
    readiness?: Readiness | null;
    state?: string;
  }) => void;
  setAgentStatus: (status: string, detail: string, pendingCount?: number) => void;
  updateConversationTitle: (convId: string, title: string) => void;
  bumpContractVersion: () => void;
}

let _streamBuffer = '';
let _flushTimer: ReturnType<typeof setTimeout> | null = null;
const FLUSH_INTERVAL_MS = 30;

export const useChat = create<ChatState>((set, get) => ({
  conversations: [],
  activeConversationId: null,
  conversationState: 'draft',
  contractId: null,
  contract: null,
  messages: [],
  decisions: [],
  readiness: null,
  isStreaming: false,
  streamingContent: '',
  contractVersion: 0,
  agentStatus: 'idle',
  agentStatusDetail: '',
  progressMessages: [],

  addProgress: (text: string) =>
    set((s) => ({ progressMessages: [...s.progressMessages, text] })),

  clearProgress: () => set({ progressMessages: [] }),

  loadConversations: async () => {
    try {
      const convs = (await api.listConversations()) as ConversationSummary[];
      convs.sort((a, b) => b.created_at.localeCompare(a.created_at));
      set({ conversations: convs });
    } catch {
      /* ignore on load failure */
    }
  },

  createConversation: async (data: { title: string; workspace_root: string; autonomy_level: string }) => {
    const { id } = await api.createConversation(data);
    await get().loadConversations();
    await get().selectConversation(id);
    return id;
  },

  selectConversation: async (id: string | null) => {
    if (!id) {
      set({
        activeConversationId: null,
        messages: [],
        conversationState: 'draft',
        contractId: null,
        contract: null,
        decisions: [],
        readiness: null,
        streamingContent: '',
        isStreaming: false,
      });
      return;
    }

    const previousId = get().activeConversationId;
    set({ activeConversationId: id });

    if (previousId !== id) {
      _streamBuffer = '';
      if (_flushTimer) {
        clearTimeout(_flushTimer);
        _flushTimer = null;
      }
      set({
        messages: [],
        decisions: [],
        readiness: null,
        contract: null,
        contractId: null,
        conversationState: 'draft',
        streamingContent: '',
        isStreaming: false,
        agentStatus: 'idle',
        agentStatusDetail: '',
        progressMessages: [],
      });
    }

    try {
      const data = await api.getConversation(id) as {
        messages?: Message[];
        state?: string;
        contract?: { id?: string };
        decisions?: Decision[];
        readiness?: Readiness;
        is_processing?: boolean;
        stream_buffer?: string;
      };

      if (get().activeConversationId !== id) return;

      const restMessages = (data.messages ?? []) as Message[];
      const current = get().messages;
      const restIds = new Set(restMessages.map((m) => m.id));
      const extra = current.filter((m) => !restIds.has(m.id));
      const merged = [...restMessages, ...extra];

      const readiness = (data.readiness ?? null) as Readiness | null;
      set({
        messages: merged,
        conversationState: data.state ?? 'draft',
        contractId: data.contract?.id ?? null,
        contract: (data.contract ?? null) as Record<string, unknown> | null,
        decisions: (data.decisions ?? []) as Decision[],
        readiness,
        streamingContent: data.is_processing ? (data.stream_buffer || get().streamingContent || '') : '',
        isStreaming: data.is_processing ? true : false,
        agentStatus: readiness?.agent_status ?? 'idle',
        agentStatusDetail: readiness?.agent_status_detail ?? '',
      });
    } catch {
      if (get().activeConversationId === id) {
        set({ messages: [], conversationState: 'draft', decisions: [], readiness: null, contract: null, agentStatus: 'idle', agentStatusDetail: '' });
      }
    }
  },

  deleteConversation: async (id: string, deleteFiles?: boolean) => {
    await api.deleteConversation(id, deleteFiles);
    const { activeConversationId } = get();
    if (activeConversationId === id) {
      set({ activeConversationId: null, messages: [], conversationState: 'draft', contractId: null, contract: null, decisions: [], readiness: null });
    }
    await get().loadConversations();
  },

  addUserMessage: (msg: Message) =>
    set((s) => {
      if (s.messages.some((m) => m.id === msg.id)) return s;
      return { messages: [...s.messages, msg] };
    }),

  startStreaming: () => {
    _streamBuffer = '';
    set({ isStreaming: true, streamingContent: '' });
  },

  appendStreamChunk: (chunk: string) => {
    _streamBuffer += chunk;
    if (!_flushTimer) {
      _flushTimer = setTimeout(() => {
        get().flushStreamBuffer();
      }, FLUSH_INTERVAL_MS);
    }
  },

  flushStreamBuffer: () => {
    _flushTimer = null;
    if (_streamBuffer) {
      const buf = _streamBuffer;
      _streamBuffer = '';
      set((s) => ({ streamingContent: s.streamingContent + buf }));
    }
  },

  endStreaming: (msg: Message | null) => {
    if (_flushTimer) {
      clearTimeout(_flushTimer);
      _flushTimer = null;
    }
    _streamBuffer = '';
    set((s) => ({
      isStreaming: false,
      streamingContent: '',
      messages: msg && !s.messages.some((m) => m.id === msg.id)
        ? [...s.messages, msg]
        : s.messages,
    }));
  },

  setConversationState: (state: string) =>
    set({ conversationState: state }),

  setContractId: (id: string) =>
    set({ contractId: id }),

  setWorkspace: (data) =>
    set((s) => {
      const newReadiness = data.readiness ?? s.readiness;
      return {
        contract: data.contract ?? s.contract,
        decisions: data.decisions ?? s.decisions,
        readiness: newReadiness,
        conversationState: data.state ?? s.conversationState,
        contractId: typeof data.contract?.id === 'string' ? data.contract.id as string : s.contractId,
        agentStatus: newReadiness?.agent_status ?? s.agentStatus,
        agentStatusDetail: newReadiness?.agent_status_detail ?? s.agentStatusDetail,
      };
    }),

  setAgentStatus: (status: string, detail: string, pendingCount?: number) =>
    set((s) => ({
      agentStatus: status,
      agentStatusDetail: detail,
      readiness: s.readiness
        ? { ...s.readiness, agent_status: status, agent_status_detail: detail, ...(pendingCount !== undefined ? { pending_decision_count: pendingCount } : {}) }
        : s.readiness,
    })),

  updateConversationTitle: (convId: string, title: string) =>
    set((s) => ({
      conversations: s.conversations.map((c) =>
        c.id === convId ? { ...c, title } : c,
      ),
    })),

  updateConversationState: (convId: string, state: string) =>
    set((s) => ({
      conversations: s.conversations.map((c) =>
        c.id === convId ? { ...c, state } : c,
      ),
    })),

  updateConversationSubtitle: (convId: string, subtitle: string) =>
    set((s) => ({
      conversations: s.conversations.map((c) =>
        c.id === convId ? { ...c, subtitle } : c,
      ),
    })),

  bumpContractVersion: () =>
    set((s) => ({ contractVersion: s.contractVersion + 1 })),
}));
