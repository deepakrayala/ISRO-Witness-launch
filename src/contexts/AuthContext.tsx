import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from 'react';
import type { Session, User } from '@supabase/supabase-js';
import { getSupabaseClient } from '../services/supabaseClient';
import { unregisterFcmDeviceToken } from '../services/firebaseClient';
import {
  getStoredFcmToken,
  setStoredFcmToken,
} from '../services/notificationService';
import { removePushSubscription } from '../services/supabase/preferencesService';

interface AuthResult {
  ok: boolean;
  message?: string;
}

interface AuthContextValue {
  user: User | null;
  session: Session | null;
  loading: boolean;
  isConfigured: boolean;
  signIn: (email: string, password: string) => Promise<AuthResult>;
  signUp: (email: string, password: string) => Promise<AuthResult>;
  resendVerificationEmail: (email: string) => Promise<AuthResult>;
  signOut: () => Promise<void>;
  resetPassword: (email: string) => Promise<AuthResult>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const supabase = getSupabaseClient();
  const [session, setSession] = useState<Session | null>(null);
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState<boolean>(Boolean(supabase));

  useEffect(() => {
    if (!supabase) {
      setLoading(false);
      return;
    }

    let mounted = true;

    void supabase.auth.getSession().then(({ data }) => {
      if (!mounted) return;
      setSession(data.session ?? null);
      setUser(data.session?.user ?? null);
      setLoading(false);
    });

    const { data: listener } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      if (!mounted) return;
      setSession(nextSession);
      setUser(nextSession?.user ?? null);
      setLoading(false);
    });

    return () => {
      mounted = false;
      listener.subscription.unsubscribe();
    };
  }, [supabase]);

  const signIn = useCallback(
    async (email: string, password: string): Promise<AuthResult> => {
      if (!supabase) {
        return { ok: false, message: 'Supabase is not configured yet.' };
      }
      const { error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) return { ok: false, message: error.message };
      return { ok: true };
    },
    [supabase]
  );

  const signUp = useCallback(
    async (email: string, password: string): Promise<AuthResult> => {
      if (!supabase) {
        return { ok: false, message: 'Supabase is not configured yet.' };
      }
      const emailRedirectTo = `${window.location.origin}/auth/verify`;
      const { error } = await supabase.auth.signUp({
        email,
        password,
        options: { emailRedirectTo },
      });
      if (error) return { ok: false, message: error.message };
      return {
        ok: true,
        message: 'Account created! Check your email and click "VERIFY MY EMAIL" to activate your account.',
      };
    },
    [supabase]
  );

  const resendVerificationEmail = useCallback(
    async (email: string): Promise<AuthResult> => {
      if (!supabase) {
        return { ok: false, message: 'Supabase is not configured yet.' };
      }
      const emailRedirectTo = `${window.location.origin}/auth/verify`;
      const { error } = await supabase.auth.resend({
        type: 'signup',
        email,
        options: { emailRedirectTo },
      });
      if (error) return { ok: false, message: error.message };
      return {
        ok: true,
        message: 'A new verification email has been sent. Please check your inbox and spam folder.',
      };
    },
    [supabase]
  );

  const signOut = useCallback(async (): Promise<void> => {
    // Clean up this device's FCM token while the user's JWT is still valid
    const storedToken = getStoredFcmToken();
    if (storedToken) {
      await removePushSubscription(storedToken).catch(() => undefined);
      await unregisterFcmDeviceToken().catch(() => false);
      setStoredFcmToken(null);
    }
    if (!supabase) return;
    await supabase.auth.signOut();
  }, [supabase]);

  const resetPassword = useCallback(
    async (email: string): Promise<AuthResult> => {
      if (!supabase) {
        return { ok: false, message: 'Supabase is not configured yet.' };
      }
      const redirectTo = `${window.location.origin}/auth?mode=reset`;
      const { error } = await supabase.auth.resetPasswordForEmail(email, { redirectTo });
      if (error) return { ok: false, message: error.message };
      return {
        ok: true,
        message: 'Password reset link sent. Please check your inbox.',
      };
    },
    [supabase]
  );

  return (
    <AuthContext.Provider
      value={{
        user,
        session,
        loading,
        isConfigured: Boolean(supabase),
        signIn,
        signUp,
        resendVerificationEmail,
        signOut,
        resetPassword,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside an AuthProvider.');
  }
  return ctx;
}
