import { create } from 'zustand';
import type { AppView, SettingsSection } from '@/types';

export type ModalKind =
  | 'sensors'
  | 'button-mapper'
  | 'google-help'
  | 'cookie-settings'
  | 'about'
  | null;

export interface Toast {
  id: string;
  message: string;
  kind: 'info' | 'success' | 'warning' | 'error';
}

interface AppState {
  view: AppView;
  previousView: AppView;
  modal: ModalKind;
  toasts: Toast[];
  historySessionId: string | null;
  settingsSection: SettingsSection | null;
  setView: (view: AppView) => void;
  syncFromHash: () => void;
  setSettingsSection: (section: SettingsSection | null) => void;
  openModal: (modal: ModalKind) => void;
  closeModal: () => void;
  toast: (message: string, kind?: Toast['kind']) => void;
  dismissToast: (id: string) => void;
  openHistorySession: (id: string) => void;
  clearHistorySession: () => void;
}

const VALID_VIEWS: AppView[] = [
  'dashboard',
  'routes',
  'workouts',
  'history',
  'achievements',
  'profile',
  'settings',
  'help',
  'session',
  'summary',
  'legal',
];

function viewFromHash(): AppView {
  if (typeof window === 'undefined') return 'dashboard';
  const hash = window.location.hash.replace(/^#\/?/, '');
  const view = hash.split('/')[0] as AppView;
  return VALID_VIEWS.includes(view) ? view : 'dashboard';
}

export const useAppStore = create<AppState>()((set, get) => ({
  view: viewFromHash(),
  previousView: 'dashboard',
  modal: null,
  toasts: [],
  historySessionId: null,
  settingsSection: null,
  setView: view => {
    const previous = get().view;
    set({ view, previousView: previous });
    if (typeof window !== 'undefined') {
      window.location.hash = `/${view}`;
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  },
  openModal: modal => set({ modal }),
  closeModal: () => set({ modal: null }),
  syncFromHash: () => set({ view: viewFromHash() }),
  setSettingsSection: section => set({ settingsSection: section }),
  toast: (message, kind = 'info') => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    set({ toasts: [...get().toasts, { id, message, kind }] });
    window.setTimeout(() => {
      set({ toasts: get().toasts.filter(t => t.id !== id) });
    }, 4200);
  },
  dismissToast: id => set({ toasts: get().toasts.filter(t => t.id !== id) }),
  openHistorySession: id => set({ historySessionId: id }),
  clearHistorySession: () => set({ historySessionId: null }),
}));
