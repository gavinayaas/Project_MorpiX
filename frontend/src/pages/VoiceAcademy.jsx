import {
  useState,
  useRef,
  useEffect,
  useMemo,
  Suspense,
  Component
} from "react";

import { Canvas, useFrame } from "@react-three/fiber";
import { OrbitControls, Center, Resize, Grid, useGLTF } from "@react-three/drei";

import {
  Mic, MicOff, AudioLines, Box, RotateCcw,
  Terminal, History, Send, Trash2, Download,
  Activity, Command, CheckCircle2
} from "lucide-react";

import { GLTFExporter } from "three/addons/exporters/GLTFExporter.js";
import { useActiveModel } from "../services/activeModel";

import "../styles/VoiceAcademy.css";

const initial = {
  rx: 0,
  ry: 0,
  scale: 1,
  wireframe: false,
  rotating: false,
  color: null,
  showModel: true,
  shapes: []
};

const commands = [
  "Rotate left", "Rotate right",
  "Rotate up", "Rotate down",
  "Zoom in", "Zoom out",
  "Reset view", "Show wireframe",
  "Hide wireframe", "Start rotation",
  "Stop rotation", "Create cube",
  "Create sphere", "Create cone",
  "Create cylinder", "Create torus",
  "Make it blue", "Make it gold",
  "Increase size", "Decrease size",
  "Hide model", "Show model",
  "Delete shape", "Clear shapes",
  "Undo", "Redo", "Export model"
];

class ModelBoundary extends Component {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  render() {
    if (this.state.failed) {
      return (
        <mesh>
          <boxGeometry args={[1, 1, 1]} />
          <meshStandardMaterial color="#d5bd8b" />
        </mesh>
      );
    }

    return this.props.children;
  }
}

function ImportedModel({ url, settings }) {
  const { scene } = useGLTF(url);

  const object = useMemo(() => {
    const clone = scene.clone(true);

    clone.traverse(node => {
      if (!node.isMesh) return;

      const cloneMaterial = material => {
        const copy = material.clone();

        if (copy.color) {
          copy.userData.originalColor = copy.color.clone();
        }

        return copy;
      };

      node.material = Array.isArray(node.material)
        ? node.material.map(cloneMaterial)
        : cloneMaterial(node.material);
    });

    return clone;
  }, [scene]);

  useEffect(() => {
    object.traverse(node => {
      if (!node.isMesh) return;

      const materials = Array.isArray(node.material)
        ? node.material
        : [node.material];

      materials.forEach(material => {
        material.wireframe = settings.wireframe;

        if (material.color) {
          if (settings.color) {
            material.color.set(settings.color);
          } else if (material.userData.originalColor) {
            material.color.copy(
              material.userData.originalColor
            );
          }
        }

        material.needsUpdate = true;
      });
    });
  }, [object, settings.wireframe, settings.color]);

  useEffect(() => {
    return () => {
      object.traverse(node => {
        if (!node.isMesh) return;

        const materials = Array.isArray(node.material)
          ? node.material
          : [node.material];

        materials.forEach(material => material.dispose());
      });
    };
  }, [object]);

  return (
    <Resize scale={2.5}>
      <Center>
        <primitive object={object} />
      </Center>
    </Resize>
  );
}

function CreatedShape({ item, settings }) {
  return (
    <mesh position={item.position}>
      {item.type === "cube" &&
        <boxGeometry args={[1, 1, 1]} />}

      {item.type === "sphere" &&
        <sphereGeometry args={[0.65, 48, 48]} />}

      {item.type === "cone" &&
        <coneGeometry args={[0.6, 1.4, 48]} />}

      {item.type === "cylinder" &&
        <cylinderGeometry args={[0.5, 0.5, 1.4, 48]} />}

      {item.type === "torus" &&
        <torusGeometry args={[0.55, 0.18, 24, 64]} />}

      <meshStandardMaterial
        color={settings.color || item.color}
        wireframe={settings.wireframe}
        metalness={0.25}
        roughness={0.35}
      />
    </mesh>
  );
}

