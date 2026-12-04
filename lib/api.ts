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
): Promise<{ url: string; mediaType: "image" }> {
  const form = new FormData();
  form.append("file", file);
  return apiFetch<{ url: string; mediaType: "image" }>("/api/media/upload", {
    method: "POST",
    body: form,
    token,
  });
}
