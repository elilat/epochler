import { getStoredAuthToken } from '@/lib/authToken';

const BASE = '';

async function request<T>(path: string, opts?: RequestInit): Promise<T> {
  const token = getStoredAuthToken() ?? '';
  const sep = path.includes('?') ? '&' : '?';
  const res = await fetch(`${BASE}${path}${sep}token=${token}`, {
    ...opts,
    headers: { 'Content-Type': 'application/json', ...opts?.headers },
  });
  if (!res.ok) {
    const body = await res.json().catch(() => ({ detail: res.statusText }));
    throw new Error(body.detail ?? res.statusText);
  }
  return res.json();
}

export const api = {
  login: (password: string) =>
    request<{ token: string }>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ password }),
    }),

  listConversations: () =>
    request<Array<{
      id: string; title: string; subtitle: string; state: string;
      created_at: string; updated_at: string; message_count: number;
    }>>('/api/conversations'),

  createConversation: (data: { title: string; workspace_root: string; autonomy_level: string }) =>
    request<{ id: string }>('/api/conversations', {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  updateProjectSettings: (convId: string, data: { title?: string; autonomy_level?: string }) =>
    request<{ title: string; workspace_root: string; autonomy_level: string }>(
      `/api/conversations/${convId}/settings`,
      { method: 'PUT', body: JSON.stringify(data) },
    ),

  getWorkspaceFiles: (convId: string, path?: string) =>
    request<Record<string, unknown>>(
      `/api/workspace/${convId}/files${path ? `?path=${encodeURIComponent(path)}` : ''}`,
    ),

  getConversation: (id: string) =>
    request<Record<string, unknown>>(`/api/conversations/${id}`),

  deleteConversation: (id: string, deleteFiles?: boolean) =>
    request<{ ok: boolean }>(
      `/api/conversations/${id}${deleteFiles ? '?delete_files=true' : ''}`,
      { method: 'DELETE' },
    ),

  getContract: (convId: string) =>
    request<Record<string, unknown>>(`/api/conversations/${convId}/contract`),

  listExperiments: (contractId: string) =>
    request<Array<Record<string, unknown>>>(`/api/experiments/${contractId}`),

  getExperimentCode: (contractId: string, expId: string) =>
    request<{ code: string }>(`/api/experiments/${contractId}/${expId}/code`),

  getJournal: (contractId: string) =>
    request<Record<string, unknown>>(`/api/experiments/${contractId}/journal`),

  getActivity: (contractId: string) =>
    request<Array<Record<string, unknown>>>(`/api/experiments/${contractId}/activity`),

  browse: (path: string) =>
    request<{
      path: string;
      parent: string;
      type: 'dir' | 'file';
      entries: Array<{ name: string; type: 'dir' | 'file'; size: number | null }>;
    }>(`/api/browse?path=${encodeURIComponent(path)}`),

  getSettings: () =>
    request<{ workspace_root: string; autonomy_level: string }>('/api/settings'),

  updateSettings: (data: { workspace_root?: string; autonomy_level?: string }) =>
    request<{ workspace_root: string; autonomy_level: string }>('/api/settings', {
      method: 'PUT',
      body: JSON.stringify(data),
    }),
};
