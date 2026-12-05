"use client";

import { ExploreView } from "../../components/ExploreView";
import { useAuth } from "../../context/AuthContext";

export default function ExplorePage() {
  const {
    users,
    posts,
    setPosts,
    currentUser,
    token,
    onlineUserIds,
    setAuthModalMode,
    handleFollowToggle,
    handleOpenProfile,
    handleStartConversation,
    setLightbox,
    setShareTarget,
  } = useAuth();

  return (
    <ExploreView
      users={users}
      posts={posts}
      currentUser={currentUser}
      token={token}
      onlineUserIds={onlineUserIds}
      onRequireAuth={() => setAuthModalMode("signup")}
      onFollowToggle={handleFollowToggle}
      onOpenProfile={handleOpenProfile}
      onStartChatWith={handleStartConversation}
      onOpenImage={(url, alt) => setLightbox({ url, alt })}
      onOpenShareModal={(target) => setShareTarget(target)}
      onPostDeleted={(id) =>
        setPosts((prev) => prev.filter((p) => p.id !== id))
      }
      onPostUpdated={(id, updater) =>
        setPosts((prev) => prev.map((p) => (p.id === id ? updater(p) : p)))
      }
    />
  );
}
