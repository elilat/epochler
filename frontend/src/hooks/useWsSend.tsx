import { createContext, useContext, type ReactNode } from 'react';

type SendFn = (msg: Record<string, unknown>) => void;

const WsContext = createContext<SendFn>(() => {});

export function WsSendProvider({ send, children }: { send: SendFn; children: ReactNode }) {
  return <WsContext.Provider value={send}>{children}</WsContext.Provider>;
}

export function useWsSend(): SendFn {
  return useContext(WsContext);
}
