import { useCallback, useEffect, useRef, useState } from "react";
import { client } from "./client";
export type Row = Record<string, any>; // Database rows are validated by existing server constraints and RLS.
export async function checked<
  T extends { data?: unknown; error: { message: string } | null },
>(query: PromiseLike<T>): Promise<NonNullable<T["data"]>> {
  const r = await query;
  if (r.error) throw new Error(r.error.message);
  return r.data as NonNullable<T["data"]>;
}
export async function rows(table: string, match: Record<string, unknown> = {}) {
  return (await checked(
    client!.from(table).select("*").match(match).limit(200),
  )) as Row[];
}
export async function write(
  table: string,
  operation: "insert" | "update" | "delete",
  value: Row,
  match: Row = {},
) {
  if (operation !== "insert" && !Object.keys(match).length)
    throw new Error("A record is required.");
  const q =
    operation === "insert"
      ? client!.from(table).insert(value)
      : operation === "update"
        ? client!.from(table).update(value).match(match)
        : client!.from(table).delete().match(match);
  const result = await checked(q.select());
  if (!result?.length)
    throw new Error(
      "Not permitted, or this record changed. Refresh and try again.",
    );
  return result as Row[];
}
export function useRows(table: string, match: Record<string, unknown> = {}) {
  const key = JSON.stringify(match),
    identity = table + key,
    [result, setResult] = useState<{
      identity: string;
      data: Row[];
      error: string;
    }>({ identity: "", data: [], error: "" }),
    generation = useRef(0);
  const refresh = useCallback(async () => {
    const id = ++generation.current;
    try {
      const r = await rows(table, JSON.parse(key));
      if (id === generation.current)
        setResult({ identity: table + key, data: r, error: "" });
    } catch (e) {
      if (id === generation.current)
        setResult({
          identity: table + key,
          data: [],
          error: e instanceof Error ? e.message : "Unable to load.",
        });
    }
  }, [table, key]);
  const invalidate = useCallback(() => {
    generation.current++;
  }, []);
  useEffect(() => {
    const timer = setTimeout(() => void refresh(), 0);
    return () => {
      clearTimeout(timer);
      invalidate();
    };
  }, [refresh, invalidate]);
  return {
    data: result.identity === identity ? result.data : [],
    error: result.identity === identity ? result.error : "",
    refresh,
  };
}
