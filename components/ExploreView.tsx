"use client";

import { Mail, Search, UserCheck, UserPlus } from "lucide-react";
import { useState } from "react";
import type { PostItem, UserProfile } from "../types/index.ts";
import { Avatar } from "./Avatar";
import { PostCard } from "./PostCard";

interface ExploreViewProps {
  users: UserProfile[];
  posts: PostItem[];
  currentUser: UserProfile | null;
  token: string | null;
  onlineUserIds: Set<string>;
  onRequireAuth: () => void;
  onFollowToggle: (userId: string) => void;
  onOpenProfile: (username: string) => void;
  onStartChatWith: (userId: string) => void;
  onOpenImage: (url: string, alt: string) => void;
  onOpenShareModal: (post: PostItem) => void;
  onPostDeleted: (postId: string) => void;
  onPostUpdated: (
    postId: string,
    updater: (prev: PostItem) => PostItem,
  ) => void;
}

export function ExploreView({
  users,
  posts,
  currentUser,
  token,
  onlineUserIds,
  onRequireAuth,
  onFollowToggle,
  onOpenProfile,
  onStartChatWith,
  onOpenImage,
  onOpenShareModal,
  onPostDeleted,
  onPostUpdated,
}: ExploreViewProps) {
  const [query, setQuery] = useState("");
  const [scope, setScope] = useState<"people" | "media">("people");

  const q = query.trim().toLowerCase();
  const filteredUsers = users.filter(
    (u) =>
      !q ||
      u.displayName.toLowerCase().includes(q) ||
      u.username.toLowerCase().includes(q) ||
      u.bio.toLowerCase().includes(q),
  );

  const filteredPosts = posts.filter((p) => {
    const matchesSearch =
      !q ||
      p.content.toLowerCase().includes(q) ||
      p.author.displayName.toLowerCase().includes(q) ||
      p.author.username.toLowerCase().includes(q);
    return scope === "media"
      ? Boolean(p.mediaUrl) && matchesSearch
      : matchesSearch;
  });

  return (
    <div className="space-y-5">
      <div className="rounded-xl bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h1 className="text-lg font-semibold text-zinc-950 dark:text-zinc-50">
            Explore
          </h1>
          <div className="flex items-center gap-1 p-1 rounded-lg bg-zinc-100 dark:bg-zinc-800">
            <button
              type="button"
              onClick={() => setScope("people")}
              className={`px-3 py-1 rounded-md text-xs font-medium transition-colors ${
                scope === "people"
                  ? "bg-white dark:bg-zinc-900 text-zinc-950 dark:text-zinc-50 shadow-xs"
                  : "text-zinc-600 dark:text-zinc-400"
              }`}
            >
              People
            </button>
            <button
              type="button"
              onClick={() => setScope("media")}
              className={`px-3 py-1 rounded-md text-xs font-medium transition-colors ${
                scope === "media"
                  ? "bg-white dark:bg-zinc-900 text-zinc-950 dark:text-zinc-50 shadow-xs"
                  : "text-zinc-600 dark:text-zinc-400"
              }`}
            >
              Media Posts
            </button>
          </div>
        </div>

        <div className="relative">
          <Search className="w-4 h-4 text-zinc-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search creators, handles, or topics..."
            className="w-full pl-10 pr-4 py-2 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 text-sm text-zinc-950 dark:text-zinc-50 focus:outline-none focus:ring-2 focus:ring-blue-600"
          />
        </div>
      </div>

      {scope === "people" ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {filteredUsers.map((u) => {
            const isMe = currentUser?.id === u.id;
            return (
              <div
                key={u.id}
                className="rounded-xl bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 p-5 flex flex-col justify-between gap-4"
              >
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <button
                      type="button"
                      onClick={() => onOpenProfile(u.username)}
                      className="flex items-center gap-3 text-left min-w-0"
                    >
                      <Avatar
                        src={u.avatarUrl}
                        name={u.displayName}
                        size="lg"
                        isOnline={onlineUserIds.has(u.id)}
                      />
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-zinc-950 dark:text-zinc-50 truncate hover:underline">
                          {u.displayName}
                        </p>
                        <p className="text-xs text-zinc-500 truncate">
                          @{u.username}
                        </p>
                      </div>
                    </button>
                  </div>

                  {u.bio && (
                    <p className="mt-3 text-xs leading-relaxed text-zinc-600 dark:text-zinc-400 line-clamp-3">
                      {u.bio}
                    </p>
                  )}
                </div>

                <div className="pt-3 border-t border-zinc-100 dark:border-zinc-800 flex items-center justify-between gap-2">
                  <span className="text-xs text-zinc-500">
                    <span className="font-mono tabular-nums font-semibold text-zinc-900 dark:text-zinc-100">
                      {u.followersCount}
                    </span>{" "}
                    followers ·{" "}
                    <span className="font-mono tabular-nums font-semibold text-zinc-900 dark:text-zinc-100">
                      {u.postsCount}
                    </span>{" "}
                    posts
                  </span>

                  {!isMe && (
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => {
                          if (!currentUser) onRequireAuth();
                          else onStartChatWith(u.id);
                        }}
                        aria-label={`Message ${u.displayName}`}
                        className="p-2 rounded-lg border border-zinc-200 dark:border-zinc-700 text-zinc-600 dark:text-zinc-300 hover:bg-zinc-50 dark:hover:bg-zinc-800 transition-colors"
                      >
                        <Mail className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          if (!currentUser) onRequireAuth();
                          else onFollowToggle(u.id);
                        }}
                        className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                          u.isFollowing
                            ? "bg-zinc-100 dark:bg-zinc-800 text-zinc-800 dark:text-zinc-200 hover:bg-zinc-200 dark:hover:bg-zinc-700"
                            : "bg-blue-600 hover:bg-blue-700 text-white"
                        }`}
                      >
                        {u.isFollowing ? (
                          <>
                            <UserCheck className="w-3.5 h-3.5" />
                            <span>Following</span>
                          </>
                        ) : (
                          <>
                            <UserPlus className="w-3.5 h-3.5" />
                            <span>Follow</span>
                          </>
                        )}
                      </button>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
          {filteredUsers.length === 0 && (
            <div className="sm:col-span-2 rounded-xl bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 p-8 text-center text-sm text-zinc-500">
              No matching profiles found.
            </div>
          )}
        </div>
      ) : (
        <div className="space-y-4">
          {filteredPosts.length === 0 ? (
            <div className="rounded-xl bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 p-8 text-center text-sm text-zinc-500">
              No media posts match your search.
            </div>
          ) : (
            filteredPosts.map((post) => (
              <PostCard
                key={post.id}
                post={post}
                currentUser={currentUser}
                token={token}
                onlineUserIds={onlineUserIds}
                onRequireAuth={onRequireAuth}
                onOpenProfile={onOpenProfile}
                onOpenImage={onOpenImage}
                onOpenShareModal={onOpenShareModal}
                onPostDeleted={onPostDeleted}
                onPostUpdated={(updater) => onPostUpdated(post.id, updater)}
              />
            ))
          )}
        </div>
      )}
    </div>
  );
}
