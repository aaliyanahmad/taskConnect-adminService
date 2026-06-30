import {
  createContext,
  useContext,
  useEffect,
  useState,
  useCallback,
  type ReactNode,
} from "react";
import type { Session } from "@supabase/supabase-js";
import { supabase } from "@/lib/supabase";
import type { AdminUser } from "@/types/admin";

interface AuthState {
  session: Session | null;
  admin: AdminUser | null;
  loading: boolean;
}

interface AuthContextValue extends AuthState {
  signIn: (email: string, password: string) => Promise<void>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<AuthState>({
    session: null,
    admin: null,
    loading: true,
  });

  const fetchAdmin = useCallback(async (userId: string): Promise<AdminUser | null> => {
    const { data, error } = await supabase
      .from("admin_users")
      .select("id, auth_user_id, full_name, email, role, is_active, last_login_at, created_at, updated_at")
      .eq("auth_user_id", userId)
      .eq("is_active", true)
      .maybeSingle();

    if (error || !data) return null;
    return data as AdminUser;
  }, []);

  const updateLastLogin = useCallback(async (adminId: string) => {
    await supabase
      .from("admin_users")
      .update({ last_login_at: new Date().toISOString() })
      .eq("id", adminId);
  }, []);

  useEffect(() => {
    supabase.auth.getSession().then(async ({ data: { session } }) => {
      if (session?.user) {
        const admin = await fetchAdmin(session.user.id);
        setState({ session, admin, loading: false });
      } else {
        setState({ session: null, admin: null, loading: false });
      }
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange(async (_event, session) => {
      if (session?.user) {
        const admin = await fetchAdmin(session.user.id);
        setState({ session, admin, loading: false });
      } else {
        setState({ session: null, admin: null, loading: false });
      }
    });

    return () => subscription.unsubscribe();
  }, [fetchAdmin]);

  const signIn = useCallback(
    async (email: string, password: string) => {
      const { data, error } = await supabase.auth.signInWithPassword({
        email,
        password,
      });
      if (error) throw error;

      const admin = await fetchAdmin(data.user.id);
      if (!admin) {
        await supabase.auth.signOut();
        throw new Error("You are not authorized to access the admin panel.");
      }

      await updateLastLogin(admin.id);
      setState({ session: data.session, admin, loading: false });
    },
    [fetchAdmin, updateLastLogin]
  );

  const signOut = useCallback(async () => {
    await supabase.auth.signOut();
    setState({ session: null, admin: null, loading: false });
  }, []);

  return (
    <AuthContext.Provider value={{ ...state, signIn, signOut }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}
