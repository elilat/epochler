import { create } from 'zustand';
import { api } from '@/lib/api';
import { clearStoredAuthToken, getStoredAuthToken, storeAuthToken } from '@/lib/authToken';

interface AuthState {
  token: string | null;
  authenticated: boolean;
  error: string | null;
  login: (password: string) => Promise<void>;
  logout: () => void;
  checkToken: () => void;
}

export const useAuth = create<AuthState>((set) => ({
  token: getStoredAuthToken(),
  authenticated: !!getStoredAuthToken(),
  error: null,

  login: async (password: string) => {
    try {
      const { token } = await api.login(password);
      storeAuthToken(token);
      set({ token, authenticated: true, error: null });
    } catch (e) {
      set({ error: (e as Error).message, authenticated: false });
    }
  },

  logout: () => {
    clearStoredAuthToken();
    set({ token: null, authenticated: false, error: null });
  },

  checkToken: () => {
    const token = getStoredAuthToken();
    set({ token, authenticated: !!token });
  },
}));
