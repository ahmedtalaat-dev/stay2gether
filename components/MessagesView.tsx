"use client";

import {
  ImagePlus,
  Loader2,
  MailPlus,
  MessageSquare,
  Send,
  X,
} from "lucide-react";
import {
  useEffect,
  useRef,
  useState,
  type ChangeEvent,
  type FormEvent,
} from "react";
import { apiFetch, formatRelativeTime, uploadMediaFile } from "../lib/api";
import type {
  ChatMessage,
  ConversationItem,
  UserProfile,
} from "../types/index.ts";
import { Avatar } from "./Avatar";

interface MessagesViewProps {
  currentUser: UserProfile | null;
  token: string | null;
  conversations: ConversationItem[];
  activeConversationId: string | null;
  messages: ChatMessage[];
  typingPeerIds: Set<string>;
  onlineUserIds: Set<string>;
  allUsers: UserProfile[];
  onRequireAuth: () => void;
  onSelectConversation: (conversationId: string) => void;
  onStartConversation: (recipientId: string) => Promise<void>;
  onSendMessage: (
    conversationId: string,
    payload: {
      content: string;
      mediaUrl?: string | null;
      mediaType?: "image" | "video" | null;
    },
  ) => Promise<void>;
  onTyping: (
    conversationId: string,
    recipientId: string,
    isTyping: boolean,
  ) => void;
  onOpenProfile: (username: string) => void;
}

