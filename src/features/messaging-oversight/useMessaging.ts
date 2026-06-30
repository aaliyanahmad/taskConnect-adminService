import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/lib/supabase";
import { useAuditedMutation, useQueryClient, toast } from "@/hooks/useAuditedMutation";

export interface ConversationRow {
  id: string; task_id: string; task_title: string;
  client_id: string; client_name: string;
  tasker_id: string; tasker_name: string;
  last_message_at: string | null; last_message_preview: string | null;
  client_unread: number; tasker_unread: number;
  is_flagged: boolean; flag_note: string | null;
  created_at: string; total_count: number;
}

export interface MessageRow {
  id: string; sender_id: string; sender_name: string; sender_image: string | null;
  content: string | null; message_type: string; media_url: string | null;
  is_read: boolean; created_at: string; total_count: number;
}

export function useConversations(search: string, flaggedOnly: boolean) {
  return useQuery({
    queryKey: ["admin-conversations", search, flaggedOnly],
    queryFn: async () => {
      const { data, error } = await supabase.rpc("get_admin_conversations", {
        p_search: search || null, p_flagged_only: flaggedOnly,
        p_limit: 50, p_offset: 0,
      });
      if (error) throw error;
      return (data as ConversationRow[]) ?? [];
    },
  });
}

export function useConversationMessages(conversationId: string | null) {
  return useQuery({
    queryKey: ["admin-messages", conversationId],
    queryFn: async () => {
      const { data, error } = await supabase.rpc("get_admin_conversation_messages", {
        p_conversation_id: conversationId!, p_limit: 200, p_offset: 0,
      });
      if (error) throw error;
      return (data as MessageRow[]) ?? [];
    },
    enabled: !!conversationId,
  });
}

export function useFlagConversation() {
  const qc = useQueryClient();
  return useAuditedMutation(
    async ({ conversationId, note }: { conversationId: string; note?: string }) => {
      const { error } = await supabase.rpc("admin_flag_conversation", {
        p_conversation_id: conversationId, p_note: note ?? null,
      });
      if (error) throw error;
    },
    (vars) => ({ action: "flag_conversation", targetTable: "conversations", targetId: vars.conversationId, notes: vars.note }),
    {
      onSuccess: () => { toast.success("Conversation flagged"); qc.invalidateQueries({ queryKey: ["admin-conversations"] }); },
      onError: (err: Error) => toast.error(err.message),
    }
  );
}

export function useResolveFlag() {
  const qc = useQueryClient();
  return useAuditedMutation(
    async (flagId: string) => {
      const { error } = await supabase.rpc("admin_resolve_conversation_flag", { p_flag_id: flagId });
      if (error) throw error;
    },
    (flagId) => ({ action: "resolve_conversation_flag", targetTable: "conversation_flags", targetId: flagId }),
    {
      onSuccess: () => { toast.success("Flag resolved"); qc.invalidateQueries({ queryKey: ["admin-conversations"] }); },
      onError: (err: Error) => toast.error(err.message),
    }
  );
}
