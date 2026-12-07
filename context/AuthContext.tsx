"use client";

import { useRouter } from "next/navigation";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type Dispatch,
  type ReactNode,
  type SetStateAction,
} from "react";
import { apiFetch } from "../lib/api";
import type {
  AuthMode,
  ChatMessage,
  CommentItem,
  ConversationItem,
  LightboxMedia,
  NotificationItem,
  PostItem,
  ToastState,
  UserProfile,
} from "../types/index.ts";

interface AuthContextValue {
  token: string | null;
  currentUser: UserProfile | null;
  setCurrentUser: Dispatch<SetStateAction<UserProfile | null>>;
  darkMode: boolean;
  setDarkMode: Dispatch<SetStateAction<boolean>>;
  authModalMode: AuthMode | null;
  setAuthModalMode: Dispatch<SetStateAction<AuthMode | null>>;
  composerModalOpen: boolean;
  setComposerModalOpen: Dispatch<SetStateAction<boolean>>;
  shareTarget: PostItem | null;
  setShareTarget: Dispatch<SetStateAction<PostItem | null>>;
  lightbox: LightboxMedia | null;
  setLightbox: Dispatch<SetStateAction<LightboxMedia | null>>;
  toast: ToastState | null;
  showToast: (text: string) => void;

  feedTab: "foryou" | "following";
  setFeedTab: Dispatch<SetStateAction<"foryou" | "following">>;
  feedQuery: string;
  setFeedQuery: Dispatch<SetStateAction<string>>;
  posts: PostItem[];
  setPosts: Dispatch<SetStateAction<PostItem[]>>;
  loadingPosts: boolean;
  highlightedPostId: string | null;
  users: UserProfile[];
  setUsers: Dispatch<SetStateAction<UserProfile[]>>;

  notifications: NotificationItem[];
  setNotifications: Dispatch<SetStateAction<NotificationItem[]>>;
  conversations: ConversationItem[];
  setConversations: Dispatch<SetStateAction<ConversationItem[]>>;
  activeConversationId: string | null;
  setActiveConversationId: Dispatch<SetStateAction<string | null>>;
  messagesByConv: Record<string, ChatMessage[]>;
  onlineUserIds: Set<string>;
  typingPeerIds: Set<string>;

  handleAuthSuccess: (newToken: string, user: UserProfile) => Promise<void>;
  handleLogout: () => Promise<void>;
  handleOpenProfile: (username: string) => void;
  handleFollowToggle: (targetUserId: string) => Promise<void>;
  handleSelectConversation: (conversationId: string) => Promise<void>;
  handleStartConversation: (recipientId: string) => Promise<void>;
  handleSendMessage: (
    conversationId: string,
    payload: {
      content: string;
      mediaUrl?: string | null;
      mediaType?: "image" | "video" | null;
    },
  ) => Promise<void>;
  handleTyping: (
    conversationId: string,
    recipientId: string,
    isTyping: boolean,
  ) => void;
  handleSharePost: (postId: string, note: string) => Promise<void>;
  handleOpenPostFromNotification: (postId: string) => Promise<void>;
  handleMarkNotificationRead: (id: string) => Promise<void>;
  handleMarkAllNotificationsRead: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const router = useRouter();

  // Auth state held strictly in React memory
  const [token, setToken] = useState<string | null>(null);
  const [currentUser, setCurrentUser] = useState<UserProfile | null>(null);
  const [authModalMode, setAuthModalMode] = useState<AuthMode | null>(null);
  const [darkMode, setDarkMode] = useState(false);

  // Feed & Discovery State
  const [feedTab, setFeedTab] = useState<"foryou" | "following">("foryou");
  const [feedQuery, setFeedQuery] = useState("");
  const [posts, setPosts] = useState<PostItem[]>([]);
  const [loadingPosts, setLoadingPosts] = useState(true);
  const [highlightedPostId, setHighlightedPostId] = useState<string | null>(
    null,
  );
  const [users, setUsers] = useState<UserProfile[]>([]);

