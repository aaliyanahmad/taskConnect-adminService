import { useEffect } from "react";
import { supabase } from "@/lib/supabase";
import type { RealtimePostgresChangesPayload } from "@supabase/supabase-js";

type PostgresEvent = "INSERT" | "UPDATE" | "DELETE" | "*";

interface UseRealtimeOptions {
  channel: string;
  table: string;
  schema?: string;
  event?: PostgresEvent;
  filter?: string;
  onPayload: (payload: RealtimePostgresChangesPayload<Record<string, unknown>>) => void;
  enabled?: boolean;
}

export function useRealtimeChannel({
  channel,
  table,
  schema = "public",
  event = "*",
  filter,
  onPayload,
  enabled = true,
}: UseRealtimeOptions) {
  useEffect(() => {
    if (!enabled) return;

    const channelConfig: Parameters<typeof supabase.channel>[1] = undefined;
    const sub = supabase
      .channel(channel, channelConfig)
      .on(
        "postgres_changes" as "postgres_changes",
        { event, schema, table, filter } as {
          event: PostgresEvent;
          schema: string;
          table: string;
          filter?: string;
        },
        onPayload
      )
      .subscribe();

    return () => {
      supabase.removeChannel(sub);
    };
  }, [channel, table, schema, event, filter, onPayload, enabled]);
}
