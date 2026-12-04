import Landing from "./pages/Landing";
import Login from "./pages/Login";
import Register from "./pages/Register";

import React, { useState, useEffect, useRef } from "react";
import {
  Routes,
  Route,
  Link,
  NavLink,
  useNavigate,
  useParams,
} from "react-router-dom";
import { motion } from "framer-motion";
import {
  Box,
  Sparkles,
  LayoutDashboard,
  Bot,
  Pencil,
  Library,
  Atom,
  Scan,
  Hand,
  Mic,
  Sun,
  Users,
  Network,
  History,
  Layers,
  Settings,
  ArrowUpRight,
  Menu,
  Upload,
  RotateCcw,
  Maximize,
  Download,
} from "lucide-react";
import ModelViewer from "./viewer/ModelViewer";
import { generate, status, absoluteUrl } from "./services/api";
import { useScene } from "./store/scene";
const modules = [
  ["dashboard", "Dashboard", LayoutDashboard, []],
  [
    "creation",
    "AI Creation Studio",
    Sparkles,
    [
      "Single Image",
      "Multi-Image",
      "Text-to-3D",
      "Import Model",
      "Generation History",
    ],
  ],
  [
    "assistant",
    "AI Assistant",
    Bot,
    ["Create", "Edit", "Inspect", "Suggestions", "Enhancement"],
  ],
  ["studio", "3D Studio", Box, []],
  [
    "editor",
    "Model Editor",
    Pencil,
    ["Transform", "Geometry", "Materials", "Hierarchy", "Before / After"],
  ],
  ["library", "Sample Model Library", Library, ["All Models", "Categories"]],
  [
    "nano",
    "Nano Technology Studio",
    Atom,
    [
      "Nano Library",
      "Explorer",
      "AI Nano Creator",
      "Learning Lab",
      "Design Mode",
    ],
  ],
  [
    "inspector",
    "Deep 3D Inspector",
    Scan,
    [
      "Mesh",
      "X-ray",
      "Cross-section",
      "Exploded View",
      "Measurements",
      "Mesh Health",
    ],
  ],
  [
    "gesture",
    "Gesture Academy",
    Hand,
    ["Tutorials", "Practice", "Calibration"],
  ],
  ["voice", "Voice Academy", Mic, ["Tutorials", "Microphone Test", "Commands"]],
  [
    "lighting",
    "Smart Lighting Studio",
    Sun,
    ["Presets", "Custom Lighting", "Environment"],
  ],
  [
    "rooms",
    "MorphiX Crew Rooms",
    Users,
    ["Create Room", "Join Room", "QR Invitation"],
  ],
  [
    "collaboration",
    "Collaboration Tools",
    Network,
    ["Virtual Grab", "Air Drawing", "Voting", "Presenter", "Handoff"],
  ],
  ["history", "Scene History", History, ["Timeline", "Versions", "Restore"]],
  [
    "models",
    "My Models",
    Layers,
    ["Generated", "Imported", "Edited", "Saved Scenes"],
  ],
  [
    "settings",
    "Settings",
    Settings,
    [
      "Profile",
      "Appearance",
      "Language",
      "Camera",
      "Microphone",
      "Performance",
    ],
  ],
];
function Brand() {
  return (
    <Link className="brand" to="/">
      Morphi<span>X</span>
    </Link>
  );
}
function OldLanding() {
  return (
    <div className="landing">
      <header>
        <Brand />
        <nav>
          <a href="#features">Features</a>
          <a href="#explore">Explore</a>
          <Link to="/app/dashboard">Launch Studio ↗</Link>
        </nav>
      </header>
      <section className="hero">
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8 }}
        >
          <div className="eyebrow">● THE NEXT DIMENSION OF CREATION</div>
          <h1>
            Imagine beyond <em>dimensions.</em>
          </h1>
          <p>
            Create. Control. Collaborate. A multimodal workspace for exploring
            the world in three dimensions.
          </p>
          <Link className="primary" to="/app/dashboard">
            Launch MorphiX <ArrowUpRight size={18} />
          </Link>
          <Link className="secondary" to="/app/studio">
            Explore live 3D
          </Link>
        </motion.div>
        <div className="hero-model">
          <div className="orbit" />
          <ModelViewer spin />
          <span className="model-label">LIVE 3D • PROCEDURAL DEMO</span>
        </div>
      </section>
      <section id="features">
        <div className="eyebrow">THE WORKSPACE</div>
        <h2>One platform. Many dimensions.</h2>
        <div className="cards">
          {modules.slice(1, 9).map(([id, name, Icon]) => (
            <Link className="tile" key={id} to={"/app/" + id}>
              <Icon />
              <h3>{name}</h3>
              <span>Explore module ↗</span>
            </Link>
          ))}
        </div>
      </section>
      <section id="explore">
        <h2>Built for exploration.</h2>
        <p>
          From interactive models to scientific structures and collaborative
          scenes.
        </p>
        <Link className="primary" to="/app/library">
          Explore library
        </Link>
      </section>
      <footer>MorphiX • Development preview</footer>
    </div>
  );
}
function Shell() {
  const [collapsed, setCollapsed] = useState(false);
  return (
    <div className={"shell " + (collapsed ? "collapsed" : "")}>
      <aside>
        <Brand />
        <button
          onClick={() => setCollapsed(!collapsed)}
          aria-label="Toggle sidebar"
        >
          <Menu size={18} />
        </button>
        <div className="navlist">
          {modules.map(([id, name, Icon]) => (
            <NavLink key={id} to={"/app/" + id}>
              <Icon size={19} />
              <span>{name}</span>
            </NavLink>
          ))}
        </div>
      </aside>
      <main>
        <div className="top">
          <span>WORKSPACE / MORPHIX</span>
          <span className="pill">Development preview</span>
        </div>
        <Routes>
          <Route path=":module" element={<Module />} />
          <Route path="*" element={<Dashboard />} />
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
        </Routes>
      </main>
    </div>
  );
}
function Dashboard() {
  return (
    <>
      <div className="eyebrow">YOUR CREATIVE WORKSPACE</div>
      <h1>Welcome to MorphiX.</h1>
      <p>Choose a studio to begin exploring.</p>
      <div className="cards">
        {modules.slice(1).map(([id, name, Icon]) => (
          <Link key={id} className="tile" to={"/app/" + id}>
            <Icon />
            <h3>{name}</h3>
            <span>Open workspace ↗</span>
          </Link>
        ))}
      </div>
    </>
  );
}
function Creation({ tab }) {
  const [file, setFile] = useState(null),
    [message, setMessage] = useState(""),
    [busy, setBusy] = useState(false);
  const setModel = useScene((s) => s.setModel);
  const nav = useNavigate();
  const alive = useRef(true);
  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
    };
  }, []);
  const preview = React.useMemo(
    () => (file ? URL.createObjectURL(file) : null),
    [file],
  );
  useEffect(
    () => () => {
      if (preview) URL.revokeObjectURL(preview);
    },
    [preview],
  );
  async function submit() {
    if (!file) return;
    setBusy(true);
    try {
      const { data } = await generate(file);
      for (let i = 0; i < 120 && alive.current; i++) {
        const { data: s } = await status(data.job_id);
        if (!alive.current) return;
        setMessage(s.stage || s.status);
        if (s.status === "failed") throw Error(s.error || "Generation failed");
        if (s.status === "completed") {
          setModel(
            absoluteUrl(s.model_url || `/api/models/${data.job_id}`),
            data.job_id,
          );
          nav("/app/studio");
          return;
        }
        await new Promise((r) => setTimeout(r, 2500));
      }
      if (alive.current)
        setMessage("Polling timed out; job may still be running.");
    } catch (e) {
      if (alive.current)
        setMessage(e.message + " — check backend availability.");
    } finally {
      if (alive.current) setBusy(false);
    }
  }
  if (tab === "Import Model")
    return (
      <div className="panel">
        <h2>Import GLB</h2>
        <input
          type="file"
          accept=".glb"
          onChange={(e) => {
            if (e.target.files[0]) {
              setModel(URL.createObjectURL(e.target.files[0]));
              nav("/app/studio");
            }
          }}
        />
      </div>
    );
  if (tab !== "Single Image") return <Pending />;
  return (
    <div className="panel upload">
      <Upload />
      <h2>Upload an image</h2>
      <input
        type="file"
        accept="image/png,image/jpeg,image/webp"
        onChange={(e) => setFile(e.target.files[0] || null)}
      />
      {preview && <img src={preview} alt="Upload preview" />}
      <button className="primary" disabled={!file || busy} onClick={submit}>
        {busy ? "Processing…" : "Generate 3D"}
      </button>
      <p role="status">{message || "Requires Member 1’s running backend."}</p>
    </div>
  );
}
function Studio() {
  const { modelUrl, jobId } = useScene();
  const [wire, setWire] = useState(false),
    [spin, setSpin] = useState(false),
    [reset, setReset] = useState(0);
  const view = useRef();
  return (
    <div className="studio">
      <div className="toolbar">
        <b>{modelUrl ? "Loaded model" : "Procedural drone demo"}</b>
        <button onClick={() => setReset((x) => x + 1)}>
          <RotateCcw size={15} /> Reset
        </button>
        <button disabled={!!modelUrl} onClick={() => setWire(!wire)}>
          Wireframe
        </button>
        <button disabled={!!modelUrl} onClick={() => setSpin(!spin)}>
          Auto rotate
        </button>
        <button onClick={() => view.current?.requestFullscreen?.()}>
          <Maximize size={15} />
        </button>
        {jobId && (
          <a href={absoluteUrl(`/api/download/${jobId}/glb`)}>
            <Download size={16} /> GLB
          </a>
        )}
      </div>
      <div className="studio-grid">
        <div className="viewport" ref={view}>
          <span className="viewport-label">REAL-TIME VIEWPORT</span>
          <ModelViewer
            key={reset}
            modelUrl={modelUrl}
            wireframe={wire}
            spin={spin}
          />
        </div>
        <div className="panel compact">
          <h3>Nodes</h3>
          <div className="node">Scene</div>
          <div className="connector" />
          <div className="node">
            {modelUrl ? "Imported asset" : "Demo geometry"}
          </div>
          <h3>Graph</h3>
          <p>Model metrics integration pending.</p>
          <h3>Materials</h3>
          <div className="spheres">
            <i />
            <i />
            <i />
          </div>
          <h3>View</h3>
          <button disabled={!!modelUrl} onClick={() => setWire(!wire)}>
            {wire ? "Shaded" : "Wireframe"}
          </button>
        </div>
        <div className="panel compact">
          <h3>Modeling</h3>
          <Link to="/app/editor">Open editor ↗</Link>
          <h3>Textures</h3>
          <p>Integration pending</p>
          <h3>Asset properties</h3>
          <p>{modelUrl ? "Loaded GLB" : "Procedural sample"}</p>
          <h3>Generation</h3>
          <Link to="/app/creation">AI Creation Studio ↗</Link>
          <h3>MorphiX AI</h3>
          <Link to="/app/assistant">Open assistant ↗</Link>
        </div>
      </div>
      <div className="timeline">
        SCENE TIMELINE <span>History integration pending</span>
      </div>
    </div>
  );
}
function Pending() {
  return (
    <div className="panel">
      <div className="eyebrow">PLANNED MODULE</div>
      <h2>Integration pending</h2>
      <p>
        This route is ready for implementation. No simulated results or fake AI
        operations.
      </p>
      <Link to="/app/studio">Open working 3D preview ↗</Link>
    </div>
  );
}
function Module() {
  const { module } = useParams();
  const item = modules.find((x) => x[0] === module);
  const [tab, setTab] = useState("");
  useEffect(() => setTab(""), [module]);
  if (!item) return <Dashboard />;
  if (module === "dashboard") return <Dashboard />;
  if (module === "studio") return <Studio />;
  const active = item[3].includes(tab) ? tab : item[3][0];
  return (
    <>
      <div className="eyebrow">MORPHIX / {item[1].toUpperCase()}</div>
      <h1>{item[1]}</h1>
      <div className="tabs">
        {item[3].map((t) => (
          <button
            key={t}
            className={active === t ? "active" : ""}
            onClick={() => setTab(t)}
          >
            {t}
          </button>
        ))}
      </div>
      {module === "creation" ? (
        <Creation key={active} tab={active} />
      ) : (
        <Pending />
      )}
    </>
  );
}
export default function App() {
  return (
    <Routes>
      <Route path="/" element={<Landing />} />
      <Route path="/app/*" element={<Shell />} />
    </Routes>
  );
}