  // Real-time Notifications & Messages State
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [conversations, setConversations] = useState<ConversationItem[]>([]);
  const [activeConversationId, setActiveConversationId] = useState<
    string | null
  >(null);
  const [messagesByConv, setMessagesByConv] = useState<
    Record<string, ChatMessage[]>
  >({});
  const [onlineUserIds, setOnlineUserIds] = useState<Set<string>>(new Set());
  const [typingPeerIds, setTypingPeerIds] = useState<Set<string>>(new Set());
  const [toast, setToast] = useState<ToastState | null>(null);

  // Modals
  const [composerModalOpen, setComposerModalOpen] = useState(false);
  const [shareTarget, setShareTarget] = useState<PostItem | null>(null);
  const [lightbox, setLightbox] = useState<LightboxMedia | null>(null);

  const wsRef = useRef<WebSocket | null>(null);
  const activeConvRef = useRef<string | null>(null);
  const currentUserRef = useRef<UserProfile | null>(null);
  const tokenRef = useRef<string | null>(null);

  activeConvRef.current = activeConversationId;
  currentUserRef.current = currentUser;
  tokenRef.current = token;

  useEffect(() => {
    document.documentElement.classList.toggle("dark", darkMode);
  }, [darkMode]);

  const showToast = useCallback((text: string) => {
    const id = String(Date.now());
    setToast({ id, text });
    window.setTimeout(() => {
      setToast((curr) => (curr?.id === id ? null : curr));
    }, 3800);
  }, []);

  const loadFeed = useCallback(async () => {
    setLoadingPosts(true);
    try {
      const params = new URLSearchParams({ tab: feedTab });
      if (feedQuery.trim()) params.set("q", feedQuery.trim());
      const res = await apiFetch<{ posts: PostItem[] }>(
        `/api/posts?${params.toString()}`,
        {
          token,
        },
      );
      setPosts(Array.isArray(res?.posts) ? res.posts : []);
    } catch (err) {
      setPosts([]);
      if (err instanceof Error && err.message) {
        showToast(err.message);
      }
    } finally {
      setLoadingPosts(false);
    }
  }, [feedTab, feedQuery, token, showToast]);

  const loadUsers = useCallback(async () => {
    try {
      const res = await apiFetch<{ users: UserProfile[] }>("/api/users", {
        token,
      });
      setUsers(Array.isArray(res?.users) ? res.users : []);
    } catch {
      setUsers([]);
    }
  }, [token]);

  const loadAuthenticatedData = useCallback(async (authToken: string) => {
    try {
      const [notifRes, convRes] = await Promise.all([
        apiFetch<{ notifications: NotificationItem[] }>("/api/notifications", {
          token: authToken,
        }),
        apiFetch<{ conversations: ConversationItem[] }>("/api/conversations", {
          token: authToken,
        }),
      ]);
      setNotifications(
        Array.isArray(notifRes?.notifications) ? notifRes.notifications : [],
      );
      setConversations(
        Array.isArray(convRes?.conversations) ? convRes.conversations : [],
      );
    } catch {
      setNotifications([]);
      setConversations([]);
    }
  }, []);

  useEffect(() => {
    void loadFeed();
  }, [loadFeed]);

  useEffect(() => {
    void loadUsers();
  }, [loadUsers]);

