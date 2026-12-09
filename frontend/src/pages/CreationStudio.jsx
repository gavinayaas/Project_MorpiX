
import {
  useState,
  useEffect,
  useRef,
} from "react";

import {
  Link,
  useSearchParams,
} from "react-router-dom";

import {
  ImagePlus,
  Images,
  Box,
  Upload,
  Sparkles,
  X,
  ArrowUpRight,
} from "lucide-react";

import {
  generate,
  status,
  generatedModelUrl,
} from "../services/moduleApi";

import "../styles/CreationStudio.css";

export default function CreationStudio() {
  const [params] = useSearchParams();

  const [mode, setMode] = useState(
    params.get("tab") === "import"
      ? "import"
      : "single"
  );

  const [files, setFiles] = useState([]);
  const [preview, setPreview] = useState(null);
  const [job, setJob] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [drag, setDrag] = useState(false);

  const controller = useRef(null);
  const input = useRef(null);

  useEffect(() => {
    return () => controller.current?.abort();
  }, []);

  useEffect(() => {
    if (!files[0]) {
      setPreview(null);
      return;
    }

    const url = URL.createObjectURL(files[0]);

    setPreview(url);

    return () => URL.revokeObjectURL(url);
  }, [files]);

  function choose(list) {
    if (busy) return;

    setError("");
    setJob(null);

    const next = Array.from(list);

    const invalid = next.some(
      (file) =>
        !/\.(png|jpe?g|webp)$/i.test(file.name) ||
        file.size > 10 * 1024 * 1024
    );

    if (invalid) {
      setError(
        "Choose PNG, JPG or WEBP up to 10 MB each."
      );

      return;
    }

    setFiles(
      mode === "multi"
        ? next
        : next.slice(0, 1)
    );
  }

  async function run() {
    if (
      busy ||
      !files[0] ||
      mode !== "single"
    ) return;

    setBusy(true);
    setError("");
    setJob(null);

    const abortController =
      new AbortController();

    controller.current = abortController;

    try {
      let result = await generate(
        files[0],
        abortController.signal
      );

      setJob(result);

      for (
        let i = 0;
        i < 120 &&
        !["completed", "failed"].includes(
          result.status
        );
        i++
      ) {
        await new Promise((resolve) =>
          setTimeout(resolve, 2500)
        );

        if (abortController.signal.aborted) {
          return;
        }

        result = await status(
          result.job_id,
          abortController.signal
        );

        setJob(result);
      }

      if (result.status === "failed") {
        setError(
          result.error || "Generation failed"
        );
      } else if (
        result.status !== "completed"
      ) {
        setError(
          "Polling timed out. The server job may still be running."
        );
      }

    } catch (error) {
      if (!abortController.signal.aborted) {
        setError(error.message);
      }
    } finally {
      if (!abortController.signal.aborted) {
        setBusy(false);
      }
    }
  }

  const tabs = [
    ["single", "Single image", ImagePlus],
    ["multi", "Multi-view", Images],
    ["import", "Import model", Upload],
  ];

  return (
    <section className="mc-page">

      <header>
        <small>CREATIVE WORKSPACE</small>

        <h1>AI Creation Studio</h1>

        <p>
          Turn your inspiration into a
          three-dimensional asset.
        </p>
      </header>

      <nav className="mc-tabs">
        {tabs.map(([id, label, Icon]) => (
          <button
            key={id}
            disabled={busy}
            aria-pressed={mode === id}
            onClick={() => {
              setMode(id);
              setFiles([]);
              setJob(null);
              setError("");
            }}
          >
            <Icon size={18} />
            {label}
          </button>
        ))}
      </nav>

      <div className="mc-grid">

        <article className="mc-card">

          <h2>
            {mode === "import"
              ? "Import an asset"
              : "Source images"}
          </h2>

          {mode === "import" ? (
            <>
              <p>
                Import a local GLB or
                self-contained GLTF directly
                in Studio.
              </p>

              <Link
                className="mc-primary"
                to="/app/studio"
              >
                Open Studio
                <ArrowUpRight size={17} />
              </Link>
            </>
          ) : (
            <>
              <input
                ref={input}
                type="file"
                hidden
                multiple={mode === "multi"}
                accept="image/png,image/jpeg,image/webp"
                onChange={(event) => {
                  choose(event.target.files);
                  event.target.value = "";
                }}
              />

              <div
                className={
                  "mc-drop " +
                  (drag ? "drag" : "")
                }
                onDragOver={(event) => {
                  event.preventDefault();

                  if (!busy) setDrag(true);
                }}
                onDragLeave={() =>
                  setDrag(false)
                }
                onDrop={(event) => {
                  event.preventDefault();
                  setDrag(false);

                  choose(
                    event.dataTransfer.files
                  );
                }}
              >
                {preview ? (
                  <img
                    src={preview}
                    alt="Source image"
                  />
                ) : (
                  <>
                    <ImagePlus size={42} />

                    <strong>
                      Drop your image here
                    </strong>

                    <span>
                      PNG, JPG, WEBP · up to 10 MB
                    </span>
                  </>
                )}

                <button
                  className="mc-secondary"
                  disabled={busy}
                  onClick={() =>
                    input.current.click()
                  }
                >
                  {preview
                    ? "Replace image"
                    : "Browse files"}
                </button>
              </div>

              {files.map((file, index) => (
                <div
                  className="mc-file"
                  key={index}
                >
                  {file.name}

                  <button
                    aria-label={
                      "Remove " + file.name
                    }
                    disabled={busy}
                    onClick={() =>
                      setFiles((previous) =>
                        previous.filter(
                          (_, i) => i !== index
                        )
                      )
                    }
                  >
                    <X size={16} />
                  </button>
                </div>
              ))}

              {mode === "multi" ? (
                <p className="mc-note">
                  Multi-image provider support
                  is not verified.
                  Generation is disabled.
                </p>
              ) : (
                <button
                  className="mc-primary"
                  disabled={
                    busy || !files.length
                  }
                  onClick={run}
                >
                  <Sparkles size={18} />

                  {busy
                    ? "Generating..."
                    : "Generate 3D"}
                </button>
              )}
            </>
          )}

        </article>

        <article className="mc-card">

          <h2>Generation result</h2>

          <div className="mc-result">

            <Box
              size={54}
              className={
                busy ? "mc-spin" : ""
              }
            />

            <strong>
              {job?.status === "completed"
                ? "Model ready"
                : busy
                  ? "Processing your image"
                  : "Your next creation"}
            </strong>

            <span>
              {job
                ? `${job.status} · ${job.stage || ""}`
                : "Generated assets will appear here."}
            </span>

            {job?.status === "completed" &&
              job.glb_download_url && (
                <Link
                  className="mc-primary"
                  to={
                    "/app/studio?model=" +
                    encodeURIComponent(
                      generatedModelUrl(job)
                    )
                  }
                >
                  Open result in Studio
                  <ArrowUpRight size={16} />
                </Link>
              )}

          </div>

          {error && (
            <p
              role="alert"
              className="mc-note"
            >
              {error}
            </p>
          )}

        </article>

      </div>
    </section>
  );
}
