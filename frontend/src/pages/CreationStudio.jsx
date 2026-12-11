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
  Clock,
  Cpu,
  CheckCircle2,
  AlertCircle,
  Download,
  RefreshCw,
  Layers,
  Activity,
  Square,
} from "lucide-react";

import {
  generate,
  status,
  generatedModelUrl,
} from "../services/moduleApi";

import GenerationModes from "../components/GenerationModes";

import "../styles/CreationStudio.css";

const ENGINE_NAMES = {
  auto: "Automatic",
  fast: "Stable Fast 3D",
  quality: "Hunyuan3D 2.1",
  scene: "SAM + TripoSR",
};

const TERMINAL_STATES = [
  "completed",
  "failed",
];

const POLLING_INTERVAL = 2500;

const POLLING_LIMITS = {
  fast: 300000,
  auto: 900000,
  quality: 600000,
  scene: 1800000,
};

function formatTime(seconds) {
  const minutes = Math.floor(seconds / 60);
  const remaining = seconds % 60;

  return `${String(minutes).padStart(2, "0")}:${String(
    remaining
  ).padStart(2, "0")}`;
}

function wait(milliseconds, signal) {
  return new Promise((resolve, reject) => {
    if (signal.aborted) {
      reject(new DOMException("Aborted", "AbortError"));
      return;
    }

    const onAbort = () => {
      clearTimeout(timer);

      reject(
        new DOMException("Aborted", "AbortError")
      );
    };

    const timer = setTimeout(() => {
      signal.removeEventListener("abort", onAbort);
      resolve();
    }, milliseconds);

    signal.addEventListener(
      "abort",
      onAbort,
      { once: true }
    );
  });
}

