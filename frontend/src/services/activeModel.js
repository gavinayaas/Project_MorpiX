import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { getToken } from "./auth";

const STORAGE_KEY = "morphix-active-model";

function isProtectedModel(url) {
  try {
    const parsed = new URL(url, window.location.origin);

    return (
      parsed.origin === window.location.origin &&
      parsed.pathname.startsWith("/api/jobs/") &&
      parsed.pathname.includes("/download/")
    );
  } catch {
    return false;
  }
}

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
  try {
    sessionStorage.removeItem(STORAGE_KEY);
  } catch {
    // Storage unavailable.
  }
}

export function useActiveModel(defaultModel) {
  const [params, setParams] = useSearchParams();

  const requestedModel = params.get("model");

  const sourceModel =
    requestedModel ||
    getActiveModel() ||
    defaultModel;

  const [model, setModel] = useState(() =>
    isProtectedModel(sourceModel)
      ? defaultModel
      : sourceModel
  );

  useEffect(() => {
    let cancelled = false;
    let blobUrl = null;

    const controller = new AbortController();

    const loadModel = async () => {
      if (!sourceModel) {
        setModel(defaultModel);
        return;
      }

      if (!isProtectedModel(sourceModel)) {
        setModel(sourceModel);

        if (requestedModel) {
          saveActiveModel(requestedModel);
        }

        return;
      }

      setModel(defaultModel);

      try {
        const token = getToken();

        if (!token) {
          throw new Error("Authentication required.");
        }

        const parsed = new URL(
          sourceModel,
          window.location.origin
        );

        const response = await fetch(parsed.href, {
          headers: {
            Authorization: `Bearer ${token}`,
          },
          signal: controller.signal,
        });

        if (!response.ok) {
          const error = new Error(
            `Model download failed (${response.status})`
          );

          error.status = response.status;

          throw error;
        }

        const blob = await response.blob();

        if (cancelled) return;

        blobUrl = URL.createObjectURL(blob);

        saveActiveModel(sourceModel);

        setModel(blobUrl);

      } catch (error) {
        if (cancelled || error.name === "AbortError") {
          return;
        }

        console.warn(
          "Model unavailable. Loading default model.",
          error.message
        );

        setModel(defaultModel);

        if (
          [401, 403, 404, 410].includes(error.status) ||
          !getToken()
        ) {
          clearActiveModel();

          if (requestedModel) {
            setParams(
              (previous) => {
                const next = new URLSearchParams(previous);
                next.delete("model");
                return next;
              },
              { replace: true }
            );
          }
        }
      }
    };

    loadModel();

    return () => {
      cancelled = true;

      controller.abort();

      if (blobUrl) {
        URL.revokeObjectURL(blobUrl);
      }
    };

  }, [sourceModel, requestedModel, defaultModel, setParams]);

  return model;
}
