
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
      {/* Feed controls */}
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
                setAuthModalMode("signup");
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

      {/* Post composer */}
      <PostComposer
        currentUser={currentUser}
        token={token}
        onRequireAuth={() => setAuthModalMode("signup")}
        onPostCreated={(newPost) => {
          setPosts((previous) =>
            previous.some((post) => post.id === newPost.id)
              ? previous
              : [newPost, ...previous]
          );
        }}
      />

      {/* Posts */}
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
              className="mt-4 inline-block rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-blue-700"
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
              onPostDeleted={(id) => {
                setPosts((previous) =>
                  previous.filter((item) => item.id !== id)
                );
              }}
              onPostUpdated={(updater) => {
                setPosts((previous) =>
                  previous.map((item) =>
                    item.id === post.id ? updater(item) : item
                  )
                );
              }}
            />
          ))}
        </div>
      )}
    </div>
  );
}
