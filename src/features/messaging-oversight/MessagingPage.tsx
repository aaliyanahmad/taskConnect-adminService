import { useState, useRef, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { format, parseISO } from "date-fns";
import {
  Search, Flag, ChevronRight, MessageSquare, Image as ImageIcon,
} from "lucide-react";
import { PageHeader } from "@/components/PageHeader";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { StatusBadge } from "@/components/StatusBadge";
import { LoadingSkeleton } from "@/components/LoadingSkeleton";
import { EmptyState } from "@/components/EmptyState";
import { StorageImage } from "@/components/StorageImage";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { cn, getInitials } from "@/lib/utils";
import {
  useConversations, useConversationMessages, useFlagConversation,
  type ConversationRow, type MessageRow,
} from "./useMessaging";

function safe(d: string | null | undefined, f: string) { if (!d) return "—"; try { return format(parseISO(d), f); } catch { return "—"; } }

export function MessagingPage() {
  const navigate = useNavigate();
  const [search, setSearch] = useState("");
  const [flaggedOnly, setFlaggedOnly] = useState(false);
  const [selected, setSelected] = useState<ConversationRow | null>(null);
  const [flagOpen, setFlagOpen] = useState(false);
  const [flagNote, setFlagNote] = useState("");

  const { data: conversations, isLoading } = useConversations(search, flaggedOnly);
  const { data: messages, isLoading: msgsLoading } = useConversationMessages(selected?.id ?? null);
  const flagMutation = useFlagConversation();
  const totalCount = conversations?.[0]?.total_count ?? 0;

  const messagesEndRef = useRef<HTMLDivElement>(null);
  useEffect(() => { messagesEndRef.current?.scrollIntoView({ behavior: "smooth" }); }, [messages]);

  const handleFlag = async () => {
    if (!selected) return;
    await flagMutation.mutateAsync({ conversationId: selected.id, note: flagNote });
    setFlagOpen(false); setFlagNote("");
  };

  return (
    <div className="space-y-4">
      <PageHeader title="Messaging Oversight" description={`${totalCount} conversations — read-only moderation`} />

      <div className="flex flex-wrap items-center gap-3">
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
          <Input placeholder="Search participant or task..." value={search} onChange={(e) => setSearch(e.target.value)} className="pl-8" />
        </div>
        <Button variant={flaggedOnly ? "default" : "outline"} size="sm" className="gap-1"
          onClick={() => setFlaggedOnly(!flaggedOnly)}>
          <Flag className="h-3.5 w-3.5" /> {flaggedOnly ? "Showing flagged" : "Flagged only"}
        </Button>
      </div>

      {isLoading ? <LoadingSkeleton rows={6} /> : !conversations?.length ? (
        <EmptyState title="No conversations" description="No conversations match your filters." />
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-[380px_1fr] gap-4" style={{ minHeight: 600 }}>
          {/* Conversation list */}
          <ScrollArea className="h-[650px] rounded-xl border bg-card">
            <div className="divide-y">
              {conversations.map((cv) => (
                <button key={cv.id} onClick={() => setSelected(cv)}
                  className={cn("w-full text-left p-4 hover:bg-muted/50 transition-colors",
                    selected?.id === cv.id && "bg-primary/5 border-l-2 border-l-primary")}>
                  <div className="flex items-center justify-between mb-1">
                    <p className="text-sm font-medium truncate max-w-[220px]">{cv.task_title}</p>
                    {cv.is_flagged && <Flag className="h-3 w-3 text-red-500 fill-red-500 shrink-0" />}
                  </div>
                  <p className="text-xs text-muted-foreground">{cv.client_name} ↔ {cv.tasker_name}</p>
                  {cv.last_message_preview && (
                    <p className="text-xs text-muted-foreground truncate mt-1">{cv.last_message_preview}</p>
                  )}
                  <div className="flex items-center justify-between mt-1.5">
                    <span className="text-xs text-muted-foreground">{safe(cv.last_message_at, "MMM d, h:mm a")}</span>
                    {(cv.client_unread > 0 || cv.tasker_unread > 0) && (
                      <span className="text-xs bg-primary/10 text-primary px-1.5 rounded-full">
                        {cv.client_unread + cv.tasker_unread} unread
                      </span>
                    )}
                  </div>
                </button>
              ))}
            </div>
          </ScrollArea>

          {/* Message thread */}
          {selected ? (
            <div className="rounded-xl border bg-card flex flex-col h-[650px]">
              {/* Thread header */}
              <div className="p-4 border-b flex items-center justify-between shrink-0">
                <div>
                  <p className="font-semibold text-sm">{selected.task_title}</p>
                  <div className="flex gap-3 text-xs text-muted-foreground mt-0.5">
                    <button className="text-primary hover:underline" onClick={() => navigate(`/users/${selected.client_id}`)}>{selected.client_name}</button>
                    <span>↔</span>
                    <button className="text-primary hover:underline" onClick={() => navigate(`/users/${selected.tasker_id}`)}>{selected.tasker_name}</button>
                  </div>
                </div>
                <div className="flex gap-1">
                  {selected.is_flagged && <StatusBadge status="flagged" />}
                  <Button variant="outline" size="sm" className="gap-1" onClick={() => setFlagOpen(true)}>
                    <Flag className="h-3.5 w-3.5" /> Flag
                  </Button>
                  <Button variant="outline" size="sm" onClick={() => navigate(`/tasks/${selected.task_id}`)}>
                    <ChevronRight className="h-3.5 w-3.5" />
                  </Button>
                </div>
              </div>

              {/* Messages */}
              <ScrollArea className="flex-1 p-4">
                {msgsLoading ? <LoadingSkeleton rows={5} /> : !messages?.length ? (
                  <EmptyState title="No messages" description="This conversation has no messages." icon={MessageSquare} />
                ) : (
                  <div className="space-y-3">
                    {messages.map((msg: MessageRow) => {
                      const isClient = msg.sender_id === selected.client_id;
                      return (
                        <div key={msg.id} className={cn("flex gap-2 max-w-[80%]", !isClient && "ml-auto flex-row-reverse")}>
                          <Avatar className="h-7 w-7 shrink-0 mt-1">
                            {msg.sender_image && <AvatarImage src={msg.sender_image} />}
                            <AvatarFallback className="text-[10px]">{getInitials(msg.sender_name || "?")}</AvatarFallback>
                          </Avatar>
                          <div>
                            <div className={cn("rounded-lg p-3 text-sm", isClient ? "bg-muted" : "bg-primary/10")}>
                              {msg.message_type === "text" && <p>{msg.content}</p>}
                              {msg.message_type === "image" && msg.media_url && (
                                <StorageImage src={msg.media_url} alt="Shared image" className="max-w-[240px] rounded" />
                              )}
                              {msg.message_type === "image" && !msg.media_url && (
                                <span className="flex items-center gap-1 text-muted-foreground"><ImageIcon className="h-4 w-4" /> Image</span>
                              )}
                              {!["text", "image"].includes(msg.message_type) && (
                                <span className="text-muted-foreground italic">[{msg.message_type}]</span>
                              )}
                            </div>
                            <p className="text-[10px] text-muted-foreground mt-0.5 px-1">
                              {msg.sender_name} · {safe(msg.created_at, "h:mm a")}
                              {!msg.is_read && <span className="ml-1 text-primary">●</span>}
                            </p>
                          </div>
                        </div>
                      );
                    })}
                    <div ref={messagesEndRef} />
                  </div>
                )}
              </ScrollArea>

              {/* Read-only notice */}
              <div className="p-3 border-t text-center text-xs text-muted-foreground bg-muted/30 shrink-0">
                Read-only view — admin messages are sent via Support Tickets or Notifications
              </div>
            </div>
          ) : (
            <div className="rounded-xl border bg-card flex items-center justify-center text-sm text-muted-foreground h-[650px]">
              Select a conversation to view messages
            </div>
          )}
        </div>
      )}

      {/* Flag dialog */}
      <Dialog open={flagOpen} onOpenChange={setFlagOpen}>
        <DialogContent>
          <DialogHeader><DialogTitle>Flag Conversation</DialogTitle></DialogHeader>
          <div className="space-y-2">
            <Label>Note (optional)</Label>
            <Input value={flagNote} onChange={(e) => setFlagNote(e.target.value)} placeholder="Reason for flagging..." />
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setFlagOpen(false)}>Cancel</Button>
            <Button onClick={handleFlag} disabled={flagMutation.isPending}>
              {flagMutation.isPending ? "Flagging..." : "Flag"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
