"use client";

import { Suspense } from "react";
import { useParams } from "next/navigation";
import { ProfileView } from "../../../components/ProfileView";
import { useAuth } from "../../../context/AuthContext";

function ProfilePageContent() {
  const params = useParams<{ username: string }>();
  const username = decodeURIComponent(params?.username || "");

  const {
    currentUser,
    setCurrentUser,
    token,
    onlineUserIds,
    setAuthModalMode,
    setUsers,
    handleOpenProfile,
    setLightbox,
    setShareTarget,
    handleStartConversation,
  } = useAuth();

  return (
    <ProfileView
      username={username}
      currentUser={currentUser}
      token={token}
      onlineUserIds={onlineUserIds}
      onRequireAuth={() => setAuthModalMode("signup")}
      onProfileUpdated={(updated) => {
        setCurrentUser(updated);
        setUsers((prev) =>
          prev.map((u) => (u.id === updated.id ? updated : u)),
        );
      }}
      onOpenProfile={handleOpenProfile}
      onOpenImage={(url, alt) => setLightbox({ url, alt })}
      onOpenShareModal={(target) => setShareTarget(target)}
      onStartChatWith={handleStartConversation}
      onFollowToggled={(userId, isFollowing, followersCount) => {
        setUsers((prev) =>
          prev.map((u) =>
            u.id === userId ? { ...u, isFollowing, followersCount } : u,
          ),
        );
      }}
    />
  );
}

export default function ProfilePage() {
  return (
    <Suspense fallback={<div className="p-6 text-sm text-zinc-500">Loading profile...</div>}>
      <ProfilePageContent />
    </Suspense>
  );
}
