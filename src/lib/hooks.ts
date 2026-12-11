"use client";
import { useCallback, useEffect, useState } from "react";

export function useLoad<T>(fn: () => Promise<T>, deps: unknown[] = []) {
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState<string | null>(null);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const reload = useCallback(() => { fn().then((d) => { setData(d); setError(null); }).catch((e: unknown) => setError(e instanceof Error ? e.message : "Something went wrong")); }, deps);
  useEffect(() => { reload(); }, [reload]);
  return { data, error, reload, setData };
}
