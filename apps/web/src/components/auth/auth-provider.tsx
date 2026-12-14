"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import type { User } from "@supabase/supabase-js";
import { createClient } from "@/lib/supabase/client";
import { SUPABASE_CONFIGURED } from "@/lib/supabase/config";

type AuthState = {
  user: User | null;
  /** Oturum bilgisi henüz okunmadı. */
  loading: boolean;
  /** Üye yönetici mi? Yalnızca görünümü belirler; veriyi koruyan şey veritabanındaki erişim kurallarıdır. */
  isAdmin: boolean;
  /** Oturum ya da yöneticilik bilgisi henüz okunmadı. */
  roleLoading: boolean;
  /** Üye davet koduyla kapalı denemeye katılmış mı? (Yöneticiler her zaman erişir.) */
  betaMember: boolean;
  /** Davet kodu kullanıldıktan sonra üyelik bilgisini yeniden okur. */
  refreshRole: () => void;
};

const AuthContext = createContext<AuthState>({ user: null, loading: true, isAdmin: false, roleLoading: true, betaMember: false, refreshRole: () => {} });

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [session, setSession] = useState<{ user: User | null; loading: boolean }>({ user: null, loading: SUPABASE_CONFIGURED });
  const [role, setRole] = useState<{ userId: string; admin: boolean; beta: boolean } | null>(null);
  const [roleVersion, setRoleVersion] = useState(0);
  const refreshRole = useCallback(() => setRoleVersion((v) => v + 1), []);

  useEffect(() => {
    if (!SUPABASE_CONFIGURED) return;
    const supabase = createClient();
    const { data } = supabase.auth.onAuthStateChange((_event, next) => {
      setSession({ user: next?.user ?? null, loading: false });
    });
    return () => data.subscription.unsubscribe();
  }, []);

  // Rol ayrı bir adımda okunur: oturum dinleyicisinin içinden veritabanı isteği yapılmaz (istemci kilitlenebilir).
  const userId = session.user?.id ?? null;
  useEffect(() => {
    if (!userId) return;
    let cancelled = false;
    const supabase = createClient();
    (async () => {
      const full = await supabase.from("profiles").select("role, beta_access_at").eq("id", userId).maybeSingle<{ role: string; beta_access_at?: string | null }>();
      let data = full.data;
      // Kapalı deneme dosyası (0005) veritabanında henüz çalıştırılmadıysa yalnızca rol okunur.
      if (full.error) data = (await supabase.from("profiles").select("role").eq("id", userId).maybeSingle<{ role: string }>()).data;
      if (!cancelled) setRole({ userId, admin: data?.role === "admin", beta: Boolean(data?.beta_access_at) });
    })();
    return () => {
      cancelled = true;
    };
  }, [userId, roleVersion]);

  const value = useMemo<AuthState>(() => {
    const roleKnown = userId === null || role?.userId === userId;
    return {
      user: session.user,
      loading: session.loading,
      isAdmin: userId !== null && role?.userId === userId && role.admin,
      roleLoading: session.loading || !roleKnown,
      betaMember: userId !== null && role?.userId === userId && (role.admin || role.beta),
      refreshRole,
    };
  }, [session, role, userId, refreshRole]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  return useContext(AuthContext);
}
