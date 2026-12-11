
import { useActiveModel } from "../services/activeModel";
import { useSearchParams, useNavigate } from "react-router-dom";
import { useState } from "react";

import ModelViewer from "../viewer/ModelViewer";
import "../styles/StudioPage.css";

export default function ModelEditor() {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const [error, setError] = useState("");

  const defaultModel = "/models/household/Grandfathers Clock.glb";
  const activeModel = useActiveModel(defaultModel);
  const restoreVersionId = params.get("restoreVersion");

  return (
    <section className="mx-studio-page">
      <ModelViewer
        initialModule="editing"
        modelUrl={
          new URLSearchParams(window.location.search).get("model")
          || activeModel
        }
        restoreVersionId={restoreVersionId}
        onGenerate={() => navigate("/app/creation")}
        onError={(e) => setError(String(e?.message || e))}
      />

      {error && (
        <div role="alert" className="mx-studio-page-error">
          {error}
          <button onClick={() => setError("")} aria-label="Dismiss error">
            ×
          </button>
        </div>
      )}
    </section>
  );
}
