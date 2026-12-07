"use client";

import { ImagePlus, Loader2, Send, Video } from "lucide-react";
import { useState, type ChangeEvent, type FormEvent } from "react";
import { apiFetch, uploadMediaFile } from "../lib/api";
import type { PostItem, UserProfile } from "../types";
import { Avatar } from "./Avatar";

interface PostComposerProps {
  currentUser: UserProfile | null;
  token: string | null;
  onRequireAuth: () => void;
  onPostCreated: (post: PostItem) => void;
}

export function PostComposer({
  currentUser,
  token,
  onRequireAuth,
  onPostCreated,
}: PostComposerProps) {
  const [content, setContent] = useState("");
  const [mediaFile, setMediaFile] = useState<File | null>(null);
  const [mediaPreview, setMediaPreview] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  const handleFile = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith("image/") && !file.type.startsWith("video/")) {
      setError("Choose an image or video file.");
      return;
    }
    setMediaFile(file);
    setMediaPreview(URL.createObjectURL(file));
    setError("");
  };

  const removeMedia = () => {
    if (mediaPreview) URL.revokeObjectURL(mediaPreview);
    setMediaFile(null);
    setMediaPreview("");
  };

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    if (!currentUser || !token) {
      onRequireAuth();
      return;
    }
    if (!content.trim() && !mediaFile) return;

    setSubmitting(true);
    setError("");
    try {
      let mediaUrl: string | null = null;
      let mediaType: "image" | "video" | null = null;
      if (mediaFile) {
        if (mediaFile.type.startsWith("image/")) {
          const uploaded = await uploadMediaFile(mediaFile, token);
          mediaUrl = uploaded.url;
          mediaType = "image";
        } else {
          throw new Error("Video uploads are not currently supported.");
        }
      }

      const response = await apiFetch<{ post: PostItem }>("/api/posts", {
        method: "POST",
        token,
        body: JSON.stringify({
          content: content.trim(),
          mediaUrl,
          mediaType,
        }),
      });
      onPostCreated(response.post);
      setContent("");
      removeMedia();
    } catch (submitError) {
      setError(
        submitError instanceof Error ? submitError.message : "Unable to publish post",
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="rounded-xl border border-zinc-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-900"
    >
      <div className="flex gap-3">
        {currentUser ? (
          <Avatar src={currentUser.avatarUrl} name={currentUser.displayName} size="sm" />
        ) : (
          <Avatar name="Guest" size="sm" />
        )}
        <div className="min-w-0 flex-1">
          <textarea
            value={content}
            onChange={(event) => setContent(event.target.value)}
            onFocus={() => {
              if (!currentUser) onRequireAuth();
            }}
            rows={2}
            maxLength={1000}
            placeholder={currentUser ? "What's happening?" : "Sign in to create a post"}
            className="w-full resize-none border-0 bg-transparent text-sm outline-none placeholder:text-zinc-400"
          />

          {mediaPreview && (
            <div className="relative mt-2 overflow-hidden rounded-lg border border-zinc-200 dark:border-zinc-700">
              {mediaFile?.type.startsWith("video/") ? (
                <video src={mediaPreview} controls className="max-h-80 w-full" />
              ) : (
                <img src={mediaPreview} alt="Post preview" className="max-h-80 w-full object-cover" />
              )}
              <button
                type="button"
                onClick={removeMedia}
                className="absolute right-2 top-2 rounded-full bg-black/70 px-2 py-1 text-xs text-white"
              >
                Remove
              </button>
            </div>
          )}

          {error && <p className="mt-2 text-xs text-red-600">{error}</p>}

          <div className="mt-3 flex items-center justify-between border-t border-zinc-100 pt-3 dark:border-zinc-800">
            <div className="flex items-center gap-1">
              <label className="cursor-pointer rounded-lg p-2 text-zinc-500 hover:bg-zinc-100 dark:hover:bg-zinc-800">
                <ImagePlus className="h-4 w-4" />
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleFile}
                  className="hidden"
                  disabled={!currentUser || submitting}
                />
              </label>
              <span title="Video uploads are not available" className="rounded-lg p-2 text-zinc-300 dark:text-zinc-700">
                <Video className="h-4 w-4" />
              </span>
            </div>
            <button
              type="submit"
              disabled={submitting || (!content.trim() && !mediaFile)}
              className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
            >
              {submitting ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Send className="h-3.5 w-3.5" />}
              Post
            </button>
          </div>
        </div>
      </div>
    </form>
  );
}