  // Persistent WebSocket Connection
  useEffect(() => {
    let closedByCleanup = false;
    let reconnectTimer: number | null = null;

    const connect = () => {
      const protocol = window.location.protocol === "https:" ? "wss:" : "ws:";
      const ws = new WebSocket(`${protocol}//${window.location.host}/ws`);
      wsRef.current = ws;

      ws.onopen = () => {
        if (tokenRef.current) {
          ws.send(JSON.stringify({ type: "auth", token: tokenRef.current }));
        }
      };

      ws.onmessage = (event) => {
        try {
          const data = JSON.parse(event.data) as Record<string, unknown>;

          if (data.type === "presence:update" || data.type === "auth:ok") {
            const ids = Array.isArray(data.onlineUserIds)
              ? (data.onlineUserIds as string[])
              : [];
            setOnlineUserIds(new Set(ids));
            return;
          }

          if (data.type === "post:created" && data.post) {
            const incoming = data.post as PostItem;
            setPosts((prev) => {
              if (prev.some((p) => p.id === incoming.id)) return prev;
              return [incoming, ...prev];
            });
            return;
          }

          if (data.type === "post:deleted" && typeof data.postId === "string") {
            setPosts((prev) => prev.filter((p) => p.id !== data.postId));
            return;
          }

          if (data.type === "post:liked" && typeof data.postId === "string") {
            setPosts((prev) =>
              prev.map((p) =>
                p.id === data.postId
                  ? { ...p, likesCount: Number(data.likesCount) }
                  : p,
              ),
            );
            return;
          }

          if (data.type === "post:shared" && typeof data.postId === "string") {
            setPosts((prev) =>
              prev.map((p) =>
                p.id === data.postId
                  ? { ...p, sharesCount: Number(data.sharesCount) }
                  : p,
              ),
            );
            return;
          }

          if (
            data.type === "comment:created" &&
            typeof data.postId === "string" &&
            data.comment
          ) {
            const cmt = data.comment as CommentItem;
            setPosts((prev) =>
              prev.map((p) => {
                if (p.id !== data.postId) return p;
                const existing = p.comments || [];
                if (existing.some((c) => c.id === cmt.id)) return p;
                return {
                  ...p,
                  commentsCount: p.commentsCount + 1,
                  comments: [...existing, cmt],
                };
              }),
            );
            return;
          }

          if (
            data.type === "comment:deleted" &&
            typeof data.postId === "string" &&
            typeof data.commentId === "string"
          ) {
            setPosts((prev) =>
              prev.map((p) =>
                p.id === data.postId
                  ? {
                      ...p,
                      commentsCount: Math.max(0, p.commentsCount - 1),
                      comments: (p.comments || []).filter(
                        (c) => c.id !== data.commentId,
                      ),
                    }
                  : p,
              ),
            );
            return;
          }

          if (data.type === "notification:created" && data.notification) {
            const ntf = data.notification as NotificationItem;
            setNotifications((prev) => {
              if (prev.some((n) => n.id === ntf.id)) return prev;
              return [ntf, ...prev];
            });
            const verb =
              ntf.type === "like"
                ? "liked your post"
                : ntf.type === "comment"
                  ? "commented on your post"
                  : ntf.type === "follow"
                    ? "followed you"
                    : ntf.type === "share"
                      ? "shared your post"
                      : "sent you a message";
            showToast(`${ntf.actor.displayName} ${verb}`);
            return;
          }

          if (
            data.type === "message:created" &&
            data.message &&
            typeof data.conversationId === "string"
          ) {
            const msg = data.message as ChatMessage;
            const convId = data.conversationId;
            setMessagesByConv((prev) => {
              const curr = prev[convId] || [];
              if (curr.some((m) => m.id === msg.id)) return prev;
              return { ...prev, [convId]: [...curr, msg] };
            });

            const isCurrentlyViewing =
              window.location.pathname === "/messages" &&
              activeConvRef.current === convId;

            setConversations((prev) => {
              const found = prev.find((c) => c.id === convId);
              if (!found && currentUserRef.current && tokenRef.current) {
                void apiFetch<{ conversations: ConversationItem[] }>(
                  "/api/conversations",
                  {
                    token: tokenRef.current,
                  },
                ).then((r) =>
                  setConversations(
                    Array.isArray(r?.conversations) ? r.conversations : [],
                  ),
                );
                return prev;
              }
              return prev
                .map((c) =>
                  c.id === convId
                    ? {
                        ...c,
                        updatedAt: msg.createdAt,
                        unreadCount: isCurrentlyViewing ? 0 : c.unreadCount + 1,
                        lastMessage: {
                          id: msg.id,
                          senderId: msg.senderId,
                          content: msg.content,
                          mediaUrl: msg.mediaUrl,
                          mediaType: msg.mediaType,
                          createdAt: msg.createdAt,
                        },
                      }
                    : c,
                )
                .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
            });

            if (isCurrentlyViewing && tokenRef.current) {
              void apiFetch(`/api/conversations/${convId}/messages`, {
                token: tokenRef.current,
              });
            }
            return;
          }

          if (data.type === "typing" && typeof data.senderId === "string") {
            const senderId = data.senderId;
            const isTyping = Boolean(data.isTyping);
            setTypingPeerIds((prev) => {
              const next = new Set(prev);
              if (isTyping) next.add(senderId);
              else next.delete(senderId);
              return next;
            });
          }
        } catch {
          // Ignore malformed WS events
        }
      };

      ws.onclose = () => {
        if (!closedByCleanup) {
          reconnectTimer = window.setTimeout(connect, 2000);
        }
      };
    };

    connect();

    return () => {
      closedByCleanup = true;
      if (reconnectTimer) window.clearTimeout(reconnectTimer);
      wsRef.current?.close();
    };
  }, [showToast]);

