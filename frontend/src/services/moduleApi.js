
const base = "";
export async function request(path, options = {}) {
  const response = await fetch(base + path, options);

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

// Step 1: Upload the image to FastAPI.
export async function generate(image, signal) {
  const body = new FormData();
  body.append("file", image);

  const upload = await request("/api/upload", {
    method: "POST",
    body,
    signal,
  });

  // Step 2: Create the generation job.
  const job = await request("/api/jobs", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      filename: image.name,
      upload_id: upload.upload_id,
    }),
    signal,
  });

  return {
    ...job,
    progress: job.progress ?? 0,
  };
}

// Step 3: Check the existing job.
export const status = (id, signal) =>
  request(
    `/api/jobs/${encodeURIComponent(id)}`,
    { signal }
  );

// Step 4: Build the generated GLB download URL.
export const generatedModelUrl = (job) =>
  job?.glb_download_url
    ? modelUrl(job.glb_download_url)
    : null;
