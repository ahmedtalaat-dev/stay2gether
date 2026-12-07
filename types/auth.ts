import type { UserProfile } from "./index";

export type AuthMode = "signup" | "login";

export interface AuthState {
  token: string | null;
  currentUser: UserProfile | null;
}
