import { createStore } from './store';

export type ToastTone = 'info' | 'success' | 'error';

export interface ToastState {
  id: number;
  message: string;
  tone: ToastTone;
  visible: boolean;
}

export const toastStore = createStore<ToastState>({ id: 0, message: '', tone: 'info', visible: false });

let timer: ReturnType<typeof setTimeout> | undefined;

export function toast(message: string, tone: ToastTone = 'info', timeout = 2800): void {
  if (!message) return;
  clearTimeout(timer);
  toastStore.set((current) => ({ id: current.id + 1, message, tone, visible: true }));
  timer = setTimeout(() => toastStore.set((current) => ({ ...current, visible: false })), timeout);
}
