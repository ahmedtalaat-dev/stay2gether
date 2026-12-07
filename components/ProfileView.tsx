"use client";

import {
  Calendar,
  Globe,
  Loader2,
  Mail,
  MapPin,
  Pencil,
  Upload,
  UserCheck,
  UserPlus,
  X,
} from "lucide-react";
import { useEffect, useState, type ChangeEvent, type FormEvent } from "react";
import { apiFetch, isSafeExternalUrl, uploadMediaFile } from "../lib/api";
import type { PostItem, UserProfile } from "../types/index.ts";
import { Avatar } from "./Avatar";
import { PostCard } from "./PostCard";

interface ProfileViewProps {
  username: string;
  currentUser: UserProfile | null;
  token: string | null;
  onlineUserIds: Set<string>;
  onRequireAuth: () => void;
  onProfileUpdated: (user: UserProfile) => void;
  onOpenProfile: (username: string) => void;
  onOpenImage: (url: string, alt: string) => void;
  onOpenShareModal: (post: PostItem) => void;
  onStartChatWith: (userId: string) => void;
  onFollowToggled: (
    userId: string,
    isFollowing: boolean,
    followersCount: number,
  ) => void;
}

export function ProfileView({
  username,
  currentUser,
  token,
  onlineUserIds,
  onRequireAuth,
  onProfileUpdated,
  onOpenProfile,
  onOpenImage,
  onOpenShareModal,
  onStartChatWith,
  onFollowToggled,
}: ProfileViewProps) {
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [posts, setPosts] = useState<PostItem[]>([]);
  const [tab, setTab] = useState<"posts" | "media" | "shares">("posts");
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState(false);
  const [followModal, setFollowModal] = useState<{
    title: string;
    users: UserProfile[];
  } | null>(null);

  // Edit profile form state
  const [displayName, setDisplayName] = useState("");
  const [bio, setBio] = useState("");
  const [location, setLocation] = useState("");
  const [website, setWebsite] = useState("");
  const [avatarUrl, setAvatarUrl] = useState("");
  const [bannerUrl, setBannerUrl] = useState("");
  const [saving, setSaving] = useState(false);
  const [uploadingField, setUploadingField] = useState<
    "avatar" | "banner" | null
  >(null);

  useEffect(() => {
    let active = true;
    setLoading(true);
    (async () => {
      try {
        const userRes = await apiFetch<{ user: UserProfile }>(
          `/api/users/${encodeURIComponent(username)}`,
          { token },
        );
        if (!active) return;
        setProfile(userRes.user);
        setDisplayName(userRes.user.displayName);
        setBio(userRes.user.bio);
        setLocation(userRes.user.location);
        setWebsite(userRes.user.website);
        setAvatarUrl(userRes.user.avatarUrl);
        setBannerUrl(userRes.user.bannerUrl);

        const params = new URLSearchParams({ authorId: userRes.user.id });
        if (tab === "media") params.set("mediaOnly", "1");
        if (tab === "shares") params.set("sharesOnly", "1");
        const postsRes = await apiFetch<{ posts: PostItem[] }>(
          `/api/posts?${params.toString()}`,
          {
            token,
          },
        );
        if (active) setPosts(postsRes.posts);
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [username, tab, token]);

  const handleFollow = async () => {
    if (!profile) return;
    if (!token || !currentUser) {
      onRequireAuth();
      return;
    }
    const res = await apiFetch<{
      isFollowing: boolean;
      followersCount: number;
    }>(`/api/users/${profile.id}/follow`, { method: "POST", token });
    setProfile((prev) =>
      prev
        ? {
            ...prev,
            isFollowing: res.isFollowing,
            followersCount: res.followersCount,
          }
        : prev,
    );
    onFollowToggled(profile.id, res.isFollowing, res.followersCount);
  };

  const openFollowList = async (kind: "followers" | "following") => {
    if (!profile) return;
    const res = await apiFetch<{ users: UserProfile[] }>(
      `/api/users/${profile.id}/${kind}`,
      { token },
    );
    setFollowModal({
      title: kind === "followers" ? "Followers" : "Following",
      users: res.users,
    });
  };

  const handleUploadImage = async (
    e: ChangeEvent<HTMLInputElement>,
    field: "avatar" | "banner",
  ) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file || !token) return;
    setUploadingField(field);
    try {
      const uploaded = await uploadMediaFile(file, token);
      if (field === "avatar") setAvatarUrl(uploaded.url);
      else setBannerUrl(uploaded.url);
    } finally {
      setUploadingField(null);
    }
  };

  const handleSaveProfile = async (e: FormEvent) => {
    e.preventDefault();
    if (!token) return;
    setSaving(true);
    try {
      const res = await apiFetch<{ user: UserProfile }>("/api/users/me", {
        method: "PATCH",
        token,
        body: JSON.stringify({
          displayName,
          bio,
          location,
          website,
          avatarUrl,
          bannerUrl,
        }),
      });
      setProfile(res.user);
      onProfileUpdated(res.user);
      setEditing(false);
    } finally {
      setSaving(false);
    }
  };

  if (loading && !profile) {
    return (
      <div className="rounded-xl bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 p-10 flex items-center justify-center">
        <Loader2 className="w-6 h-6 animate-spin text-blue-600" />
      </div>
    );
  }

  if (!profile) {
    return (
      <div className="rounded-xl bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 p-10 text-center">
        <p className="text-sm font-medium text-zinc-700 dark:text-zinc-300">
          Profile not found.
        </p>
      </div>
    );
  }

  const isMe = currentUser?.id === profile.id;
  const joinedLabel = new Date(profile.createdAt).toLocaleDateString("en-US", {
    month: "short",
    year: "numeric",
  });

  return (
    <div className="space-y-4">
      <section className="rounded-xl bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 overflow-hidden">
        <div className="h-40 sm:h-48 bg-zinc-200 dark:bg-zinc-800 relative">
          {profile.bannerUrl ? (
            <img
              src={profile.bannerUrl}
              alt={`${profile.displayName} banner`}
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
            />
          ) : (
            <div className="w-full h-full bg-gradient-to-br from-zinc-200 via-zinc-100 to-zinc-300 dark:from-zinc-900 dark:via-zinc-800 dark:to-zinc-950" />
          )}
        </div>

        <div className="px-6 pb-6">
          <div className="flex flex-wrap items-end justify-between gap-4 -mt-12 relative z-10">
            <Avatar
              src={profile.avatarUrl}
              name={profile.displayName}
              size="xl"
              isOnline={onlineUserIds.has(profile.id)}
              className="ring-4 ring-white dark:ring-zinc-900 rounded-full"
            />

            <div className="flex items-center gap-2 pt-14 sm:pt-0">
              {isMe ? (
                <button
                  type="button"
                  onClick={() => setEditing(true)}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 hover:bg-zinc-50 dark:hover:bg-zinc-800 text-sm font-semibold text-zinc-900 dark:text-zinc-100 transition-colors"
                >
                  <Pencil className="w-3.5 h-3.5" />
                  <span>Edit Profile</span>
                </button>
              ) : (
                <>
                  <button
                    type="button"
                    onClick={() => {
                      if (!currentUser) onRequireAuth();
                      else onStartChatWith(profile.id);
                    }}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 hover:bg-zinc-50 dark:hover:bg-zinc-800 text-sm font-semibold text-zinc-900 dark:text-zinc-100 transition-colors"
                  >
                    <Mail className="w-4 h-4" />
                    <span>Message</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleFollow}
                    className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-sm font-semibold transition-colors ${
                      profile.isFollowing
                        ? "border border-zinc-200 dark:border-zinc-700 bg-zinc-100 dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 hover:bg-zinc-200 dark:hover:bg-zinc-700"
                        : "bg-blue-600 hover:bg-blue-700 text-white"
                    }`}
                  >
                    {profile.isFollowing ? (
                      <>
                        <UserCheck className="w-4 h-4" />
                        <span>Following</span>
                      </>
                    ) : (
                      <>
                        <UserPlus className="w-4 h-4" />
                        <span>Follow</span>
                      </>
                    )}
                  </button>
                </>
              )}
            </div>
          </div>

          <div className="mt-4">
            <h1 className="text-xl font-bold text-zinc-950 dark:text-zinc-50">
              {profile.displayName}
            </h1>
            <p className="text-sm text-zinc-500 dark:text-zinc-400">
              @{profile.username}
              {profile.followsMe && " · Follows you"}
            </p>
            {profile.bio && (
              <p className="mt-3 text-sm leading-relaxed text-zinc-800 dark:text-zinc-200 max-w-2xl">
                {profile.bio}
              </p>
            )}

            <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-zinc-500 dark:text-zinc-400">
              {profile.location && (
                <span className="inline-flex items-center gap-1">
                  <MapPin className="w-3.5 h-3.5" />
                  <span>{profile.location}</span>
                </span>
              )}
              {profile.website && isSafeExternalUrl(profile.website) && (
                <a
                  href={profile.website}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-blue-600 dark:text-blue-400 hover:underline"
                >
                  <Globe className="w-3.5 h-3.5" />
                  <span>{profile.website.replace(/^https?:\/\//, "")}</span>
                </a>
              )}
              <span className="inline-flex items-center gap-1">
                <Calendar className="w-3.5 h-3.5" />
                <span>Joined {joinedLabel}</span>
              </span>
            </div>

            <div className="mt-4 flex items-center gap-5 text-sm">
              <button
                type="button"
                onClick={() => openFollowList("following")}
                className="hover:underline text-zinc-600 dark:text-zinc-400"
              >
                <span className="font-semibold font-mono tabular-nums text-zinc-950 dark:text-zinc-50">
                  {profile.followingCount}
                </span>{" "}
                Following
              </button>
              <button
                type="button"
                onClick={() => openFollowList("followers")}
                className="hover:underline text-zinc-600 dark:text-zinc-400"
              >
                <span className="font-semibold font-mono tabular-nums text-zinc-950 dark:text-zinc-50">
                  {profile.followersCount}
                </span>{" "}
                Followers
              </button>
              <span className="text-zinc-600 dark:text-zinc-400">
                <span className="font-semibold font-mono tabular-nums text-zinc-950 dark:text-zinc-50">
                  {profile.postsCount}
                </span>{" "}
                Posts
              </span>
            </div>
          </div>
        </div>

        <div className="px-6 border-t border-zinc-200 dark:border-zinc-800 flex items-center gap-6">
          {(["posts", "media", "shares"] as const).map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setTab(t)}
              className={`py-3 text-sm font-medium capitalize border-b-2 transition-colors ${
                tab === t
                  ? "border-blue-600 text-zinc-950 dark:text-zinc-50"
                  : "border-transparent text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-200"
              }`}
            >
              {t}
            </button>
          ))}
        </div>
      </section>

      {posts.length === 0 ? (
        <div className="rounded-xl bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 p-10 text-center text-sm text-zinc-500">
          No {tab} to display yet.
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
              onRequireAuth={onRequireAuth}
              onOpenProfile={onOpenProfile}
              onOpenImage={onOpenImage}
              onOpenShareModal={onOpenShareModal}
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

      {/* Edit Profile Modal */}
      {editing && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-zinc-950/60 backdrop-blur-xs p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-lg rounded-2xl bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 shadow-xl overflow-hidden">
            <div className="px-6 py-4 border-b border-zinc-200 dark:border-zinc-800 flex items-center justify-between">
              <h2 className="text-base font-semibold text-zinc-950 dark:text-zinc-50">
                Edit Profile
              </h2>
              <button
                type="button"
                onClick={() => setEditing(false)}
                className="p-1.5 rounded-lg text-zinc-500 hover:bg-zinc-100 dark:hover:bg-zinc-800"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveProfile} className="p-6 space-y-4">
              <div className="flex items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                  <Avatar
                    src={avatarUrl}
                    name={displayName || profile.displayName}
                    size="lg"
                  />
                  <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-zinc-200 dark:border-zinc-700 text-xs font-medium cursor-pointer hover:bg-zinc-50 dark:hover:bg-zinc-800">
                    <Upload className="w-3.5 h-3.5" />
                    <span>
                      {uploadingField === "avatar"
                        ? "Uploading..."
                        : "Change Avatar"}
                    </span>
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp,image/gif"
                      onChange={(e) => handleUploadImage(e, "avatar")}
                      className="sr-only"
                    />
                  </label>
                </div>

                <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-zinc-200 dark:border-zinc-700 text-xs font-medium cursor-pointer hover:bg-zinc-50 dark:hover:bg-zinc-800">
                  <Upload className="w-3.5 h-3.5" />
                  <span>
                    {uploadingField === "banner"
                      ? "Uploading..."
                      : "Upload Banner"}
                  </span>
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp,image/gif"
                    onChange={(e) => handleUploadImage(e, "banner")}
                    className="sr-only"
                  />
                </label>
              </div>

              <div>
                <label className="block text-xs font-medium text-zinc-700 dark:text-zinc-300 mb-1">
                  Display Name
                </label>
                <input
                  type="text"
                  required
                  maxLength={50}
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-950 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-zinc-700 dark:text-zinc-300 mb-1">
                  Bio
                </label>
                <textarea
                  rows={3}
                  maxLength={280}
                  value={bio}
                  onChange={(e) => setBio(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-950 text-sm resize-none"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-zinc-700 dark:text-zinc-300 mb-1">
                    Location
                  </label>
                  <input
                    type="text"
                    maxLength={60}
                    value={location}
                    onChange={(e) => setLocation(e.target.value)}
                    placeholder="Berlin, DE"
                    className="w-full px-3 py-2 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-950 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-zinc-700 dark:text-zinc-300 mb-1">
                    Website
                  </label>
                  <input
                    type="url"
                    maxLength={120}
                    value={website}
                    onChange={(e) => setWebsite(e.target.value)}
                    placeholder="https://example.com"
                    className="w-full px-3 py-2 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-950 text-sm"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setEditing(false)}
                  className="px-4 py-2 rounded-lg border border-zinc-200 dark:border-zinc-700 text-sm font-medium"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold inline-flex items-center gap-1.5"
                >
                  {saving && <Loader2 className="w-4 h-4 animate-spin" />}
                  <span>Save Changes</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Followers / Following Modal */}
      {followModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-zinc-950/60 backdrop-blur-xs p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-md rounded-2xl bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 shadow-xl overflow-hidden">
            <div className="px-5 py-3.5 border-b border-zinc-200 dark:border-zinc-800 flex items-center justify-between">
              <h3 className="text-sm font-semibold text-zinc-950 dark:text-zinc-50">
                {followModal.title}
              </h3>
              <button
                type="button"
                onClick={() => setFollowModal(null)}
                className="p-1 rounded-lg text-zinc-500 hover:bg-zinc-100 dark:hover:bg-zinc-800"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="max-h-80 overflow-y-auto divide-y divide-zinc-100 dark:divide-zinc-800">
              {followModal.users.length === 0 ? (
                <p className="p-6 text-center text-xs text-zinc-500">
                  Nobody here yet.
                </p>
              ) : (
                followModal.users.map((u) => (
                  <button
                    key={u.id}
                    type="button"
                    onClick={() => {
                      setFollowModal(null);
                      onOpenProfile(u.username);
                    }}
                    className="w-full text-left p-4 flex items-center gap-3 hover:bg-zinc-50 dark:hover:bg-zinc-800/50 transition-colors"
                  >
                    <Avatar src={u.avatarUrl} name={u.displayName} size="md" />
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-zinc-950 dark:text-zinc-50 truncate">
                        {u.displayName}
                      </p>
                      <p className="text-xs text-zinc-500 truncate">
                        @{u.username}
                      </p>
                    </div>
                  </button>
                ))
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
