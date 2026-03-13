import { useEffect, useRef, useCallback } from 'react';
import { useAuth } from '@/stores/auth';
import { useChat } from '@/stores/chat';
import { useExperiments, type Experiment } from '@/stores/experiments';
import { useToasts } from '@/stores/toasts';

export function useWebSocket() {
  const wsRef = useRef<WebSocket | null>(null);
  const reconnectTimer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const closedDeliberately = useRef(false);
  const token = useAuth((s) => s.token);
  const authenticated = useAuth((s) => s.authenticated);

  const connect = useCallback(() => {
    if (!token || !authenticated) return;
    const existing = wsRef.current;
    if (existing && (existing.readyState === WebSocket.OPEN || existing.readyState === WebSocket.CONNECTING)) return;

    closedDeliberately.current = false;
    const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const host = window.location.host;
    const ws = new WebSocket(`${protocol}//${host}/ws?token=${token}`);

    ws.onopen = () => {
      console.log('[WS] Connected');
    };

    ws.onmessage = (evt) => {
      try {
        const data = JSON.parse(evt.data);
        handleMessage(data);
      } catch {
        /* ignore parse errors */
      }
    };

    ws.onclose = () => {
      if (closedDeliberately.current) return;
      console.log('[WS] Disconnected, reconnecting in 3s...');
      reconnectTimer.current = setTimeout(connect, 3000);
    };

    ws.onerror = () => {
      ws.close();
    };

    wsRef.current = ws;
  }, [token, authenticated]);

  function handleMessage(data: Record<string, unknown>) {
    const chat = useChat.getState();
    const exps = useExperiments.getState();
    const toasts = useToasts.getState();
    const isActive = (id: unknown) => id === chat.activeConversationId;

    switch (data.type) {
      case 'pong':
        break;

      case 'error':
        toasts.addToast((data.detail as string) ?? 'Unknown error');
        break;

      case 'message_saved':
        if (isActive(data.conversation_id)) {
          chat.addUserMessage(data.message as Parameters<typeof chat.addUserMessage>[0]);
        }
        break;
      case 'stream_start':
        if (isActive(data.conversation_id)) {
          chat.startStreaming();
        }
        break;
      case 'stream_chunk':
        if (isActive(data.conversation_id)) {
          chat.appendStreamChunk(data.chunk as string);
        }
        break;
      case 'stream_end':
        if (isActive(data.conversation_id)) {
          chat.endStreaming((data.message as Parameters<typeof chat.endStreaming>[0]) ?? null);
          if (data.state) {
            chat.setConversationState(data.state as string);
          }
          if (data.decisions || data.readiness) {
            chat.setWorkspace({
              decisions: (data.decisions as Parameters<typeof chat.setWorkspace>[0]['decisions']) ?? [],
              readiness: (data.readiness as Parameters<typeof chat.setWorkspace>[0]['readiness']) ?? null,
              state: data.state as string | undefined,
            });
          }
          exps.setCurrentActivity(null);
        }
        break;

      case 'workspace_updated':
        if (isActive(data.conversation_id)) {
          chat.setWorkspace({
            contract: (data.contract as Record<string, unknown>) ?? null,
            decisions: (data.decisions as Parameters<typeof chat.setWorkspace>[0]['decisions']) ?? [],
            readiness: (data.readiness as Parameters<typeof chat.setWorkspace>[0]['readiness']) ?? null,
            state: data.state as string | undefined,
          });
          chat.bumpContractVersion();
        }
        break;

      case 'run_started': {
        const runConvId = data.conversation_id as string;
        chat.updateConversationState(runConvId, 'running');
        if (isActive(runConvId)) {
          chat.setConversationState('running');
          if (data.contract_id) chat.setContractId(data.contract_id as string);
        }
        break;
      }
      case 'run_paused': {
        const pauseConvId = data.conversation_id as string;
        chat.updateConversationState(pauseConvId, 'paused');
        if (isActive(pauseConvId)) chat.setConversationState('paused');
        break;
      }
      case 'run_resumed': {
        const resumeConvId = data.conversation_id as string;
        chat.updateConversationState(resumeConvId, 'running');
        if (isActive(resumeConvId)) chat.setConversationState('running');
        break;
      }
      case 'run_stopped': {
        const stopConvId = data.conversation_id as string;
        chat.updateConversationState(stopConvId, 'stopped');
        if (isActive(stopConvId)) {
          chat.setConversationState('stopped');
          chat.clearProgress();
        }
        break;
      }
      case 'run_finalized': {
        const finalizeConvId = data.conversation_id as string;
        chat.updateConversationState(finalizeConvId, 'completed');
        if (isActive(finalizeConvId)) {
          chat.setConversationState('completed');
          chat.clearProgress();
          toasts.addToast('Pipeline finalized.', 'info');
        }
        break;
      }
      case 'run_completed': {
        const completeConvId = data.conversation_id as string;
        const completeState = (data.state as string) ?? 'reviewing_results';
        chat.updateConversationState(completeConvId, completeState);
        if (isActive(completeConvId)) {
          chat.setWorkspace({
            contract: (data.contract as Record<string, unknown>) ?? null,
            decisions: (data.decisions as Parameters<typeof chat.setWorkspace>[0]['decisions']) ?? [],
            readiness: (data.readiness as Parameters<typeof chat.setWorkspace>[0]['readiness']) ?? null,
            state: completeState,
          });
          chat.bumpContractVersion();
          chat.clearProgress();
          const contract = data.contract as Record<string, unknown> | null;
          if (contract?.phases) {
            exps.setCompletedFromContract(contract.phases as Record<string, { status: string }>);
          }
        }
        break;
      }
      case 'run_error': {
        const errorConvId = data.conversation_id as string;
        chat.updateConversationState(errorConvId, 'failed');
        if (isActive(errorConvId)) {
          chat.setConversationState('failed');
          chat.clearProgress();
          toasts.addToast(`Run error: ${(data.error as string) ?? 'Unknown'}`);
        }
        break;
      }
      case 'run_control_result':
        if (data.error) {
          toasts.addToast(data.error as string);
        } else if (data.state) {
          chat.setConversationState(data.state as string);
        }
        break;

      case 'decision_result':
        if (data.error) {
          toasts.addToast(data.error as string);
        } else if (isActive(data.conversation_id)) {
          if (data.state) {
            chat.setConversationState(data.state as string);
          }
          toasts.addToast('Decision updated.', 'info');
        }
        break;

      case 'status_update':
        if (isActive(data.conversation_id)) {
          chat.setAgentStatus(
            data.agent_status as string,
            data.agent_status_detail as string,
            data.pending_decision_count as number | undefined,
          );
        }
        break;

      case 'subtitle_updated':
        if (data.conversation_id && data.subtitle) {
          chat.updateConversationSubtitle(data.conversation_id as string, data.subtitle as string);
        }
        break;

      case 'settings_updated':
        if (data.detail) {
          toasts.addToast(data.detail as string, 'info');
        }
        break;

      case 'chat_progress':
        if (!data.contract_id || data.contract_id === chat.contractId) {
          chat.addProgress(data.text as string);
        }
        break;

      case 'activity':
        if (!data.contract_id || data.contract_id === chat.contractId) {
          exps.addActivity(data.data as Parameters<typeof exps.addActivity>[0]);
        }
        break;
      case 'experiment_started':
        if (!data.contract_id || data.contract_id === chat.contractId) {
          exps.upsertExperiment(data.experiment as Parameters<typeof exps.upsertExperiment>[0]);
        }
        break;
      case 'experiment_updated':
        if (!data.contract_id || data.contract_id === chat.contractId) {
          exps.updateExperiment(
            data.experiment_id as string,
            { hypothesis: data.hypothesis as string, status: (data.status as Experiment['status']) ?? 'running' },
          );
        }
        break;
      case 'experiment_completed':
        if (!data.contract_id || data.contract_id === chat.contractId) {
          exps.addExperiment(data.experiment as Parameters<typeof exps.addExperiment>[0]);
        }
        break;
      case 'training_output':
        if (!data.contract_id || data.contract_id === chat.contractId) {
          exps.appendTrainingLine(data.line as string);
        }
        break;

      default:
        break;
    }
  }

  const send = useCallback((msg: Record<string, unknown>) => {
    if (wsRef.current?.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify(msg));
    }
  }, []);

  useEffect(() => {
    connect();
    return () => {
      closedDeliberately.current = true;
      clearTimeout(reconnectTimer.current);
      wsRef.current?.close();
    };
  }, [connect]);

  return { send, ws: wsRef };
}
