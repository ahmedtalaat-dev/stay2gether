
"use client";

import { ImagePlus, Loader2, Video, X } from "lucide-react";
import {
  useRef,
  useState,
  type ChangeEvent,
  type DragEvent,
  type FormEvent,
} from "react";
import { apiFetch, uploadMediaFile } from "../lib/api";
import type { PostItem, UserProfile } from "../types";
import { Avatar } from "./Avatar";

interface PostComposerProps {
  currentUser: UserProfile | null;
  token: string | null;
  onRequireAuth: () => void;
  onPostCreated: (post: PostItem) => void;
  placeholder?: string;
}

export function PostComposer({
  currentUser,
  token,
  onRequireAuth,
  onPostCreated,
  placeholder = "Share an update, project note, or photo...",
}: PostComposerProps) {
  const [content, setContent] = useState("");
  const [mediaUrl, setMediaUrl] = useState<string | null>(null);
  const [mediaType, setMediaType] = useState<"image" | "video" | null>(null);
  const [uploading, setUploading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [isDragging, setIsDragging] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFile = async (file: File) => {
    if (!token || !currentUser) {
      onRequireAuth();
      return;
    }

    const allowedTypes = [
      "image/jpeg",
      "image/png",
      "image/webp",
      "image/gif",
      "video/mp4",
      "video/webm",
    ];

    if (!allowedTypes.includes(file.type)) {
      setError("Choose a supported image or video file.");
      return;
    }

    setError("");
    setUploading(true);

    try {
      const uploaded = await uploadMediaFile(file, token);
      setMediaUrl(uploaded.url);
      setMediaType(uploaded.mediaType);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Media upload failed.",
      );
    } finally {
      setUploading(false);
    }
  };

  const onFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];

    if (file) {
      void handleFile(file);
    }

    e.target.value = "";
  };

  const onDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);

    const file = e.dataTransfer.files?.[0];

    if (file) {
      void handleFile(file);
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();

    if (!token || !currentUser) {
      onRequireAuth();
      return;
    }

    if (!content.trim() && !mediaUrl) return;

    setError("");
    setSubmitting(true);

    try {
      const res = await apiFetch<{ post: PostItem }>("/api/posts", {
        method: "POST",
        token,
        body: JSON.stringify({
          content: content.trim(),
          mediaUrl,
          mediaType,
        }),
      });

      setContent("");
      setMediaUrl(null);
      setMediaType(null);

      onPostCreated(res.post);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not publish post.",
      );
    } finally {
      setSubmitting(false);
    }
  };

  if (!currentUser) {
    return (
      <div className="rounded-xl bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 p-5 flex items-center justify-between gap-4">
        <div>
          <p className="text-sm font-semibold text-zinc-950 dark:text-zinc-50">
            Join the conversation
          </p>
          <p className="text-sm text-zinc-500 dark:text-zinc-400">
            Create a profile to post updates, upload photos or video, and
            message creators live.
          </p>
        </div>

        <button
          type="button"
          onClick={onRequireAuth}
          className="px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold whitespace-nowrap shrink-0 transition-colors"
        >
          Sign Up
        </button>
      </div>
    );
  }

  return (
    <form
      onSubmit={handleSubmit}
      className={`rounded-xl bg-white dark:bg-zinc-900 border transition-colors p-4 ${
        isDragging
          ? "border-blue-500 ring-2 ring-blue-500/20"
          : "border-zinc-200 dark:border-zinc-800"
      }`}
    >
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setIsDragging(true);
        }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={onDrop}
        className="flex gap-3"
      >
        <Avatar
          src={currentUser.avatarUrl}
          name={currentUser.displayName}
          size="md"
        />

        <div className="flex-1 min-w-0">
          <textarea
            rows={3}
            maxLength={600}
            value={content}
            onChange={(e) => setContent(e.target.value)}
            placeholder={placeholder}
            className="w-full bg-transparent text-sm sm:text-base text-zinc-950 dark:text-zinc-50 placeholder:text-zinc-400 focus:outline-none resize-none"
          />

          {uploading && (
            <div className="mt-2 flex items-center gap-2 text-xs text-zinc-500">
              <Loader2 className="w-4 h-4 animate-spin text-blue-600" />
              <span>Uploading media...</span>
            </div>
          )}

          {mediaUrl && (
            <div className="relative mt-3 rounded-lg overflow-hidden border border-zinc-200 dark:border-zinc-800 bg-zinc-100 dark:bg-zinc-950">
              <button
                type="button"
                onClick={() => {
                  setMediaUrl(null);
                  setMediaType(null);
                }}
                aria-label="Remove uploaded media"
                className="absolute top-2 right-2 z-10 p-1.5 rounded-full bg-zinc-950/75 text-white hover:bg-zinc-950 transition-colors"
              >
                <X className="w-4 h-4" />
              </button>

              {mediaType === "video" ? (
                <video
                  src={mediaUrl}
                  controls
                  playsInline
                  className="w-full max-h-80 object-contain"
                />
              ) : (
                <img
                  src={mediaUrl}
                  alt="Uploaded attachment"
                  referrerPolicy="no-referrer"
                  className="w-full max-h-80 object-cover"
                />
              )}
            </div>
          )}

          {error && (
            <p className="mt-2 text-xs text-red-600 dark:text-red-400">
              {error}
            </p>
          )}

          <div className="mt-3 pt-3 border-t border-zinc-100 dark:border-zinc-800 flex items-center justify-between gap-3">
            <div className="flex items-center gap-1">
              <input
                ref={fileInputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp,image/gif,video/mp4,video/webm"
                onChange={onFileChange}
                className="sr-only"
              />

              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                disabled={uploading}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium text-zinc-600 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors"
              >
                <ImagePlus className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                <span>Photo</span>
              </button>

              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                disabled={uploading}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium text-zinc-600 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors"
              >
                <Video className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                <span>Video</span>
              </button>
            </div>

            <div className="flex items-center gap-3">
              <span className="text-xs font-mono tabular-nums text-zinc-400">
                {content.length}/600
              </span>

              <button
                type="submit"
                disabled={
                  submitting ||
                  uploading ||
                  (!content.trim() && !mediaUrl)
                }
                className="px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white text-sm font-semibold whitespace-nowrap transition-colors flex items-center gap-1.5"
              >
                {submitting && (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                )}
                <span>Publish</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </form>
  );
}
