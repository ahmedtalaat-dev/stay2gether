"use client";

import { Heart, MessageCircle, Repeat2, Trash2 } from "lucide-react";
import { useState, type FormEvent } from "react";
import { apiFetch, formatRelativeTime } from "../lib/api";
import type { PostItem, UserProfile } from "../types";
import { Avatar } from "./Avatar";

interface PostCardProps {
  post: PostItem;
  currentUser: UserProfile | null;
  token: string | null;
  onlineUserIds: Set<string>;
  highlighted?: boolean;
  onRequireAuth: () => void;
  onOpenProfile: (username: string) => void;
  onOpenImage: (url: string, alt: string) => void;
  onOpenShareModal: (post: PostItem) => void;
  onPostDeleted: (id: string) => void;
  onPostUpdated: (updater: (post: PostItem) => PostItem) => void;
}

export function PostCard({
  post,
  currentUser,
  token,
  onlineUserIds,
  highlighted,
  onRequireAuth,
  onOpenProfile,
  onOpenImage,
  onOpenShareModal,
  onPostDeleted,
  onPostUpdated,
}: PostCardProps) {
  const [comment, setComment] = useState("");
  const [showComments, setShowComments] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const toggleLike = async () => {
    if (!token) {
      onRequireAuth();
      return;
    }
    try {
      const response = await apiFetch<{ isLiked: boolean; likesCount: number }>(
        `/api/posts/${post.id}/like`,
        { method: "POST", token },
      );
      onPostUpdated((current) => ({
        ...current,
        isLiked: response.isLiked,
        likesCount: response.likesCount,
      }));
    } catch {
      // Leave the existing card state unchanged on API failure.
    }
  };

  const submitComment = async (event: FormEvent) => {
    event.preventDefault();
    if (!token) {
      onRequireAuth();
      return;
    }
    if (!comment.trim()) return;
    setSubmitting(true);
    try {
      await apiFetch(`/api/posts/${post.id}/comments`, {
        method: "POST",
        token,
        body: JSON.stringify({ content: comment.trim() }),
      });
      setComment("");
      setShowComments(true);
    } finally {
      setSubmitting(false);
    }
  };

  const deletePost = async () => {
    if (!token) return;
    try {
      await apiFetch(`/api/posts/${post.id}`, { method: "DELETE", token });
      onPostDeleted(post.id);
    } catch {
      // Keep the post visible if deletion fails.
    }
  };

  const embedded = post.originalPost;
  const displayPost = embedded || post;

  return (
    <article
      className={`rounded-xl border bg-white p-4 dark:bg-zinc-900 ${
        highlighted
          ? "border-blue-400 ring-2 ring-blue-100 dark:ring-blue-950"
          : "border-zinc-200 dark:border-zinc-800"
      }`}
    >
      {post.originalPost && (
        <p className="mb-3 flex items-center gap-1.5 text-xs font-medium text-zinc-500">
          <Repeat2 className="h-3.5 w-3.5" />
          Shared by @{post.author.username}
        </p>
      )}

      <div className="flex gap-3">
        <button type="button" onClick={() => onOpenProfile(displayPost.author.username)}>
          <Avatar
            src={displayPost.author.avatarUrl}
            name={displayPost.author.displayName}
            size="sm"
            isOnline={onlineUserIds.has(displayPost.author.id)}
          />
        </button>
        <div className="min-w-0 flex-1">
          <div className="flex items-start justify-between gap-2">
            <button type="button" onClick={() => onOpenProfile(displayPost.author.username)} className="min-w-0 text-left">
              <span className="text-sm font-semibold hover:underline">{displayPost.author.displayName}</span>{" "}
              <span className="text-xs text-zinc-500">@{displayPost.author.username}</span>
            </button>
            <div className="flex shrink-0 items-center gap-2">
              <time className="text-xs text-zinc-500">{formatRelativeTime(post.createdAt)}</time>
              {currentUser?.id === post.userId && (
                <button type="button" onClick={() => void deletePost()} aria-label="Delete post" className="text-zinc-400 hover:text-red-600">
                  <Trash2 className="h-4 w-4" />
                </button>
              )}
            </div>
          </div>

          {displayPost.content && <p className="mt-2 whitespace-pre-wrap break-words text-sm">{displayPost.content}</p>}

          {displayPost.mediaUrl && displayPost.mediaType === "image" && (
            <button type="button" onClick={() => onOpenImage(displayPost.mediaUrl!, displayPost.content || "Post image")} className="mt-3 block w-full overflow-hidden rounded-xl border border-zinc-200 dark:border-zinc-800">
              <img src={displayPost.mediaUrl} alt={displayPost.content || "Post image"} referrerPolicy="no-referrer" className="max-h-[560px] w-full object-cover" />
            </button>
          )}

          {post.originalPost && post.content && (
            <p className="mt-3 rounded-lg bg-zinc-50 px-3 py-2 text-sm dark:bg-zinc-950/60">{post.content}</p>
          )}

          <div className="mt-4 flex items-center gap-5 border-t border-zinc-100 pt-3 text-xs text-zinc-500 dark:border-zinc-800">
            <button type="button" onClick={() => void toggleLike()} className={`inline-flex items-center gap-1.5 ${post.isLiked ? "text-red-500" : "hover:text-red-500"}`}>
              <Heart className={`h-4 w-4 ${post.isLiked ? "fill-current" : ""}`} />
              {post.likesCount}
            </button>
            <button type="button" onClick={() => setShowComments((value) => !value)} className="inline-flex items-center gap-1.5 hover:text-blue-600">
              <MessageCircle className="h-4 w-4" />
              {post.commentsCount}
            </button>
            <button type="button" onClick={() => onOpenShareModal(post)} className="inline-flex items-center gap-1.5 hover:text-emerald-600">
              <Repeat2 className="h-4 w-4" />
              {post.sharesCount}
            </button>
          </div>

          {showComments && (
            <div className="mt-3 space-y-2 border-t border-zinc-100 pt-3 dark:border-zinc-800">
              {(post.comments || []).map((item) => (
                <div key={item.id} className="flex gap-2 text-xs">
                  <Avatar src={item.author.avatarUrl} name={item.author.displayName} size="xs" />
                  <div className="rounded-lg bg-zinc-50 px-2.5 py-1.5 dark:bg-zinc-950">
                    <span className="font-semibold">{item.author.displayName}</span>{" "}
                    <span>{item.content}</span>
                  </div>
                </div>
              ))}
              {token ? (
                <form onSubmit={submitComment} className="flex gap-2">
                  <input value={comment} onChange={(event) => setComment(event.target.value)} placeholder="Write a comment..." className="min-w-0 flex-1 rounded-lg border border-zinc-200 bg-zinc-50 px-3 py-2 text-xs outline-none focus:ring-2 focus:ring-blue-600 dark:border-zinc-700 dark:bg-zinc-950" />
                  <button type="submit" disabled={submitting || !comment.trim()} className="rounded-lg bg-blue-600 px-3 py-2 text-xs font-semibold text-white disabled:opacity-50">
                    Send
                  </button>
                </form>
              ) : (
                <button type="button" onClick={onRequireAuth} className="text-xs font-medium text-blue-600">Sign in to comment</button>
              )}
            </div>
          )}
        </div>
      </div>
    </article>
  );
}
