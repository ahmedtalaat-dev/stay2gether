"use client";

import { NotificationsView } from "../../components/NotificationsView";
import { useAuth } from "../../context/AuthContext";

export default function NotificationsPage() {
  const {
    notifications,
    currentUser,
    setAuthModalMode,
    handleMarkNotificationRead,
    handleMarkAllNotificationsRead,
    handleOpenProfile,
    handleOpenPostFromNotification,
    handleStartConversation,
  } = useAuth();

  return (
    <NotificationsView
      notifications={notifications}
      currentUser={Boolean(currentUser)}
      onRequireAuth={() => setAuthModalMode("signup")}
      onMarkRead={handleMarkNotificationRead}
      onMarkAllRead={handleMarkAllNotificationsRead}
      onOpenProfile={handleOpenProfile}
      onOpenPost={handleOpenPostFromNotification}
      onOpenMessagesWith={handleStartConversation}
    />
  );
}
