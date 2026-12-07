
"use client";

import {
  Check,
  Heart,
  Link2,
  MessageCircle,
  Repeat2,
  Send,
  Trash2,
} from "lucide-react";
import { useState, type FormEvent } from "react";
import { apiFetch, formatRelativeTime } from "../lib/api";
import type { CommentItem, PostItem, UserProfile } from "../types";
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
  onPostDeleted: (postId: string) => void;
  onPostUpdated: (updater: (prev: PostItem) => PostItem) => void;
}

export function PostCard({
  post,
  currentUser,
  token,
  onlineUserIds,
  highlighted = false,
  onRequireAuth,
  onOpenProfile,
  onOpenImage,
  onOpenShareModal,
  onPostDeleted,
  onPostUpdated,
}: PostCardProps) {
  const [commentsOpen, setCommentsOpen] = useState(false);
  const [commentText, setCommentText] = useState("");
  const [submittingComment, setSubmittingComment] = useState(false);
  const [copied, setCopied] = useState(false);
  const [imgBroken, setImgBroken] = useState(false);

  const isOwner = currentUser?.id === post.userId;
  const authorOnline = onlineUserIds.has(post.author.id);

  const handleLike = async () => {
    if (!token || !currentUser) {
      onRequireAuth();
      return;
    }

    const nextLiked = !post.isLiked;
    const optimisticCount = post.likesCount + (nextLiked ? 1 : -1);

    onPostUpdated((prev) => ({
      ...prev,
      isLiked: nextLiked,
      likesCount: Math.max(0, optimisticCount),
    }));

    try {
      const res = await apiFetch<{ isLiked: boolean; likesCount: number }>(
        `/api/posts/${post.id}/like`,
        { method: "POST", token },
      );

      onPostUpdated((prev) => ({
        ...prev,
        isLiked: res.isLiked,
        likesCount: res.likesCount,
      }));
    } catch {
      onPostUpdated((prev) => ({
        ...prev,
        isLiked: post.isLiked,
        likesCount: post.likesCount,
      }));
    }
  };

  const handleAddComment = async (e: FormEvent) => {
    e.preventDefault();

    if (!token || !currentUser) {
      onRequireAuth();
      return;
    }

    const clean = commentText.trim();
    if (!clean) return;

    setSubmittingComment(true);

    try {
      const res = await apiFetch<{ comment: CommentItem }>(
        `/api/posts/${post.id}/comments`,
        {
          method: "POST",
          token,
          body: JSON.stringify({ content: clean }),
        },
      );

      setCommentText("");

      onPostUpdated((prev) => {
        const existing = prev.comments || [];

        if (existing.some((comment) => comment.id === res.comment.id)) {
          return prev;
        }

        return {
          ...prev,
          commentsCount: prev.commentsCount + 1,
          comments: [...existing, res.comment],
        };
      });
    } finally {
      setSubmittingComment(false);
    }
  };

  const handleDeleteComment = async (commentId: string) => {
    if (!token) return;

    try {
      await apiFetch(`/api/comments/${commentId}`, {
        method: "DELETE",
        token,
      });

      onPostUpdated((prev) => ({
        ...prev,
        commentsCount: Math.max(0, prev.commentsCount - 1),
        comments: (prev.comments || []).filter(
          (comment) => comment.id !== commentId,
        ),
      }));
    } catch {
      // Keep the comment visible if deletion fails.
    }
  };

  const handleDeletePost = async () => {
    if (!token || !isOwner) return;

    try {
      await apiFetch(`/api/posts/${post.id}`, {
        method: "DELETE",
        token,
      });

      onPostDeleted(post.id);
    } catch {
      // Keep the post visible if deletion fails.
    }
  };

  const handleCopyLink = async () => {
    const shareUrl = `${window.location.origin}/?post=${post.id}`;

    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard may be unavailable in some browsers.
    }
  };

  return (
    <article
      id={`post-${post.id}`}
      className={`rounded-xl bg-white dark:bg-zinc-900 border transition-colors p-5 ${
        highlighted
          ? "border-blue-500 ring-2 ring-blue-500/20"
          : "border-zinc-200 dark:border-zinc-800"
      }`}
    >
      {post.originalPost && (
        <div className="mb-3 flex items-center gap-2 text-xs text-zinc-500 dark:text-zinc-400">
          <Repeat2 className="w-3.5 h-3.5 text-zinc-400" />
          <span>
            Shared by{" "}
            <button
              type="button"
              onClick={() => onOpenProfile(post.author.username)}
              className="font-medium text-zinc-700 dark:text-zinc-200 hover:underline"
            >
              {post.author.displayName}
            </button>
          </span>
        </div>
      )}

      <div className="flex items-start gap-3">
        <button
          type="button"
          onClick={() => onOpenProfile(post.author.username)}
          className="shrink-0 rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
        >
          <Avatar
            src={post.author.avatarUrl}
            name={post.author.displayName}
            size="md"
            isOnline={authorOnline}
          />
        </button>

        <div className="flex-1 min-w-0">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center flex-wrap gap-x-1.5 text-sm min-w-0">
              <button
                type="button"
                onClick={() => onOpenProfile(post.author.username)}
                className="font-semibold text-zinc-950 dark:text-zinc-50 hover:underline truncate"
              >
                {post.author.displayName}
              </button>

              <span className="text-zinc-500 dark:text-zinc-400 truncate">
                @{post.author.username}
              </span>

              <span
                className="text-zinc-400 dark:text-zinc-600"
                aria-hidden="true"
              >
                ·
              </span>

              <time
                dateTime={post.createdAt}
                className="text-xs font-mono tabular-nums text-zinc-500 dark:text-zinc-400"
              >
                {formatRelativeTime(post.createdAt)}
              </time>
            </div>

            {isOwner && (
              <button
                type="button"
                onClick={() => void handleDeletePost()}
                aria-label="Delete post"
                className="p-1.5 rounded-lg text-zinc-400 hover:text-red-600 dark:hover:text-red-400 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            )}
          </div>

          {post.content && (
            <p className="mt-2 text-sm sm:text-[15px] leading-relaxed text-zinc-800 dark:text-zinc-200 whitespace-pre-wrap break-words">
              {post.content}
            </p>
          )}

          {post.mediaUrl && (
            <div className="mt-3 rounded-lg overflow-hidden border border-zinc-200 dark:border-zinc-800 bg-zinc-100 dark:bg-zinc-950">
              {post.mediaType === "video" ? (
                <video
                  src={post.mediaUrl}
                  controls
                  playsInline
                  className="w-full max-h-[440px] object-contain bg-black"
                />
              ) : imgBroken ? (
                <div className="h-48 flex items-center justify-center text-xs text-zinc-500">
                  Media unavailable
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() =>
                    onOpenImage(
                      post.mediaUrl!,
                      `${post.author.displayName} post media`,
                    )
                  }
                  className="block w-full text-left focus:outline-none"
                >
                  <img
                    src={post.mediaUrl}
                    alt={`Post by ${post.author.displayName}`}
                    referrerPolicy="no-referrer"
                    onError={() => setImgBroken(true)}
                    className="w-full max-h-[460px] object-cover hover:opacity-95 transition-opacity"
                  />
                </button>
              )}
            </div>
          )}

          {post.originalPost && (
            <div className="mt-3 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950/60 p-3.5">
              <div className="flex items-center gap-2 text-xs">
                <Avatar
                  src={post.originalPost.author.avatarUrl}
                  name={post.originalPost.author.displayName}
                  size="xs"
                />

                <button
                  type="button"
                  onClick={() =>
                    onOpenProfile(post.originalPost!.author.username)
                  }
                  className="font-semibold text-zinc-900 dark:text-zinc-100 hover:underline"
                >
                  {post.originalPost.author.displayName}
                </button>

                <span className="text-zinc-500">
                  @{post.originalPost.author.username}
                </span>

                <span aria-hidden="true" className="text-zinc-400">
                  ·
                </span>

                <span className="font-mono tabular-nums text-zinc-500">
                  {formatRelativeTime(post.originalPost.createdAt)}
                </span>
              </div>

              {post.originalPost.content && (
                <p className="mt-2 text-sm text-zinc-700 dark:text-zinc-300 whitespace-pre-wrap">
                  {post.originalPost.content}
                </p>
              )}

              {post.originalPost.mediaUrl &&
                post.originalPost.mediaType !== "video" && (
                  <img
                    src={post.originalPost.mediaUrl}
                    alt={`Shared media by ${post.originalPost.author.displayName}`}
                    referrerPolicy="no-referrer"
                    className="mt-2.5 w-full max-h-64 object-cover rounded-md border border-zinc-200 dark:border-zinc-800"
                  />
                )}

              {post.originalPost.mediaUrl &&
                post.originalPost.mediaType === "video" && (
                  <video
                    src={post.originalPost.mediaUrl}
                    controls
                    playsInline
                    className="mt-2.5 w-full max-h-64 rounded-md bg-black"
                  />
                )}
            </div>
          )}

          <div className="mt-4 flex items-center justify-between max-w-md text-zinc-500 dark:text-zinc-400">
            <button
              type="button"
              onClick={() => void handleLike()}
              className={`inline-flex items-center gap-1.5 py-1.5 px-2 -ml-2 rounded-lg text-xs font-medium transition-colors ${
                post.isLiked
                  ? "text-rose-600 dark:text-rose-400 bg-rose-50 dark:bg-rose-950/40"
                  : "hover:text-rose-600 dark:hover:text-rose-400 hover:bg-zinc-100 dark:hover:bg-zinc-800"
              }`}
            >
              <Heart
                className={`w-4 h-4 ${post.isLiked ? "fill-current" : ""}`}
              />
              <span className="font-mono tabular-nums">
                {post.likesCount}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setCommentsOpen((open) => !open)}
              className={`inline-flex items-center gap-1.5 py-1.5 px-2 rounded-lg text-xs font-medium transition-colors ${
                commentsOpen
                  ? "text-blue-600 dark:text-blue-400 bg-blue-50 dark:bg-blue-950/40"
                  : "hover:text-blue-600 dark:hover:text-blue-400 hover:bg-zinc-100 dark:hover:bg-zinc-800"
              }`}
            >
              <MessageCircle className="w-4 h-4" />
              <span className="font-mono tabular-nums">
                {post.commentsCount}
              </span>
            </button>

            <button
              type="button"
              onClick={() => {
                if (!token || !currentUser) {
                  onRequireAuth();
                } else {
                  onOpenShareModal(post);
                }
              }}
              className={`inline-flex items-center gap-1.5 py-1.5 px-2 rounded-lg text-xs font-medium transition-colors ${
                post.isSharedByMe
                  ? "text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/40"
                  : "hover:text-emerald-600 dark:hover:text-emerald-400 hover:bg-zinc-100 dark:hover:bg-zinc-800"
              }`}
            >
              <Repeat2 className="w-4 h-4" />
              <span className="font-mono tabular-nums">
                {post.sharesCount}
              </span>
            </button>

            <button
              type="button"
              onClick={() => void handleCopyLink()}
              className="inline-flex items-center gap-1.5 py-1.5 px-2 rounded-lg text-xs font-medium hover:text-zinc-900 dark:hover:text-zinc-100 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors"
            >
              {copied ? (
                <>
                  <Check className="w-4 h-4 text-emerald-600" />
                  <span className="text-emerald-600">Copied</span>
                </>
              ) : (
                <>
                  <Link2 className="w-4 h-4" />
                  <span>Copy</span>
                </>
              )}
            </button>
          </div>

          {commentsOpen && (
            <div className="mt-4 pt-4 border-t border-zinc-100 dark:border-zinc-800 space-y-3">
              {(post.comments || []).length === 0 ? (
                <p className="text-xs text-zinc-500">
                  No comments yet. Start the discussion.
                </p>
              ) : (
                <div className="space-y-3">
                  {(post.comments || []).map((cmt) => (
                    <div key={cmt.id} className="flex items-start gap-2.5">
                      <button
                        type="button"
                        onClick={() => onOpenProfile(cmt.author.username)}
                        className="shrink-0"
                      >
                        <Avatar
                          src={cmt.author.avatarUrl}
                          name={cmt.author.displayName}
                          size="xs"
                        />
                      </button>

                      <div className="flex-1 min-w-0 bg-zinc-50 dark:bg-zinc-950/60 rounded-lg px-3 py-2 border border-zinc-200/70 dark:border-zinc-800">
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-1.5 text-xs">
                            <button
                              type="button"
                              onClick={() =>
                                onOpenProfile(cmt.author.username)
                              }
                              className="font-semibold text-zinc-900 dark:text-zinc-100 hover:underline"
                            >
                              {cmt.author.displayName}
                            </button>

                            <span className="text-zinc-400">·</span>

                            <span className="font-mono tabular-nums text-zinc-500">
                              {formatRelativeTime(cmt.createdAt)}
                            </span>
                          </div>

                          {(currentUser?.id === cmt.userId || isOwner) && (
                            <button
                              type="button"
                              onClick={() =>
                                void handleDeleteComment(cmt.id)
                              }
                              aria-label="Delete comment"
                              className="text-zinc-400 hover:text-red-600 transition-colors"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>

                        <p className="mt-1 text-sm text-zinc-700 dark:text-zinc-300 break-words">
                          {cmt.content}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              <form
                onSubmit={handleAddComment}
                className="flex items-center gap-2 pt-1"
              >
                <input
                  type="text"
                  maxLength={400}
                  value={commentText}
                  onChange={(e) => setCommentText(e.target.value)}
                  placeholder={
                    currentUser
                      ? "Write a comment..."
                      : "Sign in to comment..."
                  }
                  className="flex-1 px-3 py-2 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 text-sm text-zinc-950 dark:text-zinc-50 placeholder:text-zinc-400 focus:outline-none focus:ring-2 focus:ring-blue-600"
                />

                <button
                  type="submit"
                  disabled={submittingComment || !commentText.trim()}
                  className="px-3 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white text-xs font-semibold inline-flex items-center gap-1 transition-colors"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>Reply</span>
                </button>
              </form>
            </div>
          )}
        </div>
      </div>
    </article>
  );
}