export default function CreationStudio() {
  const [params] = useSearchParams();

  const [mode, setMode] = useState(
    params.get("tab") === "import"
      ? "import"
      : "single"
  );

  const [generationMode, setGenerationMode] =
    useState("fast");

  const [files, setFiles] = useState([]);
  const [preview, setPreview] = useState(null);
  const [job, setJob] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [drag, setDrag] = useState(false);
  const [elapsed, setElapsed] = useState(0);
  const [startedAt, setStartedAt] = useState(null);
  const [notice, setNotice] = useState("");

  const controller = useRef(null);
  const input = useRef(null);

  const activeJob = useRef(null);
  const running = useRef(false);

  const completed = job?.status === "completed";
  const failed = job?.status === "failed";

  const progress =
    completed
      ? 100
      : Number.isFinite(Number(job?.progress))
        ? Math.max(
            0,
            Math.min(99, Number(job.progress))
          )
        : null;

  const modelUrl =
    completed && job?.glb_download_url
      ? generatedModelUrl(job)
      : null;

  useEffect(() => {
    return () => {
      controller.current?.abort();
    };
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

  useEffect(() => {
    if (!busy || !startedAt) return;

    const update = () => {
      setElapsed(
        Math.floor(
          (Date.now() - startedAt) / 1000
        )
      );
    };

    update();

    const timer = setInterval(update, 1000);

    return () => clearInterval(timer);
  }, [busy, startedAt]);

  function resetResult() {
    setJob(null);
    setError("");
    setNotice("");
    setElapsed(0);
    setStartedAt(null);

    activeJob.current = null;
  }

  function choose(list) {
    if (running.current) return;

    const next = Array.from(list || []);

    if (!next.length) return;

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

    resetResult();

    setFiles(
      mode === "multi"
        ? next.slice(0, 8)
        : next.slice(0, 1)
    );
  }

  function changeTab(id) {
    if (running.current) return;

    setMode(id);
    setFiles([]);
    setPreview(null);

    resetResult();
  }

  function changeEngine(engine) {
    if (running.current) return;

    setGenerationMode(engine);

    resetResult();
  }

  function removeFile(index) {
    if (running.current) return;

    setFiles((previous) =>
      previous.filter(
        (_, i) => i !== index
      )
    );

    resetResult();
  }

  async function pollJob(
    initialResult,
    signal,
    selectedEngine
  ) {
    let result = initialResult;

    const deadline =
      Date.now() +
      POLLING_LIMITS[selectedEngine];

    while (
      !TERMINAL_STATES.includes(result.status) &&
      Date.now() < deadline
    ) {
      await wait(
        POLLING_INTERVAL,
        signal
      );

      result = await status(
        result.job_id,
        signal
      );

      if (signal.aborted) return null;

      activeJob.current = result;

      setJob(result);
    }

    return result;
  }

  async function run(resume = false) {
    if (
      running.current ||
      !files[0] ||
      mode !== "single"
    ) {
      return;
    }

    running.current = true;

    controller.current?.abort();

    const abortController =
      new AbortController();

    controller.current = abortController;

    setBusy(true);
    setError("");
    setNotice("");

    if (!resume) {
      setJob(null);
      setElapsed(0);
      setStartedAt(Date.now());

      activeJob.current = null;
    }

    try {
      let result;

      if (
        resume &&
        activeJob.current?.job_id
      ) {
        result = await status(
          activeJob.current.job_id,
          abortController.signal
        );
      } else {
        result = await generate(
          files[0],
          abortController.signal,
          generationMode
        );
      }

      if (abortController.signal.aborted) {
        return;
      }

      if (!result?.job_id) {
        throw new Error(
          "Generation server returned no job identifier."
        );
      }

      activeJob.current = result;

      setJob(result);

      result = await pollJob(
        result,
        abortController.signal,
        generationMode
      );

      if (
        !result ||
        abortController.signal.aborted
      ) {
        return;
      }

      if (result.status === "failed") {
        setError(
          result.error ||
          "3D model generation failed."
        );
      } else if (
        result.status === "completed"
      ) {
        setNotice(
          "Your 3D model is ready."
        );
      } else {
        setNotice(
          "The server is still processing your model. " +
          "Use Resume Tracking to check its progress."
        );
      }

    } catch (exception) {
      if (!abortController.signal.aborted) {
        setError(
          exception.message ||
          "Unable to complete generation."
        );
      }
    } finally {
      if (
        controller.current === abortController
      ) {
        running.current = false;

        if (!abortController.signal.aborted) {
          setBusy(false);
        }
      }
    }
  }

  function stopWaiting() {
    controller.current?.abort();

    controller.current = null;
    running.current = false;

    setBusy(false);

    setNotice(
      activeJob.current?.job_id
        ? "Tracking stopped. The backend job may still be running."
        : "Request stopped. The server may already have received it."
    );
  }

  function downloadModel() {
    if (!modelUrl) return;

    const anchor =
      document.createElement("a");

    anchor.href = modelUrl;
    anchor.download =
      `MorphiX-${job.job_id}.glb`;

    document.body.appendChild(anchor);

    anchor.click();
    anchor.remove();
  }

  const tabs = [
    ["single", "Single image", ImagePlus],
    ["multi", "Multi-view", Images],
    ["import", "Import model", Upload],
  ];

  const canResume =
    !busy &&
    Boolean(activeJob.current?.job_id) &&
    !TERMINAL_STATES.includes(
      activeJob.current?.status
    );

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

      <div className="mc-engine-summary">

        <div>
          <Cpu size={20} />

          <span>
            <small>Generation engine</small>
            <strong>
              {job?.engine ||
                ENGINE_NAMES[generationMode]}
            </strong>
          </span>
        </div>

        <div>
          <Layers size={20} />

          <span>
            <small>Output formats</small>
            <strong>GLB / OBJ</strong>
          </span>
        </div>

        <div>
          <Activity size={20} />

          <span>
            <small>Generation status</small>
            <strong>
              {busy
                ? "Processing"
                : completed
                  ? "Completed"
                  : failed
                    ? "Failed"
                    : canResume
                      ? "Tracking paused"
                      : "Ready"}
            </strong>
          </span>
        </div>

        <div>
          <Clock size={20} />

          <span>
            <small>Elapsed time</small>
            <strong>
              {formatTime(elapsed)}
            </strong>
          </span>
        </div>

      </div>

      <nav className="mc-tabs">
        {tabs.map(([id, label, Icon]) => (
          <button
            key={id}
            type="button"
            disabled={busy}
            aria-pressed={mode === id}
            onClick={() => changeTab(id)}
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
                  type="button"
                  className="mc-secondary"
                  disabled={busy}
                  onClick={() =>
                    input.current?.click()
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
                  key={`${file.name}-${index}`}
                >
                  <span>{file.name}</span>

                  <small>
                    {(file.size / 1024 / 1024)
                      .toFixed(2)} MB
                  </small>

                  <button
                    type="button"
                    aria-label={
                      "Remove " + file.name
                    }
                    disabled={busy}
                    onClick={() =>
                      removeFile(index)
                    }
                  >
                    <X size={16} />
                  </button>
                </div>
              ))}

              {mode === "multi" ? (
                <p className="mc-note">
                  Multi-view reconstruction
                  requires a compatible provider.
                  Use Full Scene mode for multiple
                  objects within one image.
                </p>
              ) : (
                <>
                  <GenerationModes
                    value={generationMode}
                    onChange={changeEngine}
                    disabled={busy}
                  />

                  {generationMode === "scene" && (
                    <div className="mc-engine-note">
                      <Layers size={18} />

                      <div>
                        <strong>
                          Multi-object reconstruction
                        </strong>

                        <p>
                          Detects individual objects
                          and combines reconstructed
                          meshes into one scene.
                          Processing may take longer.
                        </p>
                      </div>
                    </div>
                  )}

                  {generationMode === "quality" && (
                    <div className="mc-engine-note">
                      <Cpu size={18} />

                      <div>
                        <strong>
                          Dedicated GPU required
                        </strong>

                        <p>
                          High Quality mode requires
                          a configured Hunyuan3D
                          generation endpoint.
                        </p>
                      </div>
                    </div>
                  )}

                  <button
                    type="button"
                    className="mc-primary"
                    disabled={
                      busy ||
                      !files.length ||
                      canResume
                    }
                    onClick={() => run(false)}
                  >
                    <Sparkles size={18} />

                    {busy
                      ? "Generating..."
                      : "Generate 3D"}
                  </button>

                  {busy && (
                    <button
                      type="button"
                      className="mc-stop"
                      onClick={stopWaiting}
                    >
                      <Square size={15} />
                      Stop waiting
                    </button>
                  )}

                  {canResume && (
                    <button
                      type="button"
                      className="mc-secondary mc-resume"
                      onClick={() => run(true)}
                    >
                      <RefreshCw size={16} />
                      Resume Tracking
                    </button>
                  )}
                </>
              )}
            </>
          )}

        </article>

        <article className="mc-card mc-result-card">

          <div className="mc-result-heading">
            <h2>Generation result</h2>

            <span
              className={
                "mc-status-pill " +
                (busy ? "processing" : "")
              }
            >
              <i />

              {busy
                ? "Processing"
                : completed
                  ? "Completed"
                  : failed
                    ? "Failed"
                    : "Standby"}
            </span>
          </div>

          <div className="mc-result">

            <div
              className={
                "mc-generation-orbit " +
                (busy ? "active" : "")
              }
            >
              <div className="mc-orbit-ring" />
              <div className="mc-orbit-ring second" />
              <div className="mc-orbit-ring third" />

              <div className="mc-generation-icon">
                {completed ? (
                  <CheckCircle2 size={54} />
                ) : failed ? (
                  <AlertCircle size={54} />
                ) : (
                  <Box
                    size={54}
                    className={
                      busy ? "mc-spin" : ""
                    }
                  />
                )}
              </div>
            </div>

            <strong>
              {completed
                ? "Your model is ready"
                : failed
                  ? "Generation unsuccessful"
                  : busy
                    ? "Creating your 3D model"
                    : "Your next creation"}
            </strong>

            <span>
              {job?.stage ||
                (busy
                  ? "Connecting to generation engine..."
                  : "Generated assets will appear here.")}
            </span>

            {busy && (
              <div className="mc-generation-progress">

                <div className="mc-progress-label">
                  <span>
                    {job?.stage ||
                      "Preparing generation"}
                  </span>

                  <strong>
                    {progress === null
                      ? "Processing"
                      : `${progress}%`}
                  </strong>
                </div>

                <div
                  className="mc-progress-track"
                  role="progressbar"
                  aria-label="Model generation progress"
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-valuenow={
                    progress === null
                      ? undefined
                      : progress
                  }
                >
                  <div
                    className={
                      "mc-progress-fill " +
                      (progress === null
                        ? "indeterminate"
                        : "")
                    }
                    style={
                      progress === null
                        ? undefined
                        : {
                            width: `${progress}%`,
                          }
                    }
                  />
                </div>

                <div className="mc-progress-meta">
                  <span>
                    <Clock size={13} />
                    {formatTime(elapsed)}
                  </span>

                  <span>
                    <Cpu size={13} />
                    {job?.engine ||
                      ENGINE_NAMES[generationMode]}
                  </span>
                </div>

              </div>
            )}

            {completed && modelUrl && (
              <div className="mc-result-actions">

                <Link
                  className="mc-primary"
                  to={
                    "/app/studio?model=" +
                    encodeURIComponent(modelUrl)
                  }
                >
                  Open result in Studio
                  <ArrowUpRight size={16} />
                </Link>

                <button
                  type="button"
                  className="mc-secondary"
                  onClick={downloadModel}
                >
                  <Download size={16} />
                  Download GLB
                </button>

              </div>
            )}

            {failed && (
              <button
                type="button"
                className="mc-secondary"
                disabled={!files.length || busy}
                onClick={() => run(false)}
              >
                <RefreshCw size={16} />
                Retry Generation
              </button>
            )}

          </div>

          {job?.job_id && (
            <div className="mc-job-details">

              <div>
                <small>Job identifier</small>
                <strong>{job.job_id}</strong>
              </div>

              <div>
                <small>Generation engine</small>
                <strong>
                  {job.engine ||
                    ENGINE_NAMES[generationMode]}
                </strong>
              </div>

              <div>
                <small>Current status</small>
                <strong>{job.status}</strong>
              </div>

              <div>
                <small>Elapsed time</small>
                <strong>
                  {formatTime(elapsed)}
                </strong>
              </div>

              {Number.isFinite(
                job.generated_objects
              ) && (
                <div>
                  <small>Generated objects</small>
                  <strong>
                    {job.generated_objects}
                  </strong>
                </div>
              )}

            </div>
          )}

          {Array.isArray(job?.warnings) &&
            job.warnings.length > 0 && (
              <div className="mc-generation-warning">

                <strong>
                  <AlertCircle size={16} />
                  Generation warnings
                </strong>

                {job.warnings.map(
                  (warning, index) => (
                    <p key={index}>
                      {warning}
                    </p>
                  )
                )}

              </div>
            )}

          {notice && (
            <div
              role="status"
              className="mc-generation-notice"
            >
              <Activity size={18} />
              <span>{notice}</span>
            </div>
          )}

          {error && (
            <div
              role="alert"
              className="mc-generation-error"
            >
              <AlertCircle size={19} />

              <div>
                <strong>Generation error</strong>
                <p>{error}</p>
              </div>
            </div>
          )}

        </article>

      </div>
    </section>
  );
}
