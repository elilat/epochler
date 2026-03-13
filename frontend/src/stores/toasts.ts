import { create } from 'zustand';

export interface Toast {
  id: string;
  message: string;
  type: 'error' | 'info';
  timestamp: number;
}

interface ToastState {
  toasts: Toast[];
  addToast: (message: string, type?: 'error' | 'info') => void;
  dismissToast: (id: string) => void;
}

let _nextId = 0;

export const useToasts = create<ToastState>((set) => ({
  toasts: [],

  addToast: (message: string, type: 'error' | 'info' = 'error') => {
    const id = `toast_${++_nextId}`;
    set((s) => ({ toasts: [...s.toasts, { id, message, type, timestamp: Date.now() }] }));
    setTimeout(() => {
      set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) }));
    }, 5000);
  },

  dismissToast: (id: string) =>
    set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) })),
}));