export function MessagesView({
  currentUser,
  token,
  conversations,
  activeConversationId,
  messages,
  typingPeerIds,
  onlineUserIds,
  allUsers,
  onRequireAuth,
  onSelectConversation,
  onStartConversation,
  onSendMessage,
  onTyping,
  onOpenProfile,
}: MessagesViewProps) {
  const [draft, setDraft] = useState("");
  const [mediaUrl, setMediaUrl] = useState<string | null>(null);
  const [mediaType, setMediaType] = useState<"image" | "video" | null>(null);
  const [uploading, setUploading] = useState(false);
  const [sending, setSending] = useState(false);
  const [showNewPicker, setShowNewPicker] = useState(false);
  const [userSearch, setUserSearch] = useState("");
  const endRef = useRef<HTMLDivElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const typingTimerRef = useRef<number | null>(null);

  const activeConv =
    conversations.find((c) => c.id === activeConversationId) || null;

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages.length, activeConversationId]);

  if (!currentUser || !token) {
    return (
      <div className="rounded-xl bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 p-10 text-center">
        <MessageSquare className="w-8 h-8 text-zinc-400 mx-auto mb-3" />
        <h2 className="text-lg font-semibold text-zinc-950 dark:text-zinc-50">
          Real-time direct messaging
        </h2>
        <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400 max-w-sm mx-auto">
          Sign in to start live WebSocket conversations, share photos or videos,
          and see when contacts are online.
        </p>
        <button
          type="button"
          onClick={onRequireAuth}
          className="mt-5 px-5 py-2.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold transition-colors"
        >
          Sign Up or Log In
        </button>
      </div>
    );
  }

  const handleFileChange = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setUploading(true);
    try {
      const uploaded = await uploadMediaFile(file, token);
      setMediaUrl(uploaded.url);
      setMediaType(uploaded.mediaType);
    } finally {
      setUploading(false);
    }
  };

  const handleTextChange = (val: string) => {
    setDraft(val);
    if (!activeConv) return;
    onTyping(activeConv.id, activeConv.peer.id, true);
    if (typingTimerRef.current) window.clearTimeout(typingTimerRef.current);
    typingTimerRef.current = window.setTimeout(() => {
      onTyping(activeConv.id, activeConv.peer.id, false);
    }, 1400);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!activeConv || (!draft.trim() && !mediaUrl)) return;
    setSending(true);
    try {
      onTyping(activeConv.id, activeConv.peer.id, false);
      await onSendMessage(activeConv.id, {
        content: draft.trim(),
        mediaUrl,
        mediaType,
      });
      setDraft("");
      setMediaUrl(null);
      setMediaType(null);
    } finally {
      setSending(false);
    }
  };

  const filteredContacts = allUsers.filter(
    (u) =>
      u.id !== currentUser.id &&
      (u.displayName.toLowerCase().includes(userSearch.toLowerCase()) ||
        u.username.toLowerCase().includes(userSearch.toLowerCase())),
  );

  return (
    <div className="rounded-xl bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 overflow-hidden grid grid-cols-1 md:grid-cols-[280px_1fr] h-[calc(100vh-180px)] min-h-[540px]">
      {/* Conversation List */}
      <div className="border-b md:border-b-0 md:border-r border-zinc-200 dark:border-zinc-800 flex flex-col min-h-0">
        <div className="p-4 border-b border-zinc-200 dark:border-zinc-800 flex items-center justify-between gap-2">
          <h1 className="text-base font-semibold text-zinc-950 dark:text-zinc-50">
            Messages
          </h1>
          <button
            type="button"
            onClick={() => setShowNewPicker((v) => !v)}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold transition-colors whitespace-nowrap"
          >
            <MailPlus className="w-3.5 h-3.5" />
            <span>New</span>
          </button>
        </div>

        {showNewPicker && (
          <div className="p-3 border-b border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950/60 space-y-2">
            <input
              type="text"
              value={userSearch}
              onChange={(e) => setUserSearch(e.target.value)}
              placeholder="Search people..."
              className="w-full px-3 py-1.5 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-xs focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
            <div className="max-h-40 overflow-y-auto space-y-1">
              {filteredContacts.map((u) => (
                <button
                  key={u.id}
                  type="button"
                  onClick={async () => {
                    await onStartConversation(u.id);
                    setShowNewPicker(false);
                    setUserSearch("");
                  }}
                  className="w-full flex items-center gap-2.5 p-1.5 rounded-lg hover:bg-zinc-200/60 dark:hover:bg-zinc-800 text-left transition-colors"
                >
                  <Avatar
                    src={u.avatarUrl}
                    name={u.displayName}
                    size="xs"
                    isOnline={onlineUserIds.has(u.id)}
                  />
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-zinc-900 dark:text-zinc-100 truncate">
                      {u.displayName}
                    </p>
                    <p className="text-[11px] text-zinc-500 truncate">
                      @{u.username}
                    </p>
                  </div>
                </button>
              ))}
              {filteredContacts.length === 0 && (
                <p className="text-xs text-zinc-500 py-2 text-center">
                  No matching users
                </p>
              )}
            </div>
          </div>
        )}

        <div className="flex-1 overflow-y-auto divide-y divide-zinc-100 dark:divide-zinc-800">
          {conversations.length === 0 ? (
            <div className="p-6 text-center text-xs text-zinc-500">
              No conversations yet. Click New to message someone.
            </div>
          ) : (
            conversations.map((conv) => {
              const isActive = conv.id === activeConversationId;
              const isOnline = onlineUserIds.has(conv.peer.id);
              return (
                <button
                  key={conv.id}
                  type="button"
                  onClick={() => onSelectConversation(conv.id)}
                  className={`w-full text-left p-3.5 flex items-center gap-3 transition-colors ${
                    isActive
                      ? "bg-blue-50 dark:bg-blue-950/30"
                      : "hover:bg-zinc-50 dark:hover:bg-zinc-800/50"
                  }`}
                >
                  <Avatar
                    src={conv.peer.avatarUrl}
                    name={conv.peer.displayName}
                    size="md"
                    isOnline={isOnline}
                  />
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-semibold text-zinc-950 dark:text-zinc-50 truncate">
                        {conv.peer.displayName}
                      </span>
                      {conv.lastMessage && (
                        <span className="text-[11px] font-mono tabular-nums text-zinc-400 shrink-0">
                          {formatRelativeTime(conv.lastMessage.createdAt)}
                        </span>
                      )}
                    </div>
                    <div className="flex items-center justify-between gap-2 mt-0.5">
                      <p className="text-xs text-zinc-500 dark:text-zinc-400 truncate">
                        {typingPeerIds.has(conv.peer.id)
                          ? "Typing..."
                          : conv.lastMessage?.content ||
                            (conv.lastMessage?.mediaUrl
                              ? "Sent an attachment"
                              : `@${conv.peer.username}`)}
                      </p>
                      {conv.unreadCount > 0 && (
                        <span className="text-[11px] font-mono tabular-nums font-semibold text-blue-600 dark:text-blue-400 shrink-0">
                          {conv.unreadCount} new
                        </span>
                      )}
                    </div>
                  </div>
                </button>
              );
            })
          )}
        </div>
      </div>

      {/* Active Chat Pane */}
      <div className="flex flex-col min-h-0">
        {!activeConv ? (
          <div className="flex-1 flex flex-col items-center justify-center p-8 text-center">
            <MessageSquare className="w-8 h-8 text-zinc-300 dark:text-zinc-700 mb-3" />
            <p className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
              Select a conversation
            </p>
            <p className="mt-1 text-xs text-zinc-500 max-w-xs">
              Choose an existing thread on the left or click New to start a
              real-time chat.
            </p>
          </div>
        ) : (
          <>
            {/* Chat Header */}
            <div className="px-5 py-3.5 border-b border-zinc-200 dark:border-zinc-800 flex items-center justify-between gap-3">
              <button
                type="button"
                onClick={() => onOpenProfile(activeConv.peer.username)}
                className="flex items-center gap-3 text-left group"
              >
                <Avatar
                  src={activeConv.peer.avatarUrl}
                  name={activeConv.peer.displayName}
                  size="sm"
                  isOnline={onlineUserIds.has(activeConv.peer.id)}
                />
                <div>
                  <p className="text-sm font-semibold text-zinc-950 dark:text-zinc-50 group-hover:underline">
                    {activeConv.peer.displayName}
                  </p>
                  <p className="text-xs text-zinc-500">
                    @{activeConv.peer.username} ·{" "}
                    {onlineUserIds.has(activeConv.peer.id)
                      ? "Online now"
                      : "Offline"}
                  </p>
                </div>
              </button>
            </div>

            {/* Messages Thread */}
            <div className="flex-1 overflow-y-auto p-5 space-y-3 bg-zinc-50/50 dark:bg-zinc-950/30">
              {messages.length === 0 ? (
                <p className="text-center text-xs text-zinc-500 py-8">
                  Say hello to {activeConv.peer.displayName}. Messages are
                  delivered in real time.
                </p>
              ) : (
                messages.map((m) => {
                  const mine = m.senderId === currentUser.id;
                  return (
                    <div
                      key={m.id}
                      className={`flex flex-col ${mine ? "items-end" : "items-start"}`}
                    >
                      <div
                        className={`max-w-[78%] rounded-2xl px-4 py-2.5 text-sm ${
                          mine
                            ? "bg-blue-600 text-white rounded-br-sm"
                            : "bg-white dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 border border-zinc-200 dark:border-zinc-700 rounded-bl-sm"
                        }`}
                      >
                        {m.mediaUrl && m.mediaType === "video" && (
                          <video
                            src={m.mediaUrl}
                            controls
                            playsInline
                            className="mb-2 rounded-lg max-h-60 bg-black"
                          />
                        )}
                        {m.mediaUrl && m.mediaType !== "video" && (
                          <img
                            src={m.mediaUrl}
                            alt="Message attachment"
                            referrerPolicy="no-referrer"
                            className="mb-2 rounded-lg max-h-60 object-cover"
                          />
                        )}
                        {m.content && (
                          <p className="whitespace-pre-wrap break-words">
                            {m.content}
                          </p>
                        )}
                      </div>
                      <span className="mt-1 text-[10px] font-mono tabular-nums text-zinc-400">
                        {formatRelativeTime(m.createdAt)}
                      </span>
                    </div>
                  );
                })
              )}
              {typingPeerIds.has(activeConv.peer.id) && (
                <div className="text-xs text-zinc-500 italic">
                  {activeConv.peer.displayName} is typing...
                </div>
              )}
              <div ref={endRef} />
            </div>

            {/* Chat Composer */}
            <form
              onSubmit={handleSubmit}
              className="p-3.5 border-t border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900"
            >
              {mediaUrl && (
                <div className="mb-2 relative inline-block">
                  <button
                    type="button"
                    onClick={() => {
                      setMediaUrl(null);
                      setMediaType(null);
                    }}
                    aria-label="Remove attachment"
                    className="absolute -top-2 -right-2 p-1 rounded-full bg-zinc-900 text-white"
                  >
                    <X className="w-3 h-3" />
                  </button>
                  {mediaType === "video" ? (
                    <video
                      src={mediaUrl}
                      className="h-20 rounded-lg border border-zinc-200"
                    />
                  ) : (
                    <img
                      src={mediaUrl}
                      alt="Attachment preview"
                      className="h-20 rounded-lg object-cover border border-zinc-200"
                    />
                  )}
                </div>
              )}
              <div className="flex items-center gap-2">
                <input
                  ref={fileRef}
                  type="file"
                  accept="image/jpeg,image/png,image/webp,image/gif,video/mp4,video/webm"
                  onChange={handleFileChange}
                  className="sr-only"
                />
                <button
                  type="button"
                  onClick={() => fileRef.current?.click()}
                  disabled={uploading}
                  aria-label="Attach media"
                  className="p-2.5 rounded-lg text-zinc-500 hover:text-blue-600 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors"
                >
                  {uploading ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <ImagePlus className="w-4 h-4" />
                  )}
                </button>
                <input
                  type="text"
                  value={draft}
                  onChange={(e) => handleTextChange(e.target.value)}
                  placeholder={`Message ${activeConv.peer.displayName}...`}
                  className="flex-1 px-3.5 py-2 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 text-sm text-zinc-950 dark:text-zinc-50 focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
                <button
                  type="submit"
                  disabled={
                    sending || uploading || (!draft.trim() && !mediaUrl)
                  }
                  className="px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white text-sm font-semibold inline-flex items-center gap-1.5 transition-colors"
                >
                  <Send className="w-4 h-4" />
                  <span className="hidden sm:inline">Send</span>
                </button>
              </div>
            </form>
          </>
        )}
      </div>
    </div>
  );
}
