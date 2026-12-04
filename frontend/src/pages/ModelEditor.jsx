
import {
  useSearchParams,
  useNavigate,
} from "react-router-dom";

import { useState } from "react";

import ModelViewer from "../viewer/ModelViewer";

import "../styles/StudioPage.css";

export default function ModelEditor() {
  const [params] = useSearchParams();

  const navigate = useNavigate();

  const [error, setError] = useState("");

  return (
    <section className="mx-studio-page">

      <ModelViewer
        initialModule="editing"
        modelUrl={
          params.get("model") ||
          "/models/household/Telescope.glb"
        }
        onGenerate={() =>
          navigate("/app/creation")
        }
        onError={(error) =>
          setError(
            String(error?.message || error)
          )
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
