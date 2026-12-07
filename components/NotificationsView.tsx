"use client";

import {
  Bell,
  CheckCheck,
  Heart,
  Mail,
  MessageCircle,
  Repeat2,
  UserPlus,
} from "lucide-react";
import { useState } from "react";
import { formatRelativeTime } from "../lib/api";
import type { NotificationItem } from "../types/index";
import { Avatar } from "./Avatar";

interface NotificationsViewProps {
  notifications: NotificationItem[];
  currentUser: boolean;
  onRequireAuth: () => void;
  onMarkRead: (id: string) => void;
  onMarkAllRead: () => void;
  onOpenProfile: (username: string) => void;
  onOpenPost: (postId: string) => void;
  onOpenMessagesWith: (userId: string) => void;
}

export function NotificationsView({
  notifications,
  currentUser,
  onRequireAuth,
  onMarkRead,
  onMarkAllRead,
  onOpenProfile,
  onOpenPost,
  onOpenMessagesWith,
}: NotificationsViewProps) {
  const [filter, setFilter] = useState<"all" | "unread">("all");

  if (!currentUser) {
    return (
      <div className="rounded-xl bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 p-10 text-center">
        <Bell className="w-8 h-8 text-zinc-400 mx-auto mb-3" />
        <h2 className="text-lg font-semibold text-zinc-950 dark:text-zinc-50">
          Real-time interaction alerts
        </h2>
        <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400 max-w-sm mx-auto">
          Sign in to receive instant alerts whenever someone likes, comments,
          shares, follows you, or sends a direct message.
        </p>
        <button
          type="button"
          onClick={onRequireAuth}
          className="mt-5 px-5 py-2.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold transition-colors"
        >
          Sign Up or Log In
        </button>
      </div>
    );
  }

  const visible =
    filter === "unread"
      ? notifications.filter((n) => !n.isRead)
      : notifications;

  const unreadCount = notifications.filter((n) => !n.isRead).length;

  const describe = (n: NotificationItem) => {
    switch (n.type) {
      case "like":
        return "liked your post";
      case "comment":
        return "commented on your post";
      case "follow":
        return "started following you";
      case "share":
        return "shared your post";
      case "message":
        return "sent you a message";
    }
  };

  const renderIcon = (type: NotificationItem["type"]) => {
    switch (type) {
      case "like":
        return <Heart className="w-4 h-4 text-rose-600 fill-current" />;
      case "comment":
        return <MessageCircle className="w-4 h-4 text-blue-600" />;
      case "follow":
        return <UserPlus className="w-4 h-4 text-emerald-600" />;
      case "share":
        return <Repeat2 className="w-4 h-4 text-emerald-600" />;
      case "message":
        return <Mail className="w-4 h-4 text-blue-600" />;
    }
  };

  const handleClick = (n: NotificationItem) => {
    if (!n.isRead) onMarkRead(n.id);
    if (n.type === "follow") {
      onOpenProfile(n.actor.username);
    } else if (n.type === "message") {
      onOpenMessagesWith(n.actor.id);
    } else if (n.postId) {
      onOpenPost(n.postId);
    }
  };

  return (
    <div className="space-y-4">
      <div className="rounded-xl bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <h1 className="text-lg font-semibold text-zinc-950 dark:text-zinc-50">
            Notifications
          </h1>
          <div className="flex items-center gap-1 p-1 rounded-lg bg-zinc-100 dark:bg-zinc-800">
            <button
              type="button"
              onClick={() => setFilter("all")}
              className={`px-3 py-1 rounded-md text-xs font-medium transition-colors ${
                filter === "all"
                  ? "bg-white dark:bg-zinc-900 text-zinc-950 dark:text-zinc-50 shadow-xs"
                  : "text-zinc-600 dark:text-zinc-400"
              }`}
            >
              All
            </button>
            <button
              type="button"
              onClick={() => setFilter("unread")}
              className={`px-3 py-1 rounded-md text-xs font-medium transition-colors ${
                filter === "unread"
                  ? "bg-white dark:bg-zinc-900 text-zinc-950 dark:text-zinc-50 shadow-xs"
                  : "text-zinc-600 dark:text-zinc-400"
              }`}
            >
              Unread ({unreadCount})
            </button>
          </div>
        </div>

        {unreadCount > 0 && (
          <button
            type="button"
            onClick={onMarkAllRead}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium text-blue-600 dark:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-950/40 transition-colors"
          >
            <CheckCheck className="w-4 h-4" />
            <span>Mark all read</span>
          </button>
        )}
      </div>

      {visible.length === 0 ? (
        <div className="rounded-xl bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 p-10 text-center">
          <p className="text-sm font-medium text-zinc-700 dark:text-zinc-300">
            {filter === "unread"
              ? "You are all caught up"
              : "No notifications yet"}
          </p>
          <p className="mt-1 text-xs text-zinc-500">
            New likes, replies, follows, shares, and messages appear here
            instantaneously.
          </p>
        </div>
      ) : (
        <div className="rounded-xl bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 divide-y divide-zinc-100 dark:divide-zinc-800 overflow-hidden">
          {visible.map((n) => (
            <button
              key={n.id}
              type="button"
              onClick={() => handleClick(n)}
              className={`w-full text-left p-4 flex items-start gap-3.5 hover:bg-zinc-50 dark:hover:bg-zinc-800/50 transition-colors ${
                !n.isRead ? "bg-blue-50/40 dark:bg-blue-950/20" : ""
              }`}
            >
              <div className="mt-1 shrink-0">{renderIcon(n.type)}</div>
              <Avatar
                src={n.actor.avatarUrl}
                name={n.actor.displayName}
                size="sm"
              />
              <div className="flex-1 min-w-0">
                <p className="text-sm text-zinc-800 dark:text-zinc-200">
                  <span className="font-semibold text-zinc-950 dark:text-zinc-50">
                    {n.actor.displayName}
                  </span>{" "}
                  <span className="text-zinc-500">@{n.actor.username}</span>{" "}
                  <span>{describe(n)}</span>
                  <span className="mx-1.5 text-zinc-400">·</span>
                  <span className="text-xs font-mono tabular-nums text-zinc-500">
                    {formatRelativeTime(n.createdAt)}
                  </span>
                </p>
                {(n.message || n.postSnippet) && (
                  <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-400 truncate">
                    “{n.message || n.postSnippet}”
                  </p>
                )}
              </div>
              {!n.isRead && (
                <span className="mt-2 text-[11px] font-medium text-blue-600 dark:text-blue-400 shrink-0">
                  New
                </span>
              )}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
