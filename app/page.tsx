"use client";

import { Loader2, Search } from "lucide-react";
import Link from "next/link";
import { PostCard } from "../components/PostCard";
import { PostComposer } from "../components/PostComposer";
import { useAuth } from "../context/AuthContext";

export default function HomePage() {
  const {
    token,
    currentUser,
    feedTab,
    setFeedTab,
    feedQuery,
    setFeedQuery,
    posts,
    setPosts,
    loadingPosts,
    highlightedPostId,
    onlineUserIds,
    setAuthModalMode,
    handleOpenProfile,
    setLightbox,
    setShareTarget,
  } = useAuth();

  return (
    <div className="space-y-4">
      {/* Feed Controls Toolbar */}
      <div className="rounded-xl bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 p-3 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-1 p-1 rounded-lg bg-zinc-100 dark:bg-zinc-800">
          <button
            type="button"
            onClick={() => setFeedTab("foryou")}
            className={`px-3.5 py-1.5 rounded-md text-xs font-medium transition-colors ${
              feedTab === "foryou"
                ? "bg-white dark:bg-zinc-900 text-zinc-950 dark:text-zinc-50 shadow-xs"
                : "text-zinc-600 dark:text-zinc-400"
            }`}
          >
            For You
          </button>
          <button
            type="button"
            onClick={() => {
              if (!currentUser) {
                setAuthModalMode("signup");
                return;
              }
              setFeedTab("following");
            }}
            className={`px-3.5 py-1.5 rounded-md text-xs font-medium transition-colors ${
              feedTab === "following"
                ? "bg-white dark:bg-zinc-900 text-zinc-950 dark:text-zinc-50 shadow-xs"
                : "text-zinc-600 dark:text-zinc-400"
            }`}
          >
            Following
          </button>
        </div>

        <div className="relative flex-1 min-w-[180px] max-w-xs">
          <Search className="w-3.5 h-3.5 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="search"
            value={feedQuery}
            onChange={(e) => setFeedQuery(e.target.value)}
            placeholder="Filter updates..."
            className="w-full pl-8 pr-3 py-1.5 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 text-xs focus:outline-none focus:ring-2 focus:ring-blue-600"
          />
        </div>
      </div>

      <PostComposer
        currentUser={currentUser}
        token={token}
        onRequireAuth={() => setAuthModalMode("signup")}
        onPostCreated={(newPost) => {
          setPosts((prev) =>
            prev.some((p) => p.id === newPost.id) ? prev : [newPost, ...prev],
          );
        }}
      />

      {loadingPosts ? (
        <div className="rounded-xl bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 p-10 flex items-center justify-center">
          <Loader2 className="w-6 h-6 animate-spin text-blue-600" />
        </div>
      ) : posts.length === 0 ? (
        <div className="rounded-xl bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 p-10 text-center">
          <p className="text-sm font-medium text-zinc-700 dark:text-zinc-300">
            {feedTab === "following"
              ? "No posts from people you follow yet"
              : "No updates match your filter"}
          </p>
          {feedTab === "following" && (
            <Link
              href="/explore"
              className="mt-4 inline-block px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold transition-colors"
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
              highlighted={highlightedPostId === post.id}
              onRequireAuth={() => setAuthModalMode("signup")}
              onOpenProfile={handleOpenProfile}
              onOpenImage={(url, alt) => setLightbox({ url, alt })}
              onOpenShareModal={(target) => setShareTarget(target)}
              onPostDeleted={(id) =>
                setPosts((prev) => prev.filter((p) => p.id !== id))
              }
              onPostUpdated={(updater) =>
                setPosts((prev) =>
                  prev.map((p) => (p.id === post.id ? updater(p) : p)),
                )
              }
            />
          ))}
        </div>
      )}
    </div>
  );
}
