"use client";

import { useRouter } from "next/navigation";
import { AuthModal } from "../../components/AuthModal";
import { useAuth } from "../../context/AuthContext";

export default function SignupPage() {
  const router = useRouter();
  const { authenticate } = useAuth();

  return (
    <AuthModal
      initialMode="signup"
      onClose={() => router.back()}
      onSuccess={(token, user) => {
        authenticate(token, user);
        router.push("/");
      }}
    />
  );
}