  const handleAuthSuccess = useCallback(
    async (newToken: string, user: UserProfile) => {
      if (!newToken || !user) return;
      setToken(newToken);
      setCurrentUser(user);
      setAuthModalMode(null);
      if (wsRef.current?.readyState === WebSocket.OPEN) {
        wsRef.current.send(JSON.stringify({ type: "auth", token: newToken }));
      }
      await loadAuthenticatedData(newToken);
      showToast(`Welcome, ${user.displayName || user.username || "Member"}`);
    },
    [loadAuthenticatedData, showToast],
  );

  const handleLogout = useCallback(async () => {
    if (token) {
      await apiFetch("/api/auth/logout", { method: "POST", token }).catch(
        () => {},
      );
    }
    if (wsRef.current?.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify({ type: "logout" }));
    }
    setToken(null);
    setCurrentUser(null);
    setNotifications([]);
    setConversations([]);
    setMessagesByConv({});
    setActiveConversationId(null);
    router.push("/");
  }, [token, router]);

  const handleOpenProfile = useCallback(
    (username: string) => {
      router.push(`/profile/${encodeURIComponent(username)}`);
      window.scrollTo({ top: 0, behavior: "smooth" });
    },
    [router],
  );

  const handleFollowToggle = useCallback(
    async (targetUserId: string) => {
      if (!token || !currentUser) {
        setAuthModalMode("signup");
        return;
      }
      const res = await apiFetch<{
        isFollowing: boolean;
        followersCount: number;
      }>(`/api/users/${targetUserId}/follow`, { method: "POST", token });
      setUsers((prev) =>
        prev.map((u) =>
          u.id === targetUserId
            ? {
                ...u,
                isFollowing: res.isFollowing,
                followersCount: res.followersCount,
              }
            : u,
        ),
      );
    },
    [token, currentUser],
  );

  const handleSelectConversation = useCallback(
    async (conversationId: string) => {
      if (!token) return;
      setActiveConversationId(conversationId);
      setConversations((prev) =>
        prev.map((c) =>
          c.id === conversationId ? { ...c, unreadCount: 0 } : c,
        ),
      );
      const res = await apiFetch<{ messages: ChatMessage[] }>(
        `/api/conversations/${conversationId}/messages`,
        { token },
      );
      setMessagesByConv((prev) => ({
        ...prev,
        [conversationId]: Array.isArray(res?.messages) ? res.messages : [],
      }));
    },
    [token],
  );

  const handleStartConversation = useCallback(
    async (recipientId: string) => {
      if (!token || !currentUser) {
        setAuthModalMode("signup");
        return;
      }
      const res = await apiFetch<{ conversation: ConversationItem }>(
        "/api/conversations",
        {
          method: "POST",
          token,
          body: JSON.stringify({ recipientId }),
        },
      );
      setConversations((prev) => {
        if (prev.some((c) => c.id === res.conversation.id)) return prev;
        return [res.conversation, ...prev];
      });
      router.push("/messages");
      await handleSelectConversation(res.conversation.id);
    },
    [token, currentUser, router, handleSelectConversation],
  );

  const handleSendMessage = useCallback(
    async (
      conversationId: string,
      payload: {
        content: string;
        mediaUrl?: string | null;
        mediaType?: "image" | "video" | null;
      },
    ) => {
      if (!token) return;
      const res = await apiFetch<{ message: ChatMessage }>(
        `/api/conversations/${conversationId}/messages`,
        {
          method: "POST",
          token,
          body: JSON.stringify(payload),
        },
      );
      setMessagesByConv((prev) => {
        const curr = prev[conversationId] || [];
        if (curr.some((m) => m.id === res.message.id)) return prev;
        return { ...prev, [conversationId]: [...curr, res.message] };
      });
      setConversations((prev) =>
        prev
          .map((c) =>
            c.id === conversationId
              ? {
                  ...c,
                  updatedAt: res.message.createdAt,
                  lastMessage: {
                    id: res.message.id,
                    senderId: res.message.senderId,
                    content: res.message.content,
                    mediaUrl: res.message.mediaUrl,
                    mediaType: res.message.mediaType,
                    createdAt: res.message.createdAt,
                  },
                }
              : c,
          )
          .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)),
      );
    },
    [token],
  );

  const handleTyping = useCallback(
    (conversationId: string, recipientId: string, isTyping: boolean) => {
      if (wsRef.current?.readyState === WebSocket.OPEN) {
        wsRef.current.send(
          JSON.stringify({
            type: "typing",
            conversationId,
            recipientId,
            isTyping,
          }),
        );
      }
    },
    [],
  );

  const handleSharePost = useCallback(
    async (postId: string, note: string) => {
      if (!token) return;
      const res = await apiFetch<{ post: PostItem; sharesCount: number }>(
        `/api/posts/${postId}/share`,
        {
          method: "POST",
          token,
          body: JSON.stringify({ content: note.trim() }),
        },
      );
      setPosts((prev) => {
        const next = prev.map((p) =>
          p.id === postId
            ? { ...p, sharesCount: res.sharesCount, isSharedByMe: true }
            : p,
        );
        if (next.some((p) => p.id === res.post.id)) return next;
        return [res.post, ...next];
      });
      showToast("Post shared to your followers");
    },
    [token, showToast],
  );

  const handleOpenPostFromNotification = useCallback(
    async (postId: string) => {
      router.push("/");
      setHighlightedPostId(postId);
      if (!posts.some((p) => p.id === postId)) {
        const res = await apiFetch<{ post: PostItem }>(`/api/posts/${postId}`, {
          token,
        }).catch(() => null);
        if (res?.post) {
          setPosts((prev) => [res.post, ...prev]);
        }
      }
      window.setTimeout(() => {
        document
          .getElementById(`post-${postId}`)
          ?.scrollIntoView({ behavior: "smooth", block: "center" });
      }, 150);
      window.setTimeout(() => setHighlightedPostId(null), 3500);
    },
    [router, posts, token],
  );

  const handleMarkNotificationRead = useCallback(
    async (id: string) => {
      if (!token) return;
      setNotifications((prev) =>
        prev.map((n) => (n.id === id ? { ...n, isRead: true } : n)),
      );
      await apiFetch(`/api/notifications/${id}/read`, {
        method: "PATCH",
        token,
      });
    },
    [token],
  );

  const handleMarkAllNotificationsRead = useCallback(async () => {
    if (!token) return;
    setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
    await apiFetch("/api/notifications/read-all", { method: "POST", token });
  }, [token]);

  return (
    <AuthContext.Provider
      value={{
        token,
        currentUser,
        setCurrentUser,
        darkMode,
        setDarkMode,
        authModalMode,
        setAuthModalMode,
        composerModalOpen,
        setComposerModalOpen,
        shareTarget,
        setShareTarget,
        lightbox,
        setLightbox,
        toast,
        showToast,
        feedTab,
        setFeedTab,
        feedQuery,
        setFeedQuery,
        posts,
        setPosts,
        loadingPosts,
        highlightedPostId,
        users,
        setUsers,
        notifications,
        setNotifications,
        conversations,
        setConversations,
        activeConversationId,
        setActiveConversationId,
        messagesByConv,
        onlineUserIds,
        typingPeerIds,
        handleAuthSuccess,
        handleLogout,
        handleOpenProfile,
        handleFollowToggle,
        handleSelectConversation,
        handleStartConversation,
        handleSendMessage,
        handleTyping,
        handleSharePost,
        handleOpenPostFromNotification,
        handleMarkNotificationRead,
        handleMarkAllNotificationsRead,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth must be used inside AuthProvider");
  }
  return ctx;
}
