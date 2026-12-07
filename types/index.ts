export * from "./auth";
export * from "./components";

export interface UserProfile {
  id: string;
  username: string;
  displayName: string;
  bio: string;
  location: string;
  website: string;
  avatarUrl: string;
  bannerUrl: string;
  createdAt: string;
  followersCount: number;
  followingCount: number;
  postsCount: number;
  isFollowing?: boolean;
  followsMe?: boolean;
  isOnline?: boolean;
}

export interface CommentItem {
  id: string;
  postId: string;
  userId: string;
  content: string;
  createdAt: string;
  author: {
    id: string;
    username: string;
    displayName: string;
    avatarUrl: string;
  };
}

export interface EmbeddedPost {
  id: string;
  userId: string;
  content: string;
  mediaUrl: string | null;
  mediaType: "image" | "video" | null;
  createdAt: string;
  author: {
    id: string;
    username: string;
    displayName: string;
    avatarUrl: string;
  };
}

export interface PostItem {
  id: string;
  userId: string;
  content: string;
  mediaUrl: string | null;
  mediaType: "image" | "video" | null;
  originalPostId: string | null;
  originalPost: EmbeddedPost | null;
  createdAt: string;
  likesCount: number;
  commentsCount: number;
  sharesCount: number;
  isLiked: boolean;
  isSharedByMe: boolean;
  author: {
    id: string;
    username: string;
    displayName: string;
    avatarUrl: string;
    isOnline?: boolean;
  };
  comments?: CommentItem[];
}

export type NotificationType =
  | "like"
  | "comment"
  | "follow"
  | "share"
  | "message";

export interface NotificationItem {
  id: string;
  userId: string;
  actorId: string;
  type: NotificationType;
  postId: string | null;
  commentId: string | null;
  message: string | null;
  isRead: boolean;
  createdAt: string;
  actor: {
    id: string;
    username: string;
    displayName: string;
    avatarUrl: string;
  };
  postSnippet?: string | null;
}

export interface ConversationItem {
  id: string;
  updatedAt: string;
  unreadCount: number;
  peer: {
    id: string;
    username: string;
    displayName: string;
    avatarUrl: string;
    bio: string;
    isOnline: boolean;
  };
  lastMessage: {
    id: string;
    senderId: string;
    content: string;
    mediaUrl: string | null;
    mediaType: "image" | "video" | null;
    createdAt: string;
  } | null;
}

export interface ChatMessage {
  id: string;
  conversationId: string;
  senderId: string;
  content: string;
  mediaUrl: string | null;
  mediaType: "image" | "video" | null;
  isRead: boolean;
  createdAt: string;
}