function VoiceScene({ url, settings, sceneRef }) {
  const rotation = useRef(0);

  useFrame((_, delta) => {
    const group = sceneRef.current;
    if (!group) return;

    if (settings.rotating) {
      rotation.current += delta * 0.65;
    } else {
      rotation.current = 0;
    }

    const alpha = 1 - Math.exp(-delta * 10);

    group.rotation.x +=
      (settings.rx - group.rotation.x) * alpha;

    group.rotation.y +=
      (settings.ry + rotation.current -
        group.rotation.y) * alpha;

    group.scale.setScalar(
      group.scale.x +
      (settings.scale - group.scale.x) * alpha
    );
  });

  return (
    <group ref={sceneRef}>
      {settings.showModel && (
        <ModelBoundary key={url}>
          <Suspense fallback={null}>
            <ImportedModel
              url={url}
              settings={settings}
            />
          </Suspense>
        </ModelBoundary>
      )}

      {settings.shapes.map(item => (
        <CreatedShape
          key={item.id}
          item={item}
          settings={settings}
        />
      ))}
    </group>
  );
}

export default function VoiceAcademy() {
  const modelUrl = useActiveModel(
    "/models/household/Telescope.glb"
  );

  const [settings, setSettings] = useState(initial);
  const [listening, setListening] = useState(false);
  const [transcript, setTranscript] = useState("");
  const [manual, setManual] = useState("");
  const [status, setStatus] = useState("Ready");
  const [history, setHistory] = useState([]);
  const [language, setLanguage] = useState("en-IN");
  const [feedback, setFeedback] = useState(false);
  const [search, setSearch] = useState("");

  const settingsRef = useRef(initial);
  const undoRef = useRef([]);
  const redoRef = useRef([]);
  const recognitionRef = useRef(null);
  const sceneRef = useRef(null);
  const controlsRef = useRef(null);
  const executeRef = useRef(null);

  const Recognition =
    window.SpeechRecognition ||
    window.webkitSpeechRecognition;

  function update(next) {
    undoRef.current.push(settingsRef.current);
    redoRef.current = [];

    settingsRef.current = next;
    setSettings(next);
  }

  function report(text, message, success = true) {
    setStatus(message);

    setHistory(previous => [
      {
        id: crypto.randomUUID(),
        text,
        message,
        success,
        time: new Date().toLocaleTimeString()
      },
      ...previous
    ].slice(0, 50));

    if (
      feedback &&
      !recognitionRef.current &&
      window.speechSynthesis
    ) {
      window.speechSynthesis.cancel();

      const utterance =
        new SpeechSynthesisUtterance(message);

      utterance.lang = language;
      window.speechSynthesis.speak(utterance);
    }
  }

  async function exportModel() {
    if (!sceneRef.current) {
      throw new Error("No active scene");
    }

    const exporter = new GLTFExporter();

    const result = await exporter.parseAsync(
      sceneRef.current,
      { binary: true, onlyVisible: true }
    );

    const url = URL.createObjectURL(
      new Blob([result], {
        type: "model/gltf-binary"
      })
    );

    const link = document.createElement("a");

    link.href = url;
    link.download = `MorphiX-Voice-${Date.now()}.glb`;
    link.click();

    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  async function execute(raw) {
    let text = String(raw || "")
      .toLowerCase()
      .replace(/[.,!?]/g, "")
      .replace(/^hey morphix\s*/, "")
      .trim();

    if (!text) return;

    const current = settingsRef.current;

    const aliases = {
      "reset": "reset view",
      "spin": "start rotation",
      "stop": "stop rotation",
      "show texture": "hide wireframe",
      "download glb": "export model",
      "download model": "export model",
      "create box": "create cube",
      "make a cube": "create cube",
      "make it bigger": "increase size",
      "make it smaller": "decrease size"
    };

    text = aliases[text] || text;

    const actions = {
      "rotate left": { ry: current.ry + Math.PI / 6 },
      "rotate right": { ry: current.ry - Math.PI / 6 },
      "rotate up": { rx: current.rx - Math.PI / 6 },
      "rotate down": { rx: current.rx + Math.PI / 6 },

      "zoom in": {
        scale: Math.min(4, current.scale * 1.2)
      },

      "zoom out": {
        scale: Math.max(0.2, current.scale / 1.2)
      },

      "increase size": {
        scale: Math.min(4, current.scale * 1.2)
      },

      "decrease size": {
        scale: Math.max(0.2, current.scale / 1.2)
      },

      "show wireframe": { wireframe: true },
      "hide wireframe": { wireframe: false },
      "start rotation": { rotating: true },
      "stop rotation": { rotating: false },
      "hide model": { showModel: false },
      "show model": { showModel: true },
      "clear shapes": { shapes: [] },

      "delete shape": {
        shapes: current.shapes.slice(0, -1)
      }
    };

    if (Object.hasOwn(actions, text)) {
      update({ ...current, ...actions[text] });
      report(text, "Command executed");
      return;
    }

    if (text === "reset view") {
      update({
        ...current,
        rx: 0,
        ry: 0,
        scale: 1,
        rotating: false,
        wireframe: false,
        color: null
      });

      controlsRef.current?.reset();
      report(text, "View restored");
      return;
    }

    if (text === "undo" || text === "redo") {
      const source =
        text === "undo" ? undoRef : redoRef;

      const target =
        text === "undo" ? redoRef : undoRef;

      if (!source.current.length) {
        report(text, `Nothing to ${text}`, false);
        return;
      }

      target.current.push(current);

      const next = source.current.pop();

      settingsRef.current = next;
      setSettings(next);

      report(text, `${text} completed`);
      return;
    }

    const shapeMatch = text.match(
      /^create (?:a )?(cube|sphere|cone|cylinder|torus)$/
    );

    if (shapeMatch) {
      const type = shapeMatch[1];
      const index = current.shapes.length;

      const item = {
        id: crypto.randomUUID(),
        type,
        color: current.color || "#d5bd8b",
        position: [
          ((index % 3) - 1) * 1.7,
          Math.floor(index / 3) * 1.6,
          1.8
        ]
      };

      update({
        ...current,
        shapes: [...current.shapes, item]
      });

      report(text, `${type} created`);
      return;
    }

    const colors = {
      gold: "#d5bd8b",
      silver: "#c5c9cf",
      white: "#f4f0e8",
      black: "#242424",
      blue: "#709bc9",
      green: "#8dbba0",
      red: "#c86d75",
      purple: "#ad92ce",
      pink: "#d5a2b6",
      yellow: "#ded080"
    };

    const colorMatch = text.match(
      /^(?:make it|change color to|change colour to|color|colour) (.+)$/
    );

    if (
      colorMatch &&
      Object.hasOwn(colors, colorMatch[1])
    ) {
      update({
        ...current,
        color: colors[colorMatch[1]]
      });

      report(text, `Colour changed to ${colorMatch[1]}`);
      return;
    }

    if (text === "export model") {
      try {
        await exportModel();
        report(text, "GLB export completed");
      } catch (error) {
        report(text, error.message, false);
      }

      return;
    }

    report(text, "Unsupported command", false);
  }

  executeRef.current = execute;

  function stopMicrophone() {
    const recognition = recognitionRef.current;

    recognitionRef.current = null;

    if (recognition) {
      recognition.onend = null;
      recognition.onresult = null;
      recognition.onerror = null;

      try {
        recognition.abort();
      } catch {}
    }

    setListening(false);
    setStatus("Microphone stopped");
  }

  function startMicrophone() {
    if (recognitionRef.current) return;

    if (!Recognition) {
      setStatus(
        "Speech recognition unavailable. Use Chrome, Edge or manual commands."
      );

      return;
    }

    const recognition = new Recognition();

    recognition.lang = language;
    recognition.continuous = true;
    recognition.interimResults = true;

    recognitionRef.current = recognition;

    recognition.onstart = () => {
      setListening(true);
      setStatus("Listening for commands");
    };

    recognition.onresult = event => {
      let preview = "";

      for (
        let index = event.resultIndex;
        index < event.results.length;
        index++
      ) {
        const result = event.results[index];
        const text = result[0].transcript;

        preview += text + " ";

        if (result.isFinal) {
          executeRef.current?.(text);
        }
      }

      setTranscript(preview.trim());
    };

    recognition.onerror = event => {
      setStatus(`Microphone error: ${event.error}`);
      setListening(false);
    };

    recognition.onend = () => {
      recognitionRef.current = null;
      setListening(false);
    };

    try {
      recognition.start();
      setStatus("Connecting microphone");
    } catch (error) {
      recognitionRef.current = null;
      setStatus(error.message);
    }
  }

  useEffect(() => {
    return () => {
      const recognition = recognitionRef.current;

      if (recognition) {
        recognition.onend = null;
        recognition.onresult = null;
        recognition.onerror = null;
        recognition.abort();
      }

      window.speechSynthesis?.cancel();
    };
  }, []);

  return (
    <main className="mxva">

      <header className="mxva-header">
        <div>
          <span className="mxva-kicker">
            <AudioLines size={15} />
            MORPHIX / VOCAL INTELLIGENCE
          </span>

          <h1>Voice Academy<span>.</span></h1>

          <p>
            Speak naturally. Create freely.
            Control your world in three dimensions.
          </p>
        </div>

        <div className="mxva-status">
          <i className={listening ? "online" : ""} />
          {listening ? "Listening" : "Standby"}
        </div>
      </header>

      <section className="mxva-stats">
        {[
          [Mic, "Microphone", listening ? "Active" : "Offline"],
          [Command, "Available commands", commands.length],
          [Box, "Created shapes", settings.shapes.length],
          [Activity, "Successful commands",
            history.filter(item => item.success).length]
        ].map(([Icon, label, value]) => (
          <article key={label}>
            <Icon size={22} />
            <div>
              <small>{label}</small>
              <strong>{value}</strong>
            </div>
          </article>
        ))}
      </section>

      <section className="mxva-workspace">

        <article className="mxva-panel">

          <div className="mxva-panel-header">
            <div>
              <span className="mxva-kicker">
                INTERACTIVE SCENE
              </span>
              <h2>3D Workspace</h2>
            </div>

            <div className="mxva-actions">
              <button
                title="Reset view"
                onClick={() => execute("reset view")}
              >
                <RotateCcw size={18} />
              </button>

              <button
                title="Export model"
                onClick={() => execute("export model")}
              >
                <Download size={18} />
              </button>
            </div>
          </div>

          <div className="mxva-viewport">

            <Canvas camera={{
              position: [5, 3.5, 7],
              fov: 45
            }}>
              <color
                attach="background"
                args={["#141412"]}
              />

              <ambientLight intensity={1.6} />

              <directionalLight
                position={[5, 8, 5]}
                intensity={2.5}
              />

              <directionalLight
                position={[-4, 3, -3]}
                intensity={1.3}
                color="#ead7ad"
              />

              <VoiceScene
                url={modelUrl}
                settings={settings}
                sceneRef={sceneRef}
              />

              <Grid
                position={[0, -2, 0]}
                infiniteGrid
                cellColor="#34322d"
                sectionColor="#6c6250"
                fadeDistance={30}
              />

              <OrbitControls
                ref={controlsRef}
                makeDefault
              />
            </Canvas>

            <div className="mxva-view-label">
              <Box size={14} /> PERSPECTIVE VIEW
            </div>

            <div className="mxva-scene-status">
              <i /> {status}
            </div>

          </div>

          <div className="mxva-footer">
            <span>Voice-controlled scene</span>
            <span>
              {settings.wireframe ? "Wireframe" : "Solid"}
              {" / "}
              {settings.scale.toFixed(2)}× scale
            </span>
          </div>

        </article>

        <aside className="mxva-panel">

          <div className="mxva-panel-header">
            <div>
              <span className="mxva-kicker">
                SPEECH ENGINE
              </span>
              <h2>Voice Control</h2>
            </div>
            <AudioLines size={22} />
          </div>

          <div className={
            `mxva-visualizer ${listening ? "active" : ""}`
          }>

            <div className="mxva-ring outer" />
            <div className="mxva-ring inner" />

            <button
              className="mxva-mic"
              aria-label={
                listening ? "Stop microphone" : "Start microphone"
              }
              onClick={
                listening
                  ? stopMicrophone
                  : startMicrophone
              }
            >
              {listening
                ? <MicOff size={34} />
                : <Mic size={34} />}
            </button>

            <div className="mxva-wave">
              {Array.from({ length: 25 }, (_, index) => (
                <i
                  key={index}
                  style={{
                    "--delay": `${index * 0.065}s`,
                    "--height": `${12 + (index * 17) % 40}px`
                  }}
                />
              ))}
            </div>

            <span>
              {listening
                ? "Speak your command"
                : "Tap microphone to begin"}
            </span>

          </div>

          <div className="mxva-transcript">
            <small>LIVE TRANSCRIPTION</small>
            <p>
              {transcript ||
                "Your spoken words will appear here."}
            </p>
          </div>

          <div className="mxva-settings">

            <label>
              Recognition language
              <select
                value={language}
                disabled={listening}
                onChange={event =>
                  setLanguage(event.target.value)
                }
              >
                <option value="en-IN">English — India</option>
                <option value="en-US">English — US</option>
                <option value="en-GB">English — UK</option>
              </select>
            </label>

            <label className="mxva-toggle">
              Spoken feedback
              <input
                type="checkbox"
                checked={feedback}
                onChange={event =>
                  setFeedback(event.target.checked)
                }
              />
            </label>

          </div>

          <form
            className="mxva-manual"
            onSubmit={event => {
              event.preventDefault();
              execute(manual);
              setManual("");
            }}
          >
            <Terminal size={17} />

            <input
              value={manual}
              onChange={event =>
                setManual(event.target.value)
              }
              placeholder="Type a command..."
              aria-label="Manual voice command"
            />

            <button
              type="submit"
              disabled={!manual.trim()}
              title="Execute command"
            >
              <Send size={17} />
            </button>
          </form>

        </aside>

      </section>

      <section className="mxva-library">

        <div className="mxva-panel-header">
          <div>
            <span className="mxva-kicker">
              EXPLORE YOUR VOICE
            </span>
            <h2>Command Library</h2>
          </div>

          <input
            className="mxva-search"
            placeholder="Search commands..."
            value={search}
            onChange={event =>
              setSearch(event.target.value)
            }
          />
        </div>

        <div className="mxva-command-grid">
          {commands
            .filter(command =>
              command.toLowerCase().includes(
                search.toLowerCase()
              )
            )
            .map(command => (
              <button
                key={command}
                onClick={() => execute(command)}
              >
                <Command size={16} />
                {command}
              </button>
            ))}
        </div>

      </section>

      <section className="mxva-panel mxva-history">

        <div className="mxva-panel-header">
          <div>
            <span className="mxva-kicker">
              SESSION ACTIVITY
            </span>
            <h2>Command History</h2>
          </div>

          <button
            className="mxva-clear"
            onClick={() => setHistory([])}
          >
            <Trash2 size={16} />
            Clear history
          </button>
        </div>

        {!history.length && (
          <div className="mxva-empty">
            <History size={28} />
            <p>No commands executed yet.</p>
          </div>
        )}

        {history.map(item => (
          <article
            key={item.id}
            className={
              `mxva-history-item ${item.success ? "" : "failed"}`
            }
          >
            <CheckCircle2 size={19} />

            <div>
              <strong>{item.text}</strong>
              <small>{item.message}</small>
            </div>

            <time>{item.time}</time>
          </article>
        ))}

      </section>

    </main>
  );
}
