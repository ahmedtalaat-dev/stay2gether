"use client";

import { useEffect, useState } from "react";

interface AvatarProps {
  src?: string | null;
  name?: string | null;
  size?: "xs" | "sm" | "md" | "lg" | "xl";
  isOnline?: boolean;
  className?: string;
}

const SIZE_CLASSES: Record<NonNullable<AvatarProps["size"]>, string> = {
  xs: "w-7 h-7 text-xs",
  sm: "w-9 h-9 text-xs",
  md: "w-10 h-10 text-sm",
  lg: "w-14 h-14 text-base",
  xl: "w-24 h-24 text-2xl",
};

export function Avatar({
  src,
  name,
  size = "md",
  isOnline,
  className = "",
}: AvatarProps) {
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [src]);

  const safeName =
    typeof name === "string" && name.trim() ? name.trim() : "User";
  const initials =
    safeName
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase() || "")
      .join("") || "?";

  const showImg = Boolean(src) && !failed;

  return (
    <div className={`relative inline-flex shrink-0 select-none ${className}`}>
      {showImg ? (
        <img
          src={src!}
          alt={safeName}
          referrerPolicy="no-referrer"
          onError={() => setFailed(true)}
          className={`${SIZE_CLASSES[size]} rounded-full object-cover border border-zinc-200 dark:border-zinc-800 bg-zinc-100 dark:bg-zinc-900`}
        />
      ) : (
        <div
          aria-label={safeName}
          className={`${SIZE_CLASSES[size]} rounded-full flex items-center justify-center font-semibold bg-zinc-200 text-zinc-700 dark:bg-zinc-800 dark:text-zinc-200 border border-zinc-300 dark:border-zinc-700`}
        >
          {initials}
        </div>
      )}
      {isOnline && (
        <span
          title="Online"
          className="absolute bottom-0 right-0 w-2.5 h-2.5 rounded-full bg-emerald-500 ring-2 ring-white dark:ring-zinc-950"
        />
      )}
    </div>
  );
}
