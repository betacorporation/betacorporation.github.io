import { useEffect, useState } from "react";
import { useQuery, type QueryClient } from "@tanstack/react-query";
import type { User } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";
import type { ClientProfile } from "@/lib/account";

export type AuthAccountState = {
  user: User | null;
  profile: ClientProfile | null;
  isAdmin: boolean;
};

export const AUTH_QUERY_KEY = ["client-account-auth"] as const;

async function fetchAuthAccount(): Promise<AuthAccountState> {
  const { data: userData, error: userError } = await supabase.auth.getUser();
  if (userError || !userData.user) {
    return { user: null, profile: null, isAdmin: false };
  }
  const user = userData.user;
  const [profileRes, roleRes] = await Promise.all([
    supabase.from("profiles").select("*").eq("id", user.id).maybeSingle(),
    supabase.from("user_roles").select("role").eq("user_id", user.id).eq("role", "admin").maybeSingle(),
  ]);
  return {
    user,
    profile: profileRes.data ?? null,
    isAdmin: Boolean(roleRes.data),
  };
}

export function useAuthSession() {
  const [hydrated, setHydrated] = useState(false);
  useEffect(() => {
    setHydrated(true);
  }, []);

  const query = useQuery({
    queryKey: AUTH_QUERY_KEY,
    queryFn: fetchAuthAccount,
    enabled: hydrated,
    staleTime: 30_000,
    retry: false,
  });

  return {
    hydrated,
    isLoading: !hydrated || query.isLoading,
    user: query.data?.user ?? null,
    profile: query.data?.profile ?? null,
    isAdmin: query.data?.isAdmin ?? false,
    refetch: query.refetch,
  };
}

export async function signOutAccount(queryClient: QueryClient, onDone?: () => void) {
  await queryClient.cancelQueries();
  queryClient.clear();
  await supabase.auth.signOut();
  onDone?.();
}