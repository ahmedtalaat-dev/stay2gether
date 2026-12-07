
export const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL || "https://stay2gether-api.vercel.app/";

export async function apiFetch<T>(
  path: string,
  options: RequestInit & { token?: string | null } = {},
): Promise<T> {
  const { token, headers, ...rest } = options;

  const mergedHeaders = new Headers(headers);

  if (token) {
    mergedHeaders.set("Authorization", `Bearer ${token}`);
  }

  if (
    rest.body &&
    !(rest.body instanceof FormData) &&
    !mergedHeaders.has("Content-Type")
  ) {
    mergedHeaders.set("Content-Type", "application/json");
  }

  const res = await fetch(new URL(path, API_BASE_URL), {
    ...rest,
    headers: mergedHeaders,
  });

  const data = await res.json().catch(() => ({}));

  if (!res.ok) {
    throw new Error(
      typeof data?.error === "string"
        ? data.error
        : `Request failed (${res.status})`,
    );
  }

  return data as T;
}

export async function uploadMediaFile(
  file: File,
  token: string,
): Promise<{ url: string; mediaType: "image" | "video" }> {
  const form = new FormData();
  form.append("file", file);

  return apiFetch("/api/media/upload", {
    method: "POST",
    body: form,
    token,
  });
}

export function formatRelativeTime(dateString: string): string {
  const date = new Date(dateString);
  const timestamp = date.getTime();

  if (!Number.isFinite(timestamp)) return "";

  const seconds = Math.max(
    0,
    Math.floor((Date.now() - timestamp) / 1000),
  );

  if (seconds < 60) return "now";

  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes}m`;

  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h`;

  const days = Math.floor(hours / 24);
  if (days < 7) return `${days}d`;

  return date.toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
    year:
      date.getFullYear() !== new Date().getFullYear()
        ? "numeric"
        : undefined,
  });
}

export function isSafeExternalUrl(value: string): boolean {
  try {
    const url = new URL(value);

    return url.protocol === "http:" || url.protocol === "https:";
  } catch {
    return false;
  }
}
