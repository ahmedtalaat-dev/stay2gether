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
  Sun,
  User,
  UserCheck,
  UserPlus,
  X,
} from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState, type FormEvent, type ReactNode } from "react";
import { useAuth } from "../context/AuthContext";
import { AuthModal } from "./AuthModal";
import { Avatar } from "./Avatar";
import { PostComposer } from "./PostComposer";

export function AppShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const {
    token,
    currentUser,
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
    users,
    notifications,
    conversations,
    onlineUserIds,
    setPosts,
    handleAuthSuccess,
    handleLogout,
    handleOpenProfile,
    handleFollowToggle,
    handleSharePost,
  } = useAuth();

  const [shareNote, setShareNote] = useState("");
  const [sharing, setSharing] = useState(false);

  const safeNotifications = Array.isArray(notifications) ? notifications : [];
  const safeConversations = Array.isArray(conversations) ? conversations : [];
  const safeUsers = Array.isArray(users) ? users : [];

  const unreadNotificationsCount = safeNotifications.filter(
    (n) => !n.isRead,
  ).length;
  const unreadMessagesCount = safeConversations.reduce(
    (acc, c) => acc + (c.unreadCount || 0),
    0,
  );
  const suggestedCreators = safeUsers
    .filter((u) => u.id !== currentUser?.id)
    .slice(0, 5);

  const isAuthRoute = pathname === "/login" || pathname === "/signup";

  const handleShareSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!shareTarget) return;
    setSharing(true);
    try {
      await handleSharePost(shareTarget.id, shareNote);
      setShareTarget(null);
      setShareNote("");
    } finally {
      setSharing(false);
    }
  };

  return (
    <div className="min-h-screen bg-zinc-50 dark:bg-zinc-950 text-zinc-950 dark:text-zinc-50 pb-20 md:pb-10">
      {/* Strict 3-Zone Top Bar Contract */}
      <header className="sticky top-0 z-30 bg-white/95 dark:bg-zinc-950/95 backdrop-blur-sm border-b border-zinc-200 dark:border-zinc-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-8">
          {/* Zone 1: Single text element wordmark */}
          <Link
            href="/"
            className="text-lg font-bold tracking-tight text-zinc-950 dark:text-zinc-50 whitespace-nowrap shrink-0"
          >
            Stay2Gether
          </Link>

          {/* Zone 2: 4 single-line nav links */}
          <nav className="hidden md:flex items-center gap-6 text-sm font-medium">
            <Link
              href="/"
              className={`py-1 whitespace-nowrap shrink-0 border-b-2 transition-colors ${
                pathname === "/"
                  ? "border-blue-600 text-zinc-950 dark:text-zinc-50"
                  : "border-transparent text-zinc-600 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-zinc-100"
              }`}
            >
              Feed
            </Link>
            <Link
              href="/explore"
              className={`py-1 whitespace-nowrap shrink-0 border-b-2 transition-colors ${
                pathname === "/explore"
                  ? "border-blue-600 text-zinc-950 dark:text-zinc-50"
                  : "border-transparent text-zinc-600 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-zinc-100"
              }`}
            >
              Explore
            </Link>
            <Link
              href="/notifications"
              className={`py-1 whitespace-nowrap shrink-0 border-b-2 transition-colors ${
                pathname === "/notifications"
                  ? "border-blue-600 text-zinc-950 dark:text-zinc-50"
                  : "border-transparent text-zinc-600 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-zinc-100"
              }`}
            >
              Notifications
              {unreadNotificationsCount > 0 && (
                <span className="ml-1.5 font-mono tabular-nums text-xs text-blue-600 dark:text-blue-400">
                  {unreadNotificationsCount}
                </span>
              )}
            </Link>
            <Link
              href="/messages"
              className={`py-1 whitespace-nowrap shrink-0 border-b-2 transition-colors ${
                pathname === "/messages"
                  ? "border-blue-600 text-zinc-950 dark:text-zinc-50"
                  : "border-transparent text-zinc-600 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-zinc-100"
              }`}
            >
              Messages
              {unreadMessagesCount > 0 && (
                <span className="ml-1.5 font-mono tabular-nums text-xs text-blue-600 dark:text-blue-400">
                  {unreadMessagesCount}
                </span>
              )}
            </Link>
          </nav>

          {/* Zone 3: 1 primary action */}
          <div className="shrink-0">
            {currentUser ? (
              <button
                type="button"
                onClick={() => setComposerModalOpen(true)}
                className="px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold whitespace-nowrap shrink-0 transition-colors inline-flex items-center gap-1.5"
              >
                <Plus className="w-4 h-4" />
                <span>New Post</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setAuthModalMode("signup")}
                className="px-4 py-2 rounded-lg bg-zinc-950 dark:bg-zinc-50 text-white dark:text-zinc-950 hover:opacity-90 text-xs font-semibold whitespace-nowrap shrink-0 transition-opacity"
              >
                Sign Up
              </button>
            )}
          </div>
        </div>
      </header>

      {isAuthRoute ? (
        <main className="max-w-7xl mx-auto px-4 sm:px-6 pt-10">{children}</main>
      ) : (
        <div className="max-w-7xl mx-auto px-4 sm:px-6 pt-6 grid grid-cols-1 md:grid-cols-[220px_1fr] xl:grid-cols-[240px_1fr_300px] gap-6 items-start">
          {/* Left Navigation & Workspace Rail */}
          <aside className="hidden md:flex flex-col gap-4 sticky top-22">
            <div className="rounded-xl bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 p-2 space-y-1">
              <Link
                href="/"
                className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                  pathname === "/"
                    ? "bg-zinc-100 dark:bg-zinc-800 text-zinc-950 dark:text-zinc-50"
                    : "text-zinc-600 dark:text-zinc-400 hover:bg-zinc-50 dark:hover:bg-zinc-800/50"
                }`}
              >
                <Home className="w-4 h-4" />
                <span>Home Feed</span>
              </Link>
              <Link
                href="/explore"
                className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                  pathname === "/explore"
                    ? "bg-zinc-100 dark:bg-zinc-800 text-zinc-950 dark:text-zinc-50"
                    : "text-zinc-600 dark:text-zinc-400 hover:bg-zinc-50 dark:hover:bg-zinc-800/50"
                }`}
              >
                <Compass className="w-4 h-4" />
                <span>Explore</span>
              </Link>
              <Link
                href="/notifications"
                className={`w-full flex items-center justify-between px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                  pathname === "/notifications"
                    ? "bg-zinc-100 dark:bg-zinc-800 text-zinc-950 dark:text-zinc-50"
                    : "text-zinc-600 dark:text-zinc-400 hover:bg-zinc-50 dark:hover:bg-zinc-800/50"
                }`}
              >
                <span className="flex items-center gap-3">
                  <Bell className="w-4 h-4" />
                  <span>Notifications</span>
                </span>
                {unreadNotificationsCount > 0 && (
                  <span className="text-xs font-mono tabular-nums font-semibold text-blue-600 dark:text-blue-400">
                    {unreadNotificationsCount}
                  </span>
                )}
              </Link>
              <Link
                href="/messages"
                className={`w-full flex items-center justify-between px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                  pathname === "/messages"
                    ? "bg-zinc-100 dark:bg-zinc-800 text-zinc-950 dark:text-zinc-50"
                    : "text-zinc-600 dark:text-zinc-400 hover:bg-zinc-50 dark:hover:bg-zinc-800/50"
                }`}
              >
                <span className="flex items-center gap-3">
                  <MessageSquare className="w-4 h-4" />
                  <span>Messages</span>
                </span>
                {unreadMessagesCount > 0 && (
                  <span className="text-xs font-mono tabular-nums font-semibold text-blue-600 dark:text-blue-400">
                    {unreadMessagesCount}
                  </span>
                )}
              </Link>
              {currentUser && (
                <Link
                  href={`/profile/${encodeURIComponent(currentUser.username)}`}
                  className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                    pathname === `/profile/${currentUser.username}`
                      ? "bg-zinc-100 dark:bg-zinc-800 text-zinc-950 dark:text-zinc-50"
                      : "text-zinc-600 dark:text-zinc-400 hover:bg-zinc-50 dark:hover:bg-zinc-800/50"
                  }`}
                >
                  <User className="w-4 h-4" />
                  <span>Profile</span>
                </Link>
              )}
            </div>

            {/* Account & Appearance Card */}
            <div className="rounded-xl bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 p-4 space-y-3">
              {currentUser ? (
                <>
                  <button
                    type="button"
                    onClick={() => handleOpenProfile(currentUser.username)}
                    className="w-full flex items-center gap-2.5 text-left group"
                  >
                    <Avatar
                      src={currentUser.avatarUrl}
                      name={currentUser.displayName}
                      size="sm"
                      isOnline={true}
                    />
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-zinc-950 dark:text-zinc-50 truncate group-hover:underline">
                        {currentUser.displayName}
                      </p>
                      <p className="text-xs text-zinc-500 truncate">
                        @{currentUser.username}
                      </p>
                    </div>
                  </button>
                  <div className="pt-2 border-t border-zinc-100 dark:border-zinc-800 flex items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => setDarkMode((d) => !d)}
                      className="inline-flex items-center gap-1.5 text-xs font-medium text-zinc-600 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-zinc-100"
                    >
                      {darkMode ? (
                        <Sun className="w-3.5 h-3.5" />
                      ) : (
                        <Moon className="w-3.5 h-3.5" />
                      )}
                      <span>{darkMode ? "Light" : "Dark"}</span>
                    </button>
                    <button
                      type="button"
                      onClick={handleLogout}
                      className="inline-flex items-center gap-1 text-xs font-medium text-zinc-500 hover:text-red-600 dark:hover:text-red-400"
                    >
                      <LogOut className="w-3.5 h-3.5" />
                      <span>Sign out</span>
                    </button>
                  </div>
                </>
              ) : (
                <div className="space-y-2.5">
                  <p className="text-xs text-zinc-600 dark:text-zinc-400">
                    Sign in to post updates, upload photos/videos, and chat
                    live.
                  </p>
                  <div className="grid grid-cols-2 gap-2">
                    <Link
                      href="/login"
                      className="py-2 px-3 rounded-lg border border-zinc-200 dark:border-zinc-700 text-xs font-semibold text-center hover:bg-zinc-50 dark:hover:bg-zinc-800 transition-colors"
                    >
                      Log In
                    </Link>
                    <Link
                      href="/signup"
                      className="py-2 px-3 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold text-center transition-colors"
                    >
                      Sign Up
                    </Link>
                  </div>
                  <button
                    type="button"
                    onClick={() => setDarkMode((d) => !d)}
                    className="w-full pt-2 border-t border-zinc-100 dark:border-zinc-800 flex items-center justify-center gap-1.5 text-xs font-medium text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-100"
                  >
                    {darkMode ? (
                      <Sun className="w-3.5 h-3.5" />
                    ) : (
                      <Moon className="w-3.5 h-3.5" />
                    )}
                    <span>{darkMode ? "Light theme" : "Dark theme"}</span>
                  </button>
                </div>
              )}
            </div>
          </aside>

          {/* Main Viewport */}
          <main className="min-w-0">{children}</main>

          {/* Right Discovery Rail */}
          <aside className="hidden xl:flex flex-col gap-4 sticky top-22">
            <div className="rounded-xl bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 p-4">
              <div className="flex items-center justify-between mb-3">
                <h2 className="text-sm font-semibold text-zinc-950 dark:text-zinc-50">
                  Who to follow
                </h2>
                <Link
                  href="/explore"
                  className="text-xs font-medium text-blue-600 dark:text-blue-400 hover:underline"
                >
                  See all
                </Link>
              </div>

              <div className="space-y-3">
                {suggestedCreators.map((u) => (
                  <div
                    key={u.id}
                    className="flex items-center justify-between gap-2.5"
                  >
                    <button
                      type="button"
                      onClick={() => handleOpenProfile(u.username)}
                      className="flex items-center gap-2.5 text-left min-w-0 group"
                    >
                      <Avatar
                        src={u.avatarUrl}
                        name={u.displayName}
                        size="sm"
                        isOnline={onlineUserIds.has(u.id)}
                      />
                      <div className="min-w-0">
                        <p className="text-xs font-semibold text-zinc-950 dark:text-zinc-50 truncate group-hover:underline">
                          {u.displayName}
                        </p>
                        <p className="text-[11px] text-zinc-500 truncate">
                          @{u.username}
                        </p>
                      </div>
                    </button>

                    <button
                      type="button"
                      onClick={() => handleFollowToggle(u.id)}
                      className={`px-2.5 py-1 rounded-lg text-xs font-semibold shrink-0 transition-colors inline-flex items-center gap-1 ${
                        u.isFollowing
                          ? "bg-zinc-100 dark:bg-zinc-800 text-zinc-800 dark:text-zinc-200"
                          : "bg-zinc-950 dark:bg-zinc-50 text-white dark:text-zinc-950 hover:opacity-90"
                      }`}
                    >
                      {u.isFollowing ? (
                        <>
                          <UserCheck className="w-3 h-3" />
                          <span>Following</span>
                        </>
                      ) : (
                        <>
                          <UserPlus className="w-3 h-3" />
                          <span>Follow</span>
                        </>
                      )}
                    </button>
                  </div>
                ))}
              </div>
            </div>

            {/* Live Network Presence */}
            <div className="rounded-xl bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 p-4">
              <h2 className="text-sm font-semibold text-zinc-950 dark:text-zinc-50 mb-1">
                Live Connections
              </h2>
              <p className="text-xs text-zinc-500 dark:text-zinc-400">
                <span className="font-mono tabular-nums font-semibold text-zinc-900 dark:text-zinc-100">
                  {onlineUserIds.size}
                </span>{" "}
                {onlineUserIds.size === 1 ? "member" : "members"} connected via
                WebSocket right now.
              </p>
            </div>
          </aside>
        </div>
      )}

      {/* Mobile Bottom Navigation Bar */}
      <nav className="md:hidden fixed bottom-0 inset-x-0 z-30 bg-white/95 dark:bg-zinc-950/95 backdrop-blur-sm border-t border-zinc-200 dark:border-zinc-800 h-14 flex items-center justify-around px-2">
        <Link
          href="/"
          className={`flex flex-col items-center justify-center min-w-[44px] min-h-[44px] text-[11px] font-medium ${
            pathname === "/"
              ? "text-blue-600 dark:text-blue-400"
              : "text-zinc-500"
          }`}
        >
          <Home className="w-5 h-5" />
          <span>Feed</span>
        </Link>
        <Link
          href="/explore"
          className={`flex flex-col items-center justify-center min-w-[44px] min-h-[44px] text-[11px] font-medium ${
            pathname === "/explore"
              ? "text-blue-600 dark:text-blue-400"
              : "text-zinc-500"
          }`}
        >
          <Compass className="w-5 h-5" />
          <span>Explore</span>
        </Link>
        <Link
          href="/notifications"
          className={`flex flex-col items-center justify-center min-w-[44px] min-h-[44px] text-[11px] font-medium relative ${
            pathname === "/notifications"
              ? "text-blue-600 dark:text-blue-400"
              : "text-zinc-500"
          }`}
        >
          <Bell className="w-5 h-5" />
          <span>
            Alerts
            {unreadNotificationsCount > 0
              ? ` (${unreadNotificationsCount})`
              : ""}
          </span>
        </Link>
        <Link
          href="/messages"
          className={`flex flex-col items-center justify-center min-w-[44px] min-h-[44px] text-[11px] font-medium ${
            pathname === "/messages"
              ? "text-blue-600 dark:text-blue-400"
              : "text-zinc-500"
          }`}
        >
          <MessageSquare className="w-5 h-5" />
          <span>
            Chat{unreadMessagesCount > 0 ? ` (${unreadMessagesCount})` : ""}
          </span>
        </Link>
        <button
          type="button"
          onClick={() => {
            if (currentUser) handleOpenProfile(currentUser.username);
            else router.push("/signup");
          }}
          className={`flex flex-col items-center justify-center min-w-[44px] min-h-[44px] text-[11px] font-medium ${
            pathname.startsWith("/profile")
              ? "text-blue-600 dark:text-blue-400"
              : "text-zinc-500"
          }`}
        >
          <User className="w-5 h-5" />
          <span>{currentUser ? "Profile" : "Join"}</span>
        </button>
      </nav>

      {/* Auth Modal */}
      {authModalMode && (
        <AuthModal
          initialMode={authModalMode}
          onClose={() => setAuthModalMode(null)}
          onSuccess={handleAuthSuccess}
        />
      )}

      {/* Composer Modal */}
      {composerModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-zinc-950/60 backdrop-blur-xs p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-xl space-y-2">
            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => setComposerModalOpen(false)}
                className="p-2 rounded-full bg-white dark:bg-zinc-900 text-zinc-700 dark:text-zinc-200 shadow"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <PostComposer
              currentUser={currentUser}
              token={token}
              onRequireAuth={() => {
                setComposerModalOpen(false);
                setAuthModalMode("signup");
              }}
              onPostCreated={(newPost) => {
                setPosts((prev) =>
                  prev.some((p) => p.id === newPost.id)
                    ? prev
                    : [newPost, ...prev],
                );
                setComposerModalOpen(false);
                router.push("/");
              }}
            />
          </div>
        </div>
      )}

      {/* Share / Repost Modal */}
      {shareTarget && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-zinc-950/60 backdrop-blur-xs p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-lg rounded-2xl bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 shadow-xl overflow-hidden">
            <div className="px-5 py-3.5 border-b border-zinc-200 dark:border-zinc-800 flex items-center justify-between">
              <h2 className="text-sm font-semibold text-zinc-950 dark:text-zinc-50 flex items-center gap-2">
                <Repeat2 className="w-4 h-4 text-emerald-600" />
                <span>Share to your feed</span>
              </h2>
              <button
                type="button"
                onClick={() => {
                  setShareTarget(null);
                  setShareNote("");
                }}
                className="p-1 rounded-lg text-zinc-500 hover:bg-zinc-100 dark:hover:bg-zinc-800"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleShareSubmit} className="p-5 space-y-4">
              <textarea
                rows={3}
                maxLength={400}
                value={shareNote}
                onChange={(e) => setShareNote(e.target.value)}
                placeholder="Add an optional comment about why you're sharing this..."
                className="w-full px-3 py-2 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 text-sm focus:outline-none focus:ring-2 focus:ring-blue-600 resize-none"
              />

              <div className="rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950/60 p-3 text-xs">
                <p className="font-semibold text-zinc-900 dark:text-zinc-100">
                  {shareTarget.author.displayName}{" "}
                  <span className="font-normal text-zinc-500">
                    @{shareTarget.author.username}
                  </span>
                </p>
                {shareTarget.content && (
                  <p className="mt-1 text-zinc-600 dark:text-zinc-400 line-clamp-3">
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
                  className="px-4 py-2 rounded-lg border border-zinc-200 dark:border-zinc-700 text-xs font-medium"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={sharing}
                  className="px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold inline-flex items-center gap-1.5"
                >
                  {sharing && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  <span>Share Post</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Fullscreen Media Lightbox */}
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
            className="absolute top-4 right-4 p-2 rounded-full bg-zinc-900/80 text-white hover:bg-zinc-800"
          >
            <X className="w-5 h-5" />
          </button>
          <img
            src={lightbox.url}
            alt={lightbox.alt}
            referrerPolicy="no-referrer"
            onClick={(e) => e.stopPropagation()}
            className="max-w-full max-h-[90vh] rounded-lg object-contain"
          />
        </div>
      )}

      {/* Live Real-Time Toast */}
      {toast && (
        <div className="fixed bottom-18 md:bottom-6 right-4 sm:right-6 z-40 rounded-lg bg-zinc-950 dark:bg-zinc-100 text-white dark:text-zinc-950 px-4 py-2.5 text-xs font-medium shadow-lg border border-zinc-800 dark:border-zinc-300">
          {toast.text}
        </div>
      )}
    </div>
  );
}
