import { useEffect } from "react";
import { useSearchParams } from "react-router-dom";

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

  const model =
    requestedModel ||
    getActiveModel() ||
    defaultModel;

  useEffect(() => {
    if (requestedModel) {
      saveActiveModel(requestedModel);
    }
  }, [requestedModel]);

  return model;
}