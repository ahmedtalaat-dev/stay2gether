"use client";

import {
  Bell,
  Compass,
  Home,
  Loader2,
  LogOut,
  MessageSquare,
  Moon,
  Plus,
  Repeat2,
  Search,
  Sun,
  User,
  UserCheck,
  UserPlus,
  X,
} from "lucide-react";
import { useCallback, useEffect, useRef, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { API_BASE_URL, apiFetch } from "../lib/api";
import { Avatar } from "../components/Avatar";
import { PostCard } from "../components/PostCard";
import { PostComposer } from "../components/PostComposer";
import type { CommentItem, PostItem, UserProfile } from "../types/index";

export default function FeedPage() {
  const router = useRouter();
  // Authentication is kept in memory here, matching the original component.
  // Move this into a shared AuthContext (or use secure cookie auth) before
  // relying on it across multiple routes.
  const [token, setToken] = useState<string | null>(null);
  const [currentUser, setCurrentUser] = useState<UserProfile | null>(null);

  const [darkMode, setDarkMode] = useState(false);
  const [feedTab, setFeedTab] = useState<"foryou" | "following">("foryou");
  const [feedQuery, setFeedQuery] = useState("");
  const [posts, setPosts] = useState<PostItem[]>([]);
  const [loadingPosts, setLoadingPosts] = useState(true);
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [onlineUserIds, setOnlineUserIds] = useState<Set<string>>(new Set());
  const [toast, setToast] = useState<{ id: string; text: string } | null>(null);

  const [composerModalOpen, setComposerModalOpen] = useState(false);
  const [shareTarget, setShareTarget] = useState<PostItem | null>(null);
  const [shareNote, setShareNote] = useState("");
  const [sharing, setSharing] = useState(false);
  const [lightbox, setLightbox] = useState<{ url: string; alt: string } | null>(null);

  const wsRef = useRef<WebSocket | null>(null);

  useEffect(() => {
    document.documentElement.classList.toggle("dark", darkMode);
  }, [darkMode]);

  const showToast = useCallback((text: string) => {
    const id = String(Date.now());
    setToast({ id, text });
    window.setTimeout(() => {
      setToast((current) => (current?.id === id ? null : current));
    }, 3800);
  }, []);

  const loadFeed = useCallback(async () => {
    setLoadingPosts(true);
    try {
      const params = new URLSearchParams({ tab: feedTab });
      if (feedQuery.trim()) params.set("q", feedQuery.trim());

      const response = await apiFetch<{ posts: PostItem[] }>(
        `/api/posts?${params.toString()}`,
        { token }
      );

      setPosts(Array.isArray(response?.posts) ? response.posts : []);
    } catch (error) {
      setPosts([]);
      if (error instanceof Error && error.message) showToast(error.message);
    } finally {
      setLoadingPosts(false);
    }
  }, [feedTab, feedQuery, token, showToast]);

  const loadUsers = useCallback(async () => {
    try {
      const response = await apiFetch<{ users: UserProfile[] }>("/api/users", { token });
      setUsers(Array.isArray(response?.users) ? response.users : []);
    } catch {
      setUsers([]);
    }
  }, [token]);

  useEffect(() => {
    void loadFeed();
  }, [loadFeed]);

  useEffect(() => {
    void loadUsers();
  }, [loadUsers]);

  // Keep only feed-related real-time events on this page.
  useEffect(() => {
    let closedByCleanup = false;
    let reconnectTimer: number | null = null;

    const connect = () => {
      const backendUrl = new URL(API_BASE_URL);
      const protocol = backendUrl.protocol === "https:" ? "wss:" : "ws:";
      const socket = new WebSocket(`${protocol}//${backendUrl.host}/ws`);
      wsRef.current = socket;

      socket.onopen = () => {
        if (token) socket.send(JSON.stringify({ type: "auth", token }));
      };

      socket.onmessage = (event) => {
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
            setPosts((previous) =>
              previous.some((post) => post.id === incoming.id)
                ? previous
                : [incoming, ...previous]
            );
            return;
          }

          if (data.type === "post:deleted" && typeof data.postId === "string") {
            setPosts((previous) => previous.filter((post) => post.id !== data.postId));
            return;
          }

          if (data.type === "post:liked" && typeof data.postId === "string") {
            setPosts((previous) =>
              previous.map((post) =>
                post.id === data.postId
                  ? { ...post, likesCount: Number(data.likesCount) }
                  : post
              )
            );
            return;
          }

          if (data.type === "post:shared" && typeof data.postId === "string") {
            setPosts((previous) =>
              previous.map((post) =>
                post.id === data.postId
                  ? { ...post, sharesCount: Number(data.sharesCount) }
                  : post
              )
            );
            return;
          }

          if (
            data.type === "comment:created" &&
            typeof data.postId === "string" &&
            data.comment
          ) {
            const comment = data.comment as CommentItem;
            setPosts((previous) =>
              previous.map((post) => {
                if (post.id !== data.postId) return post;
                const comments = post.comments || [];
                if (comments.some((item) => item.id === comment.id)) return post;

                return {
                  ...post,
                  commentsCount: post.commentsCount + 1,
                  comments: [...comments, comment],
                };
              })
            );
            return;
          }

          if (
            data.type === "comment:deleted" &&
            typeof data.postId === "string" &&
            typeof data.commentId === "string"
          ) {
            setPosts((previous) =>
              previous.map((post) =>
                post.id === data.postId
                  ? {
                      ...post,
                      commentsCount: Math.max(0, post.commentsCount - 1),
                      comments: (post.comments || []).filter(
                        (comment) => comment.id !== data.commentId
                      ),
                    }
                  : post
              )
            );
          }
        } catch {
          // Ignore malformed WebSocket events.
        }
      };

      socket.onclose = () => {
        if (!closedByCleanup) reconnectTimer = window.setTimeout(connect, 2000);
      };
    };

    connect();

    return () => {
      closedByCleanup = true;
      if (reconnectTimer !== null) window.clearTimeout(reconnectTimer);
      wsRef.current?.close();
      wsRef.current = null;
    };
  }, [token]);

  const handleLogout = async () => {
    if (token) {
      await apiFetch("/api/auth/logout", { method: "POST", token }).catch(() => {});
    }

    if (wsRef.current?.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify({ type: "logout" }));
    }

    setToken(null);
    setCurrentUser(null);
    showToast("You have been signed out");
  };

  const handleFollowToggle = async (targetUserId: string) => {
    if (!token || !currentUser) {
      router.push("/signup");
      return;
    }

    try {
      const response = await apiFetch<{
        isFollowing: boolean;
        followersCount: number;
      }>(`/api/users/${targetUserId}/follow`, {
        method: "POST",
        token,
      });

      setUsers((previous) =>
        previous.map((user) =>
          user.id === targetUserId
            ? {
                ...user,
                isFollowing: response.isFollowing,
                followersCount: response.followersCount,
              }
            : user
        )
      );
    } catch (error) {
      showToast(error instanceof Error ? error.message : "Unable to follow user");
    }
  };

  const handleShareSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!shareTarget || !token) {
      router.push("/signup");
      return;
    }

    setSharing(true);
    try {
      const response = await apiFetch<{ post: PostItem; sharesCount: number }>(
        `/api/posts/${shareTarget.id}/share`,
        {
          method: "POST",
          token,
          body: JSON.stringify({ content: shareNote.trim() }),
        }
      );

      setPosts((previous) => {
        const updated = previous.map((post) =>
          post.id === shareTarget.id
            ? { ...post, sharesCount: response.sharesCount, isSharedByMe: true }
            : post
        );
        return updated.some((post) => post.id === response.post.id)
          ? updated
          : [response.post, ...updated];
      });

      setShareTarget(null);
      setShareNote("");
      showToast("Post shared to your feed");
    } catch (error) {
      showToast(error instanceof Error ? error.message : "Unable to share post");
    } finally {
      setSharing(false);
    }
  };

  const safeUsers = Array.isArray(users) ? users : [];
  const suggestedCreators = safeUsers
    .filter((user) => user.id !== currentUser?.id)
    .slice(0, 5);

  return (
    <div className="min-h-screen bg-zinc-50 pb-20 text-zinc-950 dark:bg-zinc-950 dark:text-zinc-50 md:pb-10">
      <header className="sticky top-0 z-30 border-b border-zinc-200 bg-white/95 backdrop-blur-sm dark:border-zinc-800 dark:bg-zinc-950/95">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-8 px-4 sm:px-6">
          <Link
            href="/"
            className="shrink-0 whitespace-nowrap text-lg font-bold tracking-tight"
          >
            Threadline
          </Link>

          <nav className="hidden items-center gap-6 text-sm font-medium md:flex">
            <Link href="/" className="border-b-2 border-blue-600 py-1">
              Feed
            </Link>
            <Link
              href="/explore"
              className="border-b-2 border-transparent py-1 text-zinc-600 transition-colors hover:text-zinc-950 dark:text-zinc-400 dark:hover:text-zinc-100"
            >
              Explore
            </Link>
            <Link
              href="/notifications"
              className="border-b-2 border-transparent py-1 text-zinc-600 transition-colors hover:text-zinc-950 dark:text-zinc-400 dark:hover:text-zinc-100"
            >
              Notifications
            </Link>
            <Link
              href="/messages"
              className="border-b-2 border-transparent py-1 text-zinc-600 transition-colors hover:text-zinc-950 dark:text-zinc-400 dark:hover:text-zinc-100"
            >
              Messages
            </Link>
          </nav>

          <div className="shrink-0">
            {currentUser ? (
              <button
                type="button"
                onClick={() => setComposerModalOpen(true)}
                className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-blue-700"
              >
                <Plus className="h-4 w-4" />
                <span>New Post</span>
              </button>
            ) : (
              <Link
                href="/signup"
                className="inline-flex whitespace-nowrap rounded-lg bg-zinc-950 px-4 py-2 text-xs font-semibold text-white transition-opacity hover:opacity-90 dark:bg-zinc-50 dark:text-zinc-950"
              >
                Sign Up
              </Link>
            )}
          </div>
        </div>
      </header>

      <div className="mx-auto grid max-w-7xl grid-cols-1 items-start gap-6 px-4 pt-6 sm:px-6 md:grid-cols-[220px_1fr] xl:grid-cols-[240px_1fr_300px]">
        {/* Left navigation and account panel */}
        <aside className="sticky top-22 hidden flex-col gap-4 md:flex">
          <div className="space-y-1 rounded-xl border border-zinc-200 bg-white p-2 dark:border-zinc-800 dark:bg-zinc-900">
            <Link
              href="/"
              className="flex w-full items-center gap-3 rounded-lg bg-zinc-100 px-3 py-2.5 text-sm font-medium dark:bg-zinc-800"
            >
              <Home className="h-4 w-4" />
              <span>Home Feed</span>
            </Link>
            <Link
              href="/explore"
              className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium text-zinc-600 transition-colors hover:bg-zinc-50 dark:text-zinc-400 dark:hover:bg-zinc-800/50"
            >
              <Compass className="h-4 w-4" />
              <span>Explore</span>
            </Link>
            <Link
              href="/notifications"
              className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium text-zinc-600 transition-colors hover:bg-zinc-50 dark:text-zinc-400 dark:hover:bg-zinc-800/50"
            >
              <Bell className="h-4 w-4" />
              <span>Notifications</span>
            </Link>
            <Link
              href="/messages"
              className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium text-zinc-600 transition-colors hover:bg-zinc-50 dark:text-zinc-400 dark:hover:bg-zinc-800/50"
            >
              <MessageSquare className="h-4 w-4" />
              <span>Messages</span>
            </Link>
            {currentUser && (
              <Link
                href={`/profile/${encodeURIComponent(currentUser.username)}`}
                className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium text-zinc-600 transition-colors hover:bg-zinc-50 dark:text-zinc-400 dark:hover:bg-zinc-800/50"
              >
                <User className="h-4 w-4" />
                <span>Profile</span>
              </Link>
            )}
          </div>

          <div className="space-y-3 rounded-xl border border-zinc-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-900">
            {currentUser ? (
              <>
                <Link
                  href={`/profile/${encodeURIComponent(currentUser.username)}`}
                  className="group flex w-full items-center gap-2.5 text-left"
                >
                  <Avatar
                    src={currentUser.avatarUrl}
                    name={currentUser.displayName}
                    size="sm"
                    isOnline
                  />
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold group-hover:underline">
                      {currentUser.displayName}
                    </p>
                    <p className="truncate text-xs text-zinc-500">
                      @{currentUser.username}
                    </p>
                  </div>
                </Link>

                <div className="flex items-center justify-between gap-2 border-t border-zinc-100 pt-2 dark:border-zinc-800">
                  <button
                    type="button"
                    onClick={() => setDarkMode((value) => !value)}
                    className="inline-flex items-center gap-1.5 text-xs font-medium text-zinc-600 hover:text-zinc-950 dark:text-zinc-400 dark:hover:text-zinc-100"
                  >
                    {darkMode ? (
                      <Sun className="h-3.5 w-3.5" />
                    ) : (
                      <Moon className="h-3.5 w-3.5" />
                    )}
                    <span>{darkMode ? "Light" : "Dark"}</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleLogout}
                    className="inline-flex items-center gap-1 text-xs font-medium text-zinc-500 hover:text-red-600 dark:hover:text-red-400"
                  >
                    <LogOut className="h-3.5 w-3.5" />
                    <span>Sign out</span>
                  </button>
                </div>
              </>
            ) : (
              <div className="space-y-2.5">
                <p className="text-xs text-zinc-600 dark:text-zinc-400">
                  Sign in to post updates, upload photos/videos, and connect with people.
                </p>
                <div className="grid grid-cols-2 gap-2">
                  <Link
                    href="/login"
                    className="rounded-lg border border-zinc-200 px-3 py-2 text-center text-xs font-semibold transition-colors hover:bg-zinc-50 dark:border-zinc-700 dark:hover:bg-zinc-800"
                  >
                    Log In
                  </Link>
                  <Link
                    href="/signup"
                    className="rounded-lg bg-blue-600 px-3 py-2 text-center text-xs font-semibold text-white transition-colors hover:bg-blue-700"
                  >
                    Sign Up
                  </Link>
                </div>
                <button
                  type="button"
                  onClick={() => setDarkMode((value) => !value)}
                  className="flex w-full items-center justify-center gap-1.5 border-t border-zinc-100 pt-2 text-xs font-medium text-zinc-500 hover:text-zinc-900 dark:border-zinc-800 dark:hover:text-zinc-100"
                >
                  {darkMode ? (
                    <Sun className="h-3.5 w-3.5" />
                  ) : (
                    <Moon className="h-3.5 w-3.5" />
                  )}
                  <span>{darkMode ? "Light theme" : "Dark theme"}</span>
                </button>
              </div>
            )}
          </div>
        </aside>

        {/* Feed only */}
        <main className="min-w-0">
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-zinc-200 bg-white p-3 dark:border-zinc-800 dark:bg-zinc-900">
              <div className="flex items-center gap-1 rounded-lg bg-zinc-100 p-1 dark:bg-zinc-800">
                <button
                  type="button"
                  onClick={() => setFeedTab("foryou")}
                  className={`rounded-md px-3.5 py-1.5 text-xs font-medium transition-colors ${
                    feedTab === "foryou"
                      ? "bg-white text-zinc-950 shadow-xs dark:bg-zinc-900 dark:text-zinc-50"
                      : "text-zinc-600 dark:text-zinc-400"
                  }`}
                >
                  For You
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (!currentUser) {
                      router.push("/signup");
                      return;
                    }
                    setFeedTab("following");
                  }}
                  className={`rounded-md px-3.5 py-1.5 text-xs font-medium transition-colors ${
                    feedTab === "following"
                      ? "bg-white text-zinc-950 shadow-xs dark:bg-zinc-900 dark:text-zinc-50"
                      : "text-zinc-600 dark:text-zinc-400"
                  }`}
                >
                  Following
                </button>
              </div>

              <div className="relative min-w-[180px] max-w-xs flex-1">
                <Search className="absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-zinc-400" />
                <input
                  type="search"
                  value={feedQuery}
                  onChange={(event) => setFeedQuery(event.target.value)}
                  placeholder="Filter updates..."
                  className="w-full rounded-lg border border-zinc-200 bg-zinc-50 py-1.5 pl-8 pr-3 text-xs focus:outline-none focus:ring-2 focus:ring-blue-600 dark:border-zinc-700 dark:bg-zinc-950"
                />
              </div>
            </div>

            <PostComposer
              currentUser={currentUser}
              token={token}
              onRequireAuth={() => {
                router.push("/signup");
              }}
              onPostCreated={(newPost) => {
                setPosts((previous) =>
                  previous.some((post) => post.id === newPost.id)
                    ? previous
                    : [newPost, ...previous]
                );
              }}
            />

            {loadingPosts ? (
              <div className="flex items-center justify-center rounded-xl border border-zinc-200 bg-white p-10 dark:border-zinc-800 dark:bg-zinc-900">
                <Loader2 className="h-6 w-6 animate-spin text-blue-600" />
              </div>
            ) : posts.length === 0 ? (
              <div className="rounded-xl border border-zinc-200 bg-white p-10 text-center dark:border-zinc-800 dark:bg-zinc-900">
                <p className="text-sm font-medium text-zinc-700 dark:text-zinc-300">
                  {feedTab === "following"
                    ? "No posts from people you follow yet"
                    : "No updates match your filter"}
                </p>
                {feedTab === "following" && (
                  <Link
                    href="/explore"
                    className="mt-4 inline-flex rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-blue-700"
                  >
                    Discover Creators
                  </Link>
                )}
              </div>
            ) : (
              <div className="space-y-4">
                {posts.map((post) => (
                  <PostCard
                    key={post.id}
                    post={post}
                    currentUser={currentUser}
                    token={token}
                    onlineUserIds={onlineUserIds}
                    onRequireAuth={() => {
                      router.push("/signup");
                    }}
                    onOpenProfile={(username) => {
                      router.push(`/profile/${encodeURIComponent(username)}`);
                    }}
                    onOpenImage={(url, alt) => setLightbox({ url, alt })}
                    onOpenShareModal={(target) => setShareTarget(target)}
                    onPostDeleted={(id) =>
                      setPosts((previous) => previous.filter((postItem) => postItem.id !== id))
                    }
                    onPostUpdated={(updater) =>
                      setPosts((previous) =>
                        previous.map((postItem) =>
                          postItem.id === post.id ? updater(postItem) : postItem
                        )
                      )
                    }
                  />
                ))}
              </div>
            )}
          </div>
        </main>

        {/* Feed sidebar: suggested accounts and live presence */}
        <aside className="sticky top-22 hidden flex-col gap-4 xl:flex">
          <div className="rounded-xl border border-zinc-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-900">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="text-sm font-semibold">Who to follow</h2>
              <Link
                href="/explore"
                className="text-xs font-medium text-blue-600 hover:underline dark:text-blue-400"
              >
                See all
              </Link>
            </div>

            <div className="space-y-3">
              {suggestedCreators.map((user) => (
                <div key={user.id} className="flex items-center justify-between gap-2.5">
                  <Link
                    href={`/profile/${encodeURIComponent(user.username)}`}
                    className="group flex min-w-0 items-center gap-2.5"
                  >
                    <Avatar
                      src={user.avatarUrl}
                      name={user.displayName}
                      size="sm"
                      isOnline={onlineUserIds.has(user.id)}
                    />
                    <div className="min-w-0">
                      <p className="truncate text-xs font-semibold group-hover:underline">
                        {user.displayName}
                      </p>
                      <p className="truncate text-[11px] text-zinc-500">
                        @{user.username}
                      </p>
                    </div>
                  </Link>

                  <button
                    type="button"
                    onClick={() => void handleFollowToggle(user.id)}
                    className={`inline-flex shrink-0 items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-semibold transition-colors ${
                      user.isFollowing
                        ? "bg-zinc-100 text-zinc-800 dark:bg-zinc-800 dark:text-zinc-200"
                        : "bg-zinc-950 text-white hover:opacity-90 dark:bg-zinc-50 dark:text-zinc-950"
                    }`}
                  >
                    {user.isFollowing ? (
                      <>
                        <UserCheck className="h-3 w-3" />
                        <span>Following</span>
                      </>
                    ) : (
                      <>
                        <UserPlus className="h-3 w-3" />
                        <span>Follow</span>
                      </>
                    )}
                  </button>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-xl border border-zinc-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-900">
            <h2 className="mb-1 text-sm font-semibold">Live Connections</h2>
            <p className="text-xs text-zinc-500 dark:text-zinc-400">
              <span className="font-mono font-semibold tabular-nums text-zinc-900 dark:text-zinc-100">
                {onlineUserIds.size}
              </span>{" "}
              {onlineUserIds.size === 1 ? "member" : "members"} connected via WebSocket right now.
            </p>
          </div>
        </aside>
      </div>

      {/* Mobile navigation uses real route links */}
      <nav className="fixed inset-x-0 bottom-0 z-30 flex h-14 items-center justify-around border-t border-zinc-200 bg-white/95 px-2 backdrop-blur-sm dark:border-zinc-800 dark:bg-zinc-950/95 md:hidden">
        <Link href="/" className="flex min-h-[44px] min-w-[44px] flex-col items-center justify-center text-[11px] font-medium text-blue-600 dark:text-blue-400">
          <Home className="h-5 w-5" />
          <span>Feed</span>
        </Link>
        <Link href="/explore" className="flex min-h-[44px] min-w-[44px] flex-col items-center justify-center text-[11px] font-medium text-zinc-500">
          <Compass className="h-5 w-5" />
          <span>Explore</span>
        </Link>
        <Link href="/notifications" className="flex min-h-[44px] min-w-[44px] flex-col items-center justify-center text-[11px] font-medium text-zinc-500">
          <Bell className="h-5 w-5" />
          <span>Alerts</span>
        </Link>
        <Link href="/messages" className="flex min-h-[44px] min-w-[44px] flex-col items-center justify-center text-[11px] font-medium text-zinc-500">
          <MessageSquare className="h-5 w-5" />
          <span>Chat</span>
        </Link>
        {currentUser ? (
          <Link href={`/profile/${encodeURIComponent(currentUser.username)}`} className="flex min-h-[44px] min-w-[44px] flex-col items-center justify-center text-[11px] font-medium text-zinc-500">
            <User className="h-5 w-5" />
            <span>Profile</span>
          </Link>
        ) : (
          <Link href="/login" className="flex min-h-[44px] min-w-[44px] flex-col items-center justify-center text-[11px] font-medium text-zinc-500">
            <User className="h-5 w-5" />
            <span>Log in</span>
          </Link>
        )}
      </nav>

      {/* New-post modal */}
      {composerModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-zinc-950/60 p-4 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-xl space-y-2">
            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => setComposerModalOpen(false)}
                className="rounded-full bg-white p-2 text-zinc-700 shadow dark:bg-zinc-900 dark:text-zinc-200"
                aria-label="Close new post"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <PostComposer
              currentUser={currentUser}
              token={token}
              onRequireAuth={() => {
                setComposerModalOpen(false);
                router.push("/signup");
              }}
              onPostCreated={(newPost) => {
                setPosts((previous) =>
                  previous.some((post) => post.id === newPost.id)
                    ? previous
                    : [newPost, ...previous]
                );
                setComposerModalOpen(false);
              }}
            />
          </div>
        </div>
      )}

      {/* Share / repost modal */}
      {shareTarget && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-zinc-950/60 p-4 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-lg overflow-hidden rounded-2xl border border-zinc-200 bg-white shadow-xl dark:border-zinc-800 dark:bg-zinc-900">
            <div className="flex items-center justify-between border-b border-zinc-200 px-5 py-3.5 dark:border-zinc-800">
              <h2 className="flex items-center gap-2 text-sm font-semibold">
                <Repeat2 className="h-4 w-4 text-emerald-600" />
                <span>Share to your feed</span>
              </h2>
              <button
                type="button"
                onClick={() => {
                  setShareTarget(null);
                  setShareNote("");
                }}
                className="rounded-lg p-1 text-zinc-500 hover:bg-zinc-100 dark:hover:bg-zinc-800"
                aria-label="Close share dialog"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleShareSubmit} className="space-y-4 p-5">
              <textarea
                rows={3}
                maxLength={400}
                value={shareNote}
                onChange={(event) => setShareNote(event.target.value)}
                placeholder="Add an optional comment about why you're sharing this..."
                className="w-full resize-none rounded-lg border border-zinc-200 bg-zinc-50 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-600 dark:border-zinc-700 dark:bg-zinc-950"
              />

              <div className="rounded-lg border border-zinc-200 bg-zinc-50 p-3 text-xs dark:border-zinc-800 dark:bg-zinc-950/60">
                <p className="font-semibold text-zinc-900 dark:text-zinc-100">
                  {shareTarget.author.displayName}{" "}
                  <span className="font-normal text-zinc-500">
                    @{shareTarget.author.username}
                  </span>
                </p>
                {shareTarget.content && (
                  <p className="mt-1 line-clamp-3 text-zinc-600 dark:text-zinc-400">
                    {shareTarget.content}
                  </p>
                )}
              </div>

              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setShareTarget(null);
                    setShareNote("");
                  }}
                  className="rounded-lg border border-zinc-200 px-4 py-2 text-xs font-medium dark:border-zinc-700"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={sharing}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700 disabled:opacity-60"
                >
                  {sharing && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                  <span>Share Post</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Fullscreen media preview */}
      {lightbox && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-4"
          onClick={() => setLightbox(null)}
          role="dialog"
          aria-modal="true"
        >
          <button
            type="button"
            onClick={() => setLightbox(null)}
            aria-label="Close image preview"
            className="absolute right-4 top-4 rounded-full bg-zinc-900/80 p-2 text-white hover:bg-zinc-800"
          >
            <X className="h-5 w-5" />
          </button>
          <img
            src={lightbox.url}
            alt={lightbox.alt}
            referrerPolicy="no-referrer"
            onClick={(event) => event.stopPropagation()}
            className="max-h-[90vh] max-w-full rounded-lg object-contain"
          />
        </div>
      )}

      {/* Toast feedback */}
      {toast && (
        <div className="fixed bottom-18 right-4 z-40 rounded-lg border border-zinc-800 bg-zinc-950 px-4 py-2.5 text-xs font-medium text-white shadow-lg dark:border-zinc-300 dark:bg-zinc-100 dark:text-zinc-950 sm:right-6 md:bottom-6">
          {toast.text}
        </div>
      )}
    </div>
  );
}
