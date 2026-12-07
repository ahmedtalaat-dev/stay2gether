export type AppView =
  | "feed"
  | "explore"
  | "notifications"
  | "messages"
  | "profile";

export interface LightboxMedia {
  url: string;
  alt: string;
}

export interface ToastState {
  id: string;
  text: string;
}
