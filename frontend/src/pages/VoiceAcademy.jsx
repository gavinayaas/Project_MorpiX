
import { useState, useRef, useCallback } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { OrbitControls } from "@react-three/drei";
import {
  Mic,
  MicOff,
  AudioLines,
  Activity,
  Box,
  RotateCcw,
  RotateCw,
  ZoomIn,
  ZoomOut,
  Layers,
  Grid3X3,
  CheckCircle2,
  Globe,
  History,
  Send,
  Play,
  Pause,
  ArrowUpRight,
  ShieldCheck,
  Volume2,
  VolumeX,
  Terminal,
  Sparkles,
  AlertCircle,
  Trash2,
} from "lucide-react";

import useVoiceRecognition from "../voice/voiceRecognition";
import {
  DEFAULT_VOICE_SETTINGS,
} from "../voice/voiceCommands";

import "../styles/VoiceAcademy.css";

const INITIAL_MODEL = {
  rotation: 0,
  scale: 1,
  wireframe: false,
  xray: false,
  spinning: false,
};

const LESSONS = [
  {
    title: "Rotate Left",
    command: "rotate left",
    description: "Rotate the practice model to the left.",
    icon: RotateCcw,
  },
  {
    title: "Rotate Right",
    command: "rotate right",
    description: "Change the model orientation.",
    icon: RotateCw,
  },
  {
    title: "Zoom In",
    command: "zoom in",
    description: "Increase the size of the model.",
    icon: ZoomIn,
  },
  {
    title: "Zoom Out",
    command: "zoom out",
    description: "Reduce the model size.",
    icon: ZoomOut,
  },
  {
    title: "Wireframe",
    command: "show wireframe",
    description: "Reveal the underlying geometry.",
    icon: Grid3X3,
  },
  {
    title: "Solid View",
    command: "show texture",
    description: "Restore the solid material.",
    icon: Layers,
  },
  {
    title: "Auto Rotation",
    command: "start rotation",
    description: "Start continuous model rotation.",
    icon: Play,
  },
  {
    title: "Stop Rotation",
    command: "stop rotation",
    description: "Pause automatic movement.",
    icon: Pause,
  },
  {
    title: "Reset View",
    command: "reset view",
    description: "Return to the initial model state.",
    icon: Box,
  },
];

const WAVE = [
  12, 20, 30, 18, 42, 55, 32, 70,
  48, 82, 60, 95, 75, 100, 65,
  85, 48, 70, 38, 52, 25, 40,
  18, 26, 12,
];

function PracticeModel({ state }) {
  const model = useRef(null);
  const spin = useRef(0);

  useFrame((_, delta) => {
    if (!model.current) return;

    if (state.spinning) {
      spin.current += delta * 0.65;
    }

    const target = state.rotation + spin.current;
    const smooth = 1 - Math.exp(-delta * 7);

    model.current.rotation.y +=
      (target - model.current.rotation.y) * smooth;

    model.current.rotation.x = 0.2;

    const scale = model.current.scale.x;

    model.current.scale.setScalar(
      scale + (state.scale - scale) * smooth
    );
  });

  return (
    <group ref={model}>
      <mesh>
        <icosahedronGeometry args={[1.15, 1]} />

        <meshStandardMaterial
          color="#c89b60"
          metalness={0.72}
          roughness={0.24}
          wireframe={state.wireframe}
          transparent={state.xray}
          opacity={state.xray ? 0.25 : 1}
          depthWrite={!state.xray}
          flatShading
        />
      </mesh>

      {!state.wireframe && (
        <mesh scale={1.003}>
          <icosahedronGeometry args={[1.15, 1]} />

          <meshBasicMaterial
            color="#f7d9a0"
            wireframe
            transparent
            opacity={0.22}
          />
        </mesh>
      )}
    </group>
  );
}

function PracticeScene({ state, resetKey }) {
  return (
    <Canvas
      camera={{
        position: [3.6, 2.1, 4.5],
        fov: 42,
      }}
      gl={{
        antialias: true,
        alpha: true,
      }}
      dpr={[1, 1.75]}
    >
      <ambientLight intensity={1.3} />

      <directionalLight
        position={[4, 6, 4]}
        intensity={4}
        color="#ffe1ad"
      />

      <directionalLight
        position={[-4, 2, -3]}
        intensity={2}
        color="#d6a66a"
      />

      <pointLight
        position={[0, -2, 3]}
        intensity={8}
        color="#8c6038"
      />

      <PracticeModel
        key={resetKey}
        state={state}
      />

      <gridHelper
        args={[12, 24, "#735436", "#30251b"]}
        position={[0, -1.6, 0]}
      />

      <OrbitControls
        key={`camera-${resetKey}`}
        enablePan={false}
        enableDamping
        minDistance={3}
        maxDistance={12}
      />
    </Canvas>
  );
}

