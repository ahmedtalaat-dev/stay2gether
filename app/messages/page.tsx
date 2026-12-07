"use client";

import { MessagesView } from "../../components/MessagesView";
import { useAuth } from "../../context/AuthContext";

export default function MessagesPage() {
  const {
    currentUser,
    token,
    conversations,
    activeConversationId,
    messagesByConv,
    typingPeerIds,
    onlineUserIds,
    users,
    setAuthModalMode,
    handleSelectConversation,
    handleStartConversation,
    handleSendMessage,
    handleTyping,
    handleOpenProfile,
  } = useAuth();

  return (
    <MessagesView
      currentUser={currentUser}
      token={token}
      conversations={conversations}
      activeConversationId={activeConversationId}
      messages={
        activeConversationId ? messagesByConv[activeConversationId] || [] : []
      }
      typingPeerIds={typingPeerIds}
      onlineUserIds={onlineUserIds}
      allUsers={users}
      onRequireAuth={() => setAuthModalMode("signup")}
      onSelectConversation={handleSelectConversation}
      onStartConversation={handleStartConversation}
      onSendMessage={handleSendMessage}
      onTyping={handleTyping}
      onOpenProfile={handleOpenProfile}
    />
  );
}
