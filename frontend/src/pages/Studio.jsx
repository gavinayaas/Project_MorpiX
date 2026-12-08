import { useSearchParams, useNavigate } from "react-router-dom";
import { useState } from "react";

import ModelViewer from "../viewer/ModelViewer";
import "../styles/StudioPage.css";

export default function Studio() {
  const [params] = useSearchParams();
  const navigate = useNavigate();

  const [error, setError] = useState("");

  const defaultModel =
    "/models/household/Grandfathers Clock.glb";

  return (
    <section className="mx-studio-page">
      <ModelViewer
        modelUrl={params.get("model") || defaultModel}
        onGenerate={() => navigate("/app/creation")}
        onError={(e) =>
          setError(String(e?.message || e))
        }
      />

      {error && (
        <div
          role="alert"
          className="mx-studio-page-error"
        >
          {error}

          <button
            onClick={() => setError("")}
            aria-label="Dismiss error"
          >
            ×
          </button>
        </div>
      )}
    </section>
  );
}