export default function VoiceAcademy() {
  const [enabled, setEnabled] = useState(false);

  const [model, setModel] = useState({
    ...INITIAL_MODEL,
  });

  const [resetKey, setResetKey] = useState(0);

  const [settings, setSettings] = useState({
    ...DEFAULT_VOICE_SETTINGS,
    voiceFeedback: false,
  });

  const [selected, setSelected] = useState(0);
  const [manual, setManual] = useState("");
  const [completed, setCompleted] = useState([]);
  const [busy, setBusy] = useState(false);

  const [feedback, setFeedback] = useState(
    "Waiting for your first command."
  );

  const handleCommand = useCallback((text) => {
    const command = String(text)
      .trim()
      .toLowerCase();

    switch (command) {
      case "rotate left":
        setModel((p) => ({
          ...p,
          rotation: p.rotation + Math.PI / 4,
        }));
        break;

      case "rotate right":
        setModel((p) => ({
          ...p,
          rotation: p.rotation - Math.PI / 4,
        }));
        break;

      case "zoom in":
        setModel((p) => ({
          ...p,
          scale: Math.min(p.scale * 1.18, 2),
        }));
        break;

      case "zoom out":
        setModel((p) => ({
          ...p,
          scale: Math.max(p.scale * 0.85, 0.45),
        }));
        break;

      case "show wireframe":
        setModel((p) => ({
          ...p,
          wireframe: true,
          xray: false,
        }));
        break;

      case "show texture":
        setModel((p) => ({
          ...p,
          wireframe: false,
          xray: false,
        }));
        break;

      case "enable x-ray":
        setModel((p) => ({
          ...p,
          wireframe: false,
          xray: true,
        }));
        break;

      case "start rotation":
        setModel((p) => ({
          ...p,
          spinning: true,
        }));
        break;

      case "stop rotation":
        setModel((p) => ({
          ...p,
          spinning: false,
        }));
        break;

      case "reset view":
        setModel({ ...INITIAL_MODEL });
        setResetKey((p) => p + 1);
        break;

      default:
        setFeedback(
          "This command is available in the full 3D Studio, not the practice model."
        );
        return false;
    }

    setFeedback(`Executed: ${command}`);

    setCompleted((previous) =>
      previous.includes(command)
        ? previous
        : [...previous, command]
    );

    return true;
  }, []);

  const voice = useVoiceRecognition(
    enabled,
    handleCommand,
    settings
  );

  const {
    supported,
    listening,
    speaking,
    speechDetected,
    transcript,
    interimTranscript,
    confidence,
    history = [],
    commandCount = 0,
    failedCount = 0,
    error,
    isProcessing,
    runManualCommand,
    clearHistory,
    clearTranscript,
    retry,
    cancelSpeech,
  } = voice;

  const activeLesson = LESSONS[selected];
  const LessonIcon = activeLesson.icon;

  const active =
    listening || speechDetected || speaking;

  const completedLessons = LESSONS.filter(
    (lesson) => completed.includes(lesson.command)
  ).length;

  const progress = Math.round(
    (completedLessons / LESSONS.length) * 100
  );

  const attempts = commandCount + failedCount;

  const acceptance = attempts
    ? Math.round((commandCount / attempts) * 100)
    : null;

  async function executeManual(command) {
    if (!command.trim() || busy || isProcessing) {
      return;
    }

    setBusy(true);

    try {
      await runManualCommand(command);
    } finally {
      setBusy(false);
    }
  }

  async function submitManual(event) {
    event.preventDefault();

    if (!manual.trim()) return;

    const command = manual.trim();
    setManual("");

    await executeManual(command);
  }

  function updateSetting(key, value) {
    setSettings((previous) => ({
      ...previous,
      [key]: value,
    }));
  }

  return (
    <main className="mva-page">

      {/* HERO SECTION */}

      <section className="mva-hero">
        <div className="mva-hero-content">
          <span className="mva-eyebrow">
            <AudioLines size={15} />
            MORPHIX VOICE INTELLIGENCE
          </span>

          <h1>
            Your voice.
            <br />
            <span>Your control.</span>
          </h1>

          <p>
            Discover a new way to interact with
            three-dimensional objects using
            natural voice commands.
          </p>

          <div className="mva-hero-tags">
            <span>
              <Globe size={14} />
              English & Tamil
            </span>

            <span>
              <Mic size={14} />
              Voice recognition
            </span>

            <span>
              <Box size={14} />
              Interactive practice
            </span>
          </div>
        </div>

        <div className="mva-hero-art">
          <div className="mva-art-ring ring-one" />
          <div className="mva-art-ring ring-two" />
          <div className="mva-art-ring ring-three" />

          <div className="mva-art-mic">
            <Mic size={60} strokeWidth={1.2} />
          </div>

          <div className="mva-art-label">
            <span />
            VOICE INTERFACE
          </div>
        </div>
      </section>

      {/* STATISTICS */}

      <section className="mva-stat-grid">
        <article className="mva-stat">
          <div className="mva-stat-icon">
            <Activity size={20} />
          </div>

          <div>
            <span>Voice engine</span>
            <strong>
              {listening
                ? "Listening"
                : enabled
                  ? "Enabled"
                  : "Standby"}
            </strong>
          </div>
        </article>

        <article className="mva-stat">
          <div className="mva-stat-icon">
            <CheckCircle2 size={20} />
          </div>

          <div>
            <span>Accepted commands</span>
            <strong>{commandCount}</strong>
          </div>
        </article>

        <article className="mva-stat">
          <div className="mva-stat-icon">
            <AudioLines size={20} />
          </div>

          <div>
            <span>Acceptance rate</span>
            <strong>
              {acceptance === null
                ? "—"
                : `${acceptance}%`}
            </strong>
          </div>
        </article>

        <article className="mva-stat">
          <div className="mva-stat-icon">
            <Sparkles size={20} />
          </div>

          <div>
            <span>Lessons completed</span>
            <strong>
              {completedLessons}/{LESSONS.length}
            </strong>
          </div>
        </article>
      </section>

      {/* MAIN WORKSPACE */}

      <section className="mva-workspace">

        {/* PRACTICE MODEL */}

        <article className="mva-panel mva-practice">
          <div className="mva-panel-header">
            <div className="mva-heading">
              <div className="mva-heading-icon">
                <Box size={22} />
              </div>

              <div>
                <h2>Practice workspace</h2>
                <p>Interactive 3D environment</p>
              </div>
            </div>

            <button
              className="mva-icon-button"
              title="Reset model"
              aria-label="Reset model"
              onClick={() => {
                setModel({ ...INITIAL_MODEL });
                setResetKey((p) => p + 1);
              }}
            >
              <RotateCcw size={17} />
            </button>
          </div>

          <div className="mva-model-stage">
            <div className="mva-stage-label">
              <span />
              LIVE 3D PRACTICE
            </div>

            <PracticeScene
              state={model}
              resetKey={resetKey}
            />

            <div className="mva-stage-bottom">
              <span>
                {model.wireframe
                  ? "Wireframe"
                  : model.xray
                    ? "X-Ray"
                    : "Solid material"}
              </span>

              <span>
                {Math.round(model.scale * 100)}%
                scale
              </span>
            </div>
          </div>

          <div className="mva-current-lesson">
            <div className="mva-lesson-icon">
              <LessonIcon size={25} />
            </div>

            <div>
              <span className="mva-eyebrow">
                CURRENT LESSON
              </span>

              <h3>
                “{activeLesson.command}”
              </h3>

              <p>{activeLesson.description}</p>
            </div>

            <button
              className="mva-icon-button"
              title="Execute selected command"
              aria-label="Execute selected command"
              disabled={busy || isProcessing}
              onClick={() =>
                executeManual(activeLesson.command)
              }
            >
              <Play size={17} />
            </button>
          </div>

          <div
            className="mva-feedback"
            aria-live="polite"
          >
            <Terminal size={16} />
            <span>{feedback}</span>
          </div>
        </article>

        {/* VOICE CONTROL */}

        <article className="mva-panel mva-control">
          <div className="mva-panel-header">
            <div className="mva-heading">
              <div className="mva-heading-icon">
                <AudioLines size={22} />
              </div>

              <div>
                <h2>Voice recognition</h2>
                <p>Speak naturally to control</p>
              </div>
            </div>

            <span
              className={`mva-status ${
                active ? "active" : ""
              }`}
            >
              <i />
              {listening
                ? "Listening"
                : speaking
                  ? "Responding"
                  : "Standby"}
            </span>
          </div>

          <div className="mva-visualizer">
            <div
              className={`mva-mic-orbit ${
                active ? "active" : ""
              }`}
            >
              <div className="mva-mic-ring" />

              <button
                type="button"
                className={`mva-mic ${
                  enabled ? "active" : ""
                }`}
                aria-label={
                  enabled
                    ? "Disable microphone"
                    : "Enable microphone"
                }
                aria-pressed={enabled}
                disabled={!supported}
                onClick={() =>
                  setEnabled((p) => !p)
                }
              >
                {enabled ? (
                  <Mic size={34} />
                ) : (
                  <MicOff size={34} />
                )}
              </button>
            </div>

            <div
              className={`mva-wave ${
                active ? "active" : ""
              }`}
              aria-hidden="true"
            >
              {WAVE.map((height, index) => (
                <span
                  key={index}
                  style={{
                    "--wave-height": `${height}%`,
                    "--wave-delay": `${index * -0.07}s`,
                  }}
                />
              ))}
            </div>

            <h3>
              {!supported
                ? "Microphone unavailable"
                : speaking
                  ? "Voice response"
                  : listening
                    ? "Listening to you"
                    : enabled
                      ? "Voice engine enabled"
                      : "Activate your microphone"}
            </h3>

            <p>
              {listening
                ? "Speak one of the practice commands."
                : "Enable voice control to begin."}
            </p>

            <button
              className="mva-primary-button"
              disabled={!supported}
              onClick={() =>
                setEnabled((p) => !p)
              }
            >
              {enabled ? (
                <MicOff size={17} />
              ) : (
                <Mic size={17} />
              )}

              {enabled
                ? "Stop listening"
                : "Start listening"}
            </button>

            {speaking && (
              <button
                className="mva-secondary-button"
                onClick={cancelSpeech}
              >
                Stop voice response
              </button>
            )}
          </div>

          <div className="mva-language">
            <div className="mva-field-label">
              <Globe size={16} />
              Recognition language
            </div>

            <div className="mva-language-options">
              <button
                className={
                  settings.language === "en-IN"
                    ? "selected"
                    : ""
                }
                onClick={() =>
                  updateSetting("language", "en-IN")
                }
              >
                English
              </button>

              <button
                className={
                  settings.language === "ta-IN"
                    ? "selected"
                    : ""
                }
                onClick={() =>
                  updateSetting("language", "ta-IN")
                }
              >
                தமிழ்
              </button>
            </div>
          </div>

          <div className="mva-transcript">
            <div className="mva-transcript-header">
              <span>
                <Terminal size={15} />
                Live transcript
              </span>

              <button
                className="mva-icon-button"
                title="Clear transcript"
                aria-label="Clear transcript"
                onClick={clearTranscript}
              >
                <Trash2 size={14} />
              </button>
            </div>

            <p aria-live="polite">
              {[
                transcript,
                interimTranscript,
              ].filter(Boolean).join(" ") ||
                "Recognized speech will appear here."}
            </p>

            <div className="mva-confidence-label">
              <span>Speech confidence</span>

              <strong>
                {confidence > 0
                  ? `${Math.round(confidence * 100)}%`
                  : "—"}
              </strong>
            </div>

            <div className="mva-progress-track">
              <span
                style={{
                  width: `${Math.max(
                    0,
                    Math.min(100, confidence * 100)
                  )}%`,
                }}
              />
            </div>
          </div>

          {error && (
            <div className="mva-error" role="alert">
              <AlertCircle size={18} />

              <div>
                <strong>Voice engine notice</strong>
                <p>{error}</p>

                {enabled && (
                  <button onClick={retry}>
                    Retry connection
                  </button>
                )}
              </div>
            </div>
          )}

          <form
            className="mva-manual"
            onSubmit={submitManual}
          >
            <label htmlFor="mva-command">
              <Terminal size={15} />
              Manual command
            </label>

            <div className="mva-input-wrap">
              <input
                id="mva-command"
                value={manual}
                onChange={(e) =>
                  setManual(e.target.value)
                }
                placeholder="Try rotate left..."
                autoComplete="off"
              />

              <button
                type="submit"
                aria-label="Execute command"
                disabled={
                  !manual.trim() ||
                  busy ||
                  isProcessing
                }
              >
                <Send size={17} />
              </button>
            </div>
          </form>

          <button
            className="mva-feedback-toggle"
            aria-pressed={settings.voiceFeedback}
            onClick={() =>
              updateSetting(
                "voiceFeedback",
                !settings.voiceFeedback
              )
            }
          >
            {settings.voiceFeedback ? (
              <Volume2 size={17} />
            ) : (
              <VolumeX size={17} />
            )}

            <span>Spoken feedback</span>

            <i
              className={
                settings.voiceFeedback
                  ? "selected"
                  : ""
              }
            />
          </button>
        </article>
      </section>

      {/* LEARNING PROGRESS */}

      <section className="mva-learning">
        <div className="mva-section-header">
          <div>
            <span className="mva-eyebrow">
              DEVELOP YOUR SKILLS
            </span>

            <h2>Voice command library</h2>

            <p>
              Select a lesson and speak its command,
              or execute it manually.
            </p>
          </div>

          <div className="mva-learning-progress">
            <div>
              <span>Session progress</span>
              <strong>{progress}%</strong>
            </div>

            <div className="mva-progress-track">
              <span
                style={{ width: `${progress}%` }}
              />
            </div>
          </div>
        </div>

        <div className="mva-lesson-grid">
          {LESSONS.map((lesson, index) => {
            const Icon = lesson.icon;

            const done = completed.includes(
              lesson.command
            );

            return (
              <button
                key={lesson.command}
                className={`mva-lesson-card ${
                  selected === index
                    ? "selected"
                    : ""
                }`}
                aria-pressed={selected === index}
                onClick={() => setSelected(index)}
              >
                <div className="mva-lesson-top">
                  <div className="mva-lesson-icon">
                    <Icon size={21} />
                  </div>

                  {done ? (
                    <CheckCircle2
                      size={20}
                      className="mva-completed"
                    />
                  ) : (
                    <span>
                      {String(index + 1).padStart(
                        2,
                        "0"
                      )}
                    </span>
                  )}
                </div>

                <h3>{lesson.title}</h3>

                <p>{lesson.description}</p>

                <div className="mva-lesson-footer">
                  <span>
                    {done
                      ? "Completed"
                      : "Select lesson"}
                  </span>

                  <ArrowUpRight size={16} />
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* HISTORY */}

      <section className="mva-panel mva-history">
        <div className="mva-panel-header">
          <div className="mva-heading">
            <div className="mva-heading-icon">
              <History size={22} />
            </div>

            <div>
              <h2>Command history</h2>
              <p>Review your practice session</p>
            </div>
          </div>

          <button
            className="mva-secondary-button"
            onClick={clearHistory}
            disabled={!history.length}
          >
            <Trash2 size={15} />
            Clear history
          </button>
        </div>

        {history.length === 0 ? (
          <div className="mva-empty-history">
            <History size={30} />

            <h3>No commands yet</h3>

            <p>
              Your voice and manual commands will
              appear here.
            </p>
          </div>
        ) : (
          <div className="mva-history-list">
            {history.map((item) => (
              <div
                className="mva-history-item"
                key={item.id}
              >
                <div
                  className={`mva-history-icon ${
                    item.success
                      ? "success"
                      : "failed"
                  }`}
                >
                  {item.success ? (
                    <CheckCircle2 size={18} />
                  ) : (
                    <AlertCircle size={18} />
                  )}
                </div>

                <div>
                  <strong>
                    {item.command ||
                      item.transcript ||
                      "Unknown command"}
                  </strong>

                  <small>
                    {item.source === "voice"
                      ? "Voice command"
                      : "Manual command"}
                  </small>
                </div>

                <span className="mva-history-result">
                  {item.success
                    ? "Executed"
                    : "Failed"}
                </span>

                <time>
                  {new Date(
                    item.timestamp
                  ).toLocaleTimeString()}
                </time>
              </div>
            ))}
          </div>
        )}
      </section>

      <div className="mva-footer">
        <span>
          <ShieldCheck size={16} />
          Browser-based speech recognition
        </span>

        <span>MORPHIX · VOICE ACADEMY</span>
      </div>
    </main>
  );
}
