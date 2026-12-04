"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { configured, supabase } from "@/lib/supabase";
import { Data, emptyData, makeDemo, demoId } from "@/lib/demo";
export function usePlatform() {
  const [data, setData] = useState<Data>(emptyData),
    [userId, setUserId] = useState<string | null>(null),
    [loading, setLoading] = useState(true),
    [error, setError] = useState(""),
    [admin, setAdmin] = useState(false),
    [needsSetup, setNeedsSetup] = useState(false);
  const demo = !configured;
  const generation = useRef(0);
  const activeUser = useRef<string | null>(null);
  const refresh = useCallback(async () => {
    if (demo) return;
    const requestGeneration = ++generation.current;
    try {
      const client = supabase();
      const {
        data: { user },
        error: authError,
      } = await client.auth.getUser();
      if (generation.current !== requestGeneration) return;
      if (authError || !user) {
        activeUser.current = null;
        setUserId(null);
        setData(emptyData);
        setAdmin(false);
        setNeedsSetup(false);
        return;
      }
      if (activeUser.current !== user.id) {
        setData(emptyData);
        setAdmin(false);
        activeUser.current = user.id;
      }
      setUserId(user.id);
      setNeedsSetup(user.user_metadata?.onboarding_required === true);
      const tables = Object.keys(emptyData) as (keyof Data)[];
      const next = { ...emptyData };
      await Promise.all(
        tables.map(async (table) => {
          let query = client.from(table).select("*").limit(100);
          if (
            [
              "posts",
              "jobs",
              "messages",
              "notifications",
              "comments",
              "bookings",
              "applications",
              "services",
              "verification_requests",
              "reports",
              "portfolios",
            ].includes(table)
          )
            query = query.order("created_at", { ascending: false });
          const result = await query;
          if (result.error) throw result.error;
          Object.assign(next, { [table]: result.data ?? [] });
        }),
      );
      if (!next.profiles.some((profile) => profile.id === user.id)) {
        const own = await client
          .from("profiles")
          .select("*")
          .eq("id", user.id)
          .single();
        if (own.error) throw own.error;
        next.profiles = [...next.profiles, own.data];
      }
      const permission = await client.rpc("admin_status");
      if (permission.error) throw permission.error;
      if (generation.current !== requestGeneration) return;
      setData(next);
      setAdmin(permission.data === true);
      setError("");
    } catch (e) {
      if (generation.current !== requestGeneration) return;
      setError(
        e instanceof Error
          ? e.message
          : "Could not load WorkSays. Check the project connection.",
      );
    } finally {
      if (generation.current === requestGeneration) setLoading(false);
    }
  }, [demo]);
  useEffect(() => {
    if (demo) {
      setData(makeDemo());
      setUserId(demoId(1));
      setLoading(false);
      return;
    }
    void refresh();
    const {
      data: { subscription },
    } = supabase().auth.onAuthStateChange((event) => {
      if (event === "SIGNED_OUT") {
        setNeedsSetup(false);
        generation.current++;
        activeUser.current = null;
        setData(emptyData);
        setUserId(null);
        setAdmin(false);
      }
      setTimeout(() => void refresh(), 0);
    });
    return () => subscription.unsubscribe();
  }, [demo, refresh]);
  useEffect(() => {
    if (demo || !userId) return;
    const channel = supabase()
      .channel(`worksays:${userId}`)
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "messages" },
        () => void refresh(),
      )
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "notifications",
          filter: `user_id=eq.${userId}`,
        },
        () => void refresh(),
      )
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "connections" },
        () => void refresh(),
      )
      .subscribe();
    return () => {
      void supabase().removeChannel(channel);
    };
  }, [demo, userId, refresh]);
  async function write(
    table: keyof Data,
    operation: "insert" | "update" | "delete",
    value: Record<string, unknown>,
    match: Record<string, unknown> = {},
  ) {
    if (!userId) throw new Error("Sign in to continue.");
    if (demo) {
      setData((old) => {
        const rows = old[table] as unknown as Record<string, unknown>[];
        const matches = (row: Record<string, unknown>) =>
          Object.entries(match).every(([k, v]) => row[k] === v);
        const next =
          operation === "insert"
            ? [
                {
                  id: crypto.randomUUID(),
                  created_at: new Date().toISOString(),
                  ...value,
                },
                ...rows,
              ]
            : operation === "update"
              ? rows.map((r) => (matches(r) ? { ...r, ...value } : r))
              : rows.filter((r) => !matches(r));
        return { ...old, [table]: next };
      });
      return;
    }
    let query =
      operation === "insert"
        ? supabase().from(table).insert(value)
        : operation === "update"
          ? supabase().from(table).update(value).match(match)
          : supabase().from(table).delete().match(match);
    const result = await query.select();
    if (result.error) throw new Error(result.error.message);
    if (!result.data?.length)
      throw new Error(
        "This action was not permitted or the record changed. Refresh and try again.",
      );
    await refresh();
  }
  return {
    data,
    setData,
    userId,
    loading,
    error,
    admin,
    needsSetup,
    demo,
    refresh,
    write,
    me: data.profiles.find((p) => p.id === userId),
  };
}

