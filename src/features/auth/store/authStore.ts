import { create } from 'zustand';
import {
  User,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signInWithPopup,
  signInWithRedirect,
  getRedirectResult,
  GoogleAuthProvider,
  signOut as firebaseSignOut,
  sendPasswordResetEmail,
  updateProfile,
  onAuthStateChanged,
} from 'firebase/auth';
import { auth } from '../../../shared/config/firebase';
import { useProfileStore } from '../../profile/store/profileStore';
import { useSessionStore } from '../../interview/store/sessionStore';
import { useHistoryStore } from '../../interview/store/historyStore';
import { useSettingsStore } from '../../settings/store/settingsStore';
import { useMCQStore } from '../../mcq/store/mcqStore';

interface AuthState {
  user: User | null;
  loading: boolean;
  error: string | null;
  initialized: boolean;
  signInWithEmail: (email: string, pass: string) => Promise<void>;
  signUpWithEmail: (email: string, pass: string, displayName?: string) => Promise<void>;
  signInWithGoogle: () => Promise<void>;
  signOut: () => Promise<void>;
  sendPasswordReset: (email: string) => Promise<void>;
  clearError: () => void;
}

const isTauriDesktop = (): boolean => {
  if (typeof window === 'undefined') return false;
  const win = window as typeof window & {
    __TAURI_INTERNALS__?: unknown;
    __TAURI__?: unknown;
  };
  return Boolean(win.__TAURI_INTERNALS__ || win.__TAURI__);
};

function clearAllUserStores(): void {
  useSessionStore.getState().clearForSignOut();
  useHistoryStore.getState().clearForSignOut();
  useMCQStore.getState().clearForSignOut();
  useProfileStore.getState().clearProfileForSignOut();
  useSettingsStore.getState().clearUserForSignOut();
}

export const useAuthStore = create<AuthState>((set) => ({
  user: null,
  loading: true,
  error: null,
  initialized: false,

  signInWithEmail: async (email, pass) => {
    set({ loading: true, error: null });
    try {
      const res = await signInWithEmailAndPassword(auth, email.trim(), pass);
      set({ user: res.user, loading: false, error: null });
    } catch (err: unknown) {
      const msg = mapAuthError(extractErrorCodeOrMessage(err));
      set({ error: msg, loading: false });
      throw new Error(msg, { cause: err });
    }
  },

  signUpWithEmail: async (email, pass, displayName) => {
    set({ loading: true, error: null });
    try {
      const res = await createUserWithEmailAndPassword(auth, email.trim(), pass);
      if (displayName?.trim() && res.user) {
        await updateProfile(res.user, { displayName: displayName.trim() });
      }
      set({ user: auth.currentUser || res.user, loading: false, error: null });
    } catch (err: unknown) {
      const msg = mapAuthError(extractErrorCodeOrMessage(err));
      set({ error: msg, loading: false });
      throw new Error(msg, { cause: err });
    }
  },

  signInWithGoogle: async () => {
    set({ loading: true, error: null });
    try {
      const provider = new GoogleAuthProvider();
      provider.setCustomParameters({ prompt: 'select_account' });
      if (isTauriDesktop()) {
        await signInWithRedirect(auth, provider);
        return;
      }
      const res = await signInWithPopup(auth, provider);
      set({ user: res.user, loading: false, error: null });
    } catch (err: unknown) {
      if ((err as { code?: string }).code === 'auth/popup-closed-by-user') {
        set({ loading: false, error: null });
        return;
      }
      const msg = mapAuthError(extractErrorCodeOrMessage(err));
      set({ error: msg, loading: false });
      throw new Error(msg, { cause: err });
    }
  },

  signOut: async () => {
    set({ loading: true });
    try {
      await firebaseSignOut(auth);
      clearAllUserStores();
      set({ user: null, loading: false, error: null });
    } catch (err: unknown) {
      set({
        error: err instanceof Error ? err.message : 'Sign out failed.',
        loading: false,
      });
    }
  },

  sendPasswordReset: async (email: string) => {
    set({ loading: true, error: null });
    try {
      await sendPasswordResetEmail(auth, email.trim());
      set({ loading: false, error: null });
    } catch (err: unknown) {
      const msg = mapAuthError(extractErrorCodeOrMessage(err));
      set({ error: msg, loading: false });
      throw new Error(msg, { cause: err });
    }
  },

  clearError: () => set({ error: null }),
}));

onAuthStateChanged(auth, (user) => {
  useAuthStore.setState({ user, loading: false, initialized: true });

  if (user?.uid) {
    void useProfileStore.getState().initProfileForUser(user.uid);
    void useHistoryStore.getState().initSessionsForUser(user.uid);
    void useSettingsStore.getState().initSettingsForUser(user.uid);
    void useMCQStore.getState().initForUser(user.uid);
  } else {
    clearAllUserStores();
  }
});

if (isTauriDesktop()) {
  getRedirectResult(auth)
    .then((result) => {
      if (result?.user) {
        useAuthStore.setState({
          user: result.user,
          loading: false,
          initialized: true,
          error: null,
        });
      }
    })
    .catch((err: unknown) => {
      const msg = mapAuthError(extractErrorCodeOrMessage(err) || 'Google sign-in failed.');
      useAuthStore.setState({ loading: false, error: msg });
    });
}

function extractErrorCodeOrMessage(err: unknown): string {
  if (typeof err === 'object' && err !== null) {
    const withCode = err as { code?: unknown; message?: unknown };
    if (typeof withCode.code === 'string') return withCode.code;
    if (typeof withCode.message === 'string') return withCode.message;
  }
  return '';
}

function mapAuthError(codeOrMsg: string): string {
  if (!codeOrMsg) return 'Authentication failed. Please try again.';
  if (codeOrMsg.includes('auth/invalid-email')) return 'Invalid email address format.';
  if (
    codeOrMsg.includes('auth/user-not-found') ||
    codeOrMsg.includes('auth/wrong-password') ||
    codeOrMsg.includes('auth/invalid-credential')
  ) {
    return 'Invalid email or password.';
  }
  if (codeOrMsg.includes('auth/email-already-in-use')) {
    return 'This email address is already registered.';
  }
  if (codeOrMsg.includes('auth/weak-password')) {
    return 'Password should be at least 6 characters.';
  }
  if (codeOrMsg.includes('auth/too-many-requests')) {
    return 'Too many attempts. Please try again later.';
  }
  if (codeOrMsg.includes('auth/network-request-failed')) {
    return 'Network error. Please check your internet connection.';
  }
  if (codeOrMsg.includes('auth/popup-blocked')) {
    return 'Sign-in popup was blocked by browser/webview.';
  }
  if (codeOrMsg.includes('auth/operation-not-allowed')) {
    return 'This sign-in provider is not enabled in Firebase Console.';
  }
  return codeOrMsg;
}
