
import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { getToken } from "./auth";

const STORAGE_KEY = "morphix-active-model";

export function saveActiveModel(url) {
  if (!url || url.startsWith("blob:")) return;

  try {
    const parsed = new URL(url, window.location.origin);

    if (!["http:", "https:"].includes(parsed.protocol)) {
      return;
    }

    const value =
      parsed.origin === window.location.origin
        ? parsed.pathname + parsed.search
        : parsed.href;

    sessionStorage.setItem(STORAGE_KEY, value);
  } catch {
    // Ignore invalid URLs or unavailable storage.
  }
}

export function getActiveModel() {
  try {
    return sessionStorage.getItem(STORAGE_KEY);
  } catch {
    return null;
  }
}

export function clearActiveModel() {
  sessionStorage.removeItem(STORAGE_KEY);
}

export function useActiveModel(defaultModel) {
  const [params] = useSearchParams();

  const requestedModel = params.get("model");

  const sourceModel =
    requestedModel ||
    getActiveModel() ||
    defaultModel;

  const [model, setModel] = useState(sourceModel);

  useEffect(() => {
    let cancelled = false;
    let blobUrl = null;

    if (requestedModel) {
      saveActiveModel(requestedModel);
    }

    setModel(sourceModel);

    const loadModel = async () => {
      try {
        const parsed = new URL(
          sourceModel,
          window.location.origin
        );

        // Only generated API models need JWT authentication.
        if (
          parsed.origin !== window.location.origin ||
          !parsed.pathname.startsWith("/api/jobs/") ||
          !parsed.pathname.includes("/download/")
        ) {
          return;
        }

        const token = getToken();

        if (!token) {
          throw new Error("Please log in to access this model.");
        }

        const response = await fetch(parsed.href, {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });

        if (!response.ok) {
          throw new Error(
            `Model download failed (${response.status}).`
          );
        }

        const blob = await response.blob();
        blobUrl = URL.createObjectURL(blob);

        if (!cancelled) {
          setModel(blobUrl);
        } else {
          URL.revokeObjectURL(blobUrl);
        }
      } catch (error) {
        if (!cancelled) {
          console.error("Authenticated model loading failed:", error);
        }
      }
    };

    loadModel();

    return () => {
      cancelled = true;

      if (blobUrl) {
        URL.revokeObjectURL(blobUrl);
      }
    };
  }, [sourceModel, requestedModel]);

  return model;
}
