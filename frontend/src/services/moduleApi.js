
import { getToken } from "./auth";

const base = "";

export async function request(path, options = {}) {
  const headers = new Headers(options.headers || {});
  const token = getToken();

  if (token) {
    headers.set("Authorization", `Bearer ${token}`);
  }

  const response = await fetch(base + path, {
    ...options,
    headers,
  });

  if (!response.ok) {
    let message = `Request failed (${response.status})`;

    try {
      const data = await response.json();
      message = data.detail || data.error || message;
    } catch {
      // Keep the default error message.
    }

    throw new Error(message);
  }

  return response.json();
}

export const modelUrl = (path) =>
  path ? new URL(path, window.location.origin).href : null;

export async function generate(image, signal, mode = "fast") {
  const body = new FormData();
  body.append("file", image);

  const upload = await request("/api/upload", {
    method: "POST",
    body,
    signal,
  });

  const job = await request("/api/jobs", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      filename: image.name,
      upload_id: upload.upload_id,
      mode,
    }),
    signal,
  });

  return {
    ...job,
    progress: job.progress ?? 0,
  };
}

export const status = (id, signal) =>
  request(
    `/api/jobs/${encodeURIComponent(id)}`,
    { signal }
  );

export const generatedModelUrl = (job) => {
  if (!job?.glb_download_url) return null;

  const url = new URL(
    job.glb_download_url,
    window.location.origin
  );

  if (url.pathname.startsWith("/api/jobs/")) {
    return window.location.origin + url.pathname + url.search;
  }

  return url.href;
};

