import { useState, useRef, useEffect } from "react";
import { useSearchParams } from "react-router-dom";
import { Canvas, useFrame } from "@react-three/fiber";
import { OrbitControls, Grid } from "@react-three/drei";
import { GLTFExporter } from "three/addons/exporters/GLTFExporter.js";

import {
  Users, Box, Circle, Triangle, Cylinder,
  RotateCw, Plus, Minus, Trash2, Download,
  ArrowLeft, ArrowRight, ArrowUp, ArrowDown,
  Layers, Globe, Copy, Crown, LogOut,
  Activity, MousePointer2, Send, RotateCcw,
  Link2, Shield
} from "lucide-react";

import useCrewRoom from "../collaboration/useCrewRoom";
import "../styles/CollaborationTools.css";

const shapes = [
  ["cube", Box],
  ["sphere", Circle],
  ["cone", Triangle],
  ["cylinder", Cylinder],
  ["torus", Circle]
];

const colors = [
  "#d5bd8b",
  "#e8e8e8",
  "#777777",
  "#709bc9",
  "#8dbba0",
  "#c86d75"
];

function SharedShape({ item, selected, onSelect }) {
  const ref = useRef(null);

  useFrame((_, delta) => {
    if (!ref.current) return;

    const mesh = ref.current;
    const alpha = 1 - Math.exp(-delta * 12);

    mesh.position.x +=
      (item.position[0] - mesh.position.x) * alpha;

    mesh.position.y +=
      (item.position[1] - mesh.position.y) * alpha;

    mesh.position.z +=
      (item.position[2] - mesh.position.z) * alpha;

    mesh.rotation.y +=
      (item.rotation[1] - mesh.rotation.y) * alpha;

    mesh.scale.setScalar(
      mesh.scale.x +
      (item.scale - mesh.scale.x) * alpha
    );
  });

  return (
    <mesh
      ref={ref}
      position={item.position}
      onClick={event => {
        event.stopPropagation();
        onSelect(item.id);
      }}
    >
      {item.type === "cube" &&
        <boxGeometry args={[1.2, 1.2, 1.2]} />}

      {item.type === "sphere" &&
        <sphereGeometry args={[0.7, 48, 48]} />}

      {item.type === "cone" &&
        <coneGeometry args={[0.7, 1.4, 48]} />}

      {item.type === "cylinder" &&
        <cylinderGeometry args={[0.6, 0.6, 1.4, 48]} />}

      {item.type === "torus" &&
        <torusGeometry args={[0.55, 0.18, 32, 64]} />}

      <meshStandardMaterial
        color={item.color}
        metalness={0.25}
        roughness={0.35}
        emissive={selected ? "#d5bd8b" : "#000000"}
        emissiveIntensity={selected ? 0.22 : 0}
      />
    </mesh>
  );
}

export default function CollaborationTools() {
  const crew = useCrewRoom();
  const [params] = useSearchParams();

  const [name, setName] = useState("");
  const [roomName, setRoomName] = useState("");
  const [code, setCode] = useState(
    params.get("room") || ""
  );

  const [selected, setSelected] = useState(null);
  const [message, setMessage] = useState("");
  const [notice, setNotice] = useState("");

  const sceneRef = useRef(null);
  const orbitRef = useRef(null);
  const chatRef = useRef(null);

  const room = crew.room;
  const scene = room?.scene || [];

  const active = scene.find(
    item => item.id === selected
  );

  useEffect(() => {
    if (chatRef.current) {
      chatRef.current.scrollTop =
        chatRef.current.scrollHeight;
    }
  }, [room?.messages]);

  useEffect(() => {
    if (!room) setSelected(null);
  }, [room?.code]);

  function edit(operation, color) {
    if (!active) return;

    crew.updateShape(
      active.id,
      operation,
      color
    );
  }

  async function copyInvite() {
    try {
      const url = new URL(window.location.href);

      url.searchParams.set("room", room.code);

      await navigator.clipboard.writeText(url.href);

      setNotice("Invitation link copied");
    } catch {
      setNotice(`Room code: ${room.code}`);
    }
  }

  async function exportScene() {
    if (!sceneRef.current || !scene.length) {
      setNotice("Create an object before exporting");
      return;
    }

    try {
      const exporter = new GLTFExporter();

      const data = await exporter.parseAsync(
        sceneRef.current,
        { binary: true }
      );

      const url = URL.createObjectURL(
        new Blob([data], {
          type: "model/gltf-binary"
        })
      );

      const link = document.createElement("a");

      link.href = url;
      link.download = `MorphiX-Crew-${Date.now()}.glb`;
      link.click();

      setTimeout(() => URL.revokeObjectURL(url), 1000);

      setNotice("Scene exported successfully");
    } catch (error) {
      setNotice(error.message);
    }
  }

  return (
    <main className="mxcl">

      <header className="mxcl-header">
        <div>
          <span className="mxcl-kicker">
            <Layers size={15} />
            MORPHIX / SHARED INTELLIGENCE
          </span>

          <h1>Collaboration<span>.</span></h1>

          <p>
            One workspace. Multiple creators.
            Unlimited possibilities.
          </p>
        </div>

        <div className="mxcl-status">
          <i className={room ? "online" : ""} />
          {room ? "Live session" : crew.status}
        </div>
      </header>

      <section className="mxcl-stats">
        {[
          [Users, "Collaborators", room?.members.length || 0],
          [Box, "Scene objects", scene.length],
          [Shield, "Your role", room ? crew.isHost ? "Host" : "Member" : "Guest"],
          [Globe, "Synchronization", room ? "Live" : "Offline"]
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

      {(crew.error || notice) && (
        <div className="mxcl-notice" role="status">
          {crew.error || notice}
          <button onClick={() => setNotice("")}>
            Dismiss
          </button>
        </div>
      )}

      {!room ? (
        <section className="mxcl-lobby">

          <div className="mxcl-hero">
            <div className="mxcl-hero-orbit" />
            <div className="mxcl-hero-orbit second" />

            <div className="mxcl-hero-icon">
              <Layers size={45} strokeWidth={1.2} />
            </div>

            <span className="mxcl-kicker">
              REAL-TIME CREATIVE WORKSPACE
            </span>

            <h2>Design better, together.</h2>

            <p>
              Create a shared 3D scene or join your team
              using an existing Crew Room code.
            </p>
          </div>

          <div className="mxcl-panel mxcl-identity">
            <label htmlFor="mxcl-name">
              Your display name
            </label>

            <input
              id="mxcl-name"
              value={name}
              maxLength={50}
              placeholder="Enter your name"
              onChange={e => setName(e.target.value)}
            />
          </div>

          <div className="mxcl-entry-grid">

            <form
              className="mxcl-panel mxcl-entry"
              onSubmit={e => {
                e.preventDefault();
                crew.createRoom(name.trim(), roomName.trim());
              }}
            >
              <Plus size={28} />

              <h2>Create workspace</h2>

              <p>Start a new collaborative design session.</p>

              <input
                required
                value={roomName}
                maxLength={80}
                placeholder="Workspace name"
                onChange={e => setRoomName(e.target.value)}
              />

              <button
                className="mxcl-primary"
                disabled={
                  !name.trim() ||
                  !roomName.trim() ||
                  crew.status === "connecting"
                }
              >
                <Plus size={17} />
                Create Workspace
              </button>
            </form>

            <form
              className="mxcl-panel mxcl-entry"
              onSubmit={e => {
                e.preventDefault();
                crew.joinRoom(name.trim(), code.trim());
              }}
            >
              <Users size={28} />

              <h2>Join workspace</h2>

              <p>Connect to an existing creative session.</p>

              <input
                required
                value={code}
                maxLength={16}
                placeholder="Enter room code"
                onChange={e =>
                  setCode(e.target.value.toUpperCase())
                }
              />

              <button
                disabled={
                  !name.trim() ||
                  !code.trim() ||
                  crew.status === "connecting"
                }
              >
                <Link2 size={17} />
                Join Workspace
              </button>
            </form>

          </div>

          {crew.status === "connecting" && (
            <button onClick={crew.leaveRoom}>
              Cancel connection
            </button>
          )}

        </section>
      ) : (
        <>

          <section className="mxcl-room">
            <div>
              <span className="mxcl-kicker">
                ACTIVE WORKSPACE
              </span>

              <h2>{room.name}</h2>

              <small>Room code: {room.code}</small>
            </div>

            <div className="mxcl-actions">
              <button onClick={copyInvite}>
                <Copy size={16} /> Invite
              </button>

              <button onClick={exportScene}>
                <Download size={16} /> Export GLB
              </button>

              <button onClick={crew.leaveRoom}>
                <LogOut size={16} /> Leave
              </button>
            </div>
          </section>

          <section className="mxcl-workspace">

            <aside className="mxcl-panel">

              <span className="mxcl-kicker">
                GEOMETRY LIBRARY
              </span>

              <h2>Create objects</h2>

              <div className="mxcl-shapes">
                {shapes.map(([shape, Icon]) => (
                  <button
                    key={shape}
                    onClick={() => crew.addShape(shape)}
                  >
                    <Icon size={24} strokeWidth={1.5} />
                    {shape}
                  </button>
                ))}
              </div>

              <div className="mxcl-separator" />

              <span className="mxcl-kicker">
                SCENE HIERARCHY
              </span>

              <h2>Objects</h2>

              <div className="mxcl-object-list">
                {!scene.length && (
                  <p>No objects created yet.</p>
                )}

                {scene.map((item, index) => (
                  <button
                    key={item.id}
                    className={
                      selected === item.id ? "selected" : ""
                    }
                    onClick={() => setSelected(item.id)}
                  >
                    <Box size={17} />

                    <span>
                      {item.type} {index + 1}
                      <small>By {item.creator}</small>
                    </span>
                  </button>
                ))}
              </div>

            </aside>

            <article className="mxcl-panel mxcl-stage">

              <div className="mxcl-panel-header">
                <div>
                  <span className="mxcl-kicker">
                    LIVE 3D SCENE
                  </span>

                  <h2>Shared Workspace</h2>
                </div>

                <button
                  title="Reset camera"
                  onClick={() => orbitRef.current?.reset()}
                >
                  <RotateCcw size={17} />
                </button>
              </div>

              <div className="mxcl-viewport">

                <Canvas
                  camera={{
                    position: [7, 6, 9],
                    fov: 45
                  }}
                  onPointerMissed={() => setSelected(null)}
                >
                  <color
                    attach="background"
                    args={["#11110f"]}
                  />

                  <ambientLight intensity={1.5} />

                  <directionalLight
                    position={[5, 8, 5]}
                    intensity={2.8}
                  />

                  <directionalLight
                    position={[-5, 3, -4]}
                    intensity={1.2}
                    color="#f0dfbb"
                  />

                  <group ref={sceneRef}>
                    {scene.map(item => (
                      <SharedShape
                        key={item.id}
                        item={item}
                        selected={selected === item.id}
                        onSelect={setSelected}
                      />
                    ))}
                  </group>

                  <Grid
                    position={[0, -0.05, 0]}
                    infiniteGrid
                    cellColor="#302e29"
                    sectionColor="#75674e"
                    fadeDistance={40}
                  />

                  <OrbitControls
                    ref={orbitRef}
                    makeDefault
                    enableDamping
                  />
                </Canvas>

                <div className="mxcl-view-label">
                  <Globe size={13} />
                  SYNCHRONIZED SCENE
                </div>

                {!scene.length && (
                  <div className="mxcl-empty-scene">
                    <Box size={38} strokeWidth={1} />
                    <strong>Start creating</strong>
                    <span>Add a shape from the library.</span>
                  </div>
                )}

              </div>

              <footer className="mxcl-stage-footer">
                <span>
                  <MousePointer2 size={13} />
                  Select an object to edit
                </span>

                <span>{scene.length} objects</span>
              </footer>

            </article>

            <aside className="mxcl-panel">

              <span className="mxcl-kicker">
                OBJECT PROPERTIES
              </span>

              <h2>Inspector</h2>

              {!active ? (
                <div className="mxcl-no-selection">
                  <MousePointer2 size={28} />
                  <p>Select an object in the scene.</p>
                </div>
              ) : (
                <>

                  <div className="mxcl-selected">
                    <Box size={22} />

                    <div>
                      <strong>{active.type}</strong>
                      <small>Created by {active.creator}</small>
                    </div>
                  </div>

                  <label className="mxcl-label">
                    Transform
                  </label>

                  <div className="mxcl-transform">

                    {[
                      [ArrowLeft, "left", "Move left"],
                      [ArrowRight, "right", "Move right"],
                      [ArrowUp, "forward", "Move forward"],
                      [ArrowDown, "backward", "Move backward"],
                      [RotateCw, "rotate", "Rotate"],
                      [Plus, "grow", "Scale up"],
                      [Minus, "shrink", "Scale down"],
                      [RotateCcw, "reset", "Reset"]
                    ].map(([Icon, action, label]) => (
                      <button
                        key={action}
                        onClick={() => edit(action)}
                      >
                        <Icon size={17} />
                        {label}
                      </button>
                    ))}

                  </div>

                  <label className="mxcl-label">
                    Material colour
                  </label>

                  <div className="mxcl-colors">
                    {colors.map(color => (
                      <button
                        key={color}
                        title={`Apply ${color}`}
                        aria-label={`Apply colour ${color}`}
                        className={
                          active.color === color
                            ? "selected"
                            : ""
                        }
                        style={{ background: color }}
                        onClick={() => edit("color", color)}
                      />
                    ))}
                  </div>

                  <div className="mxcl-values">
                    <span>
                      Scale
                      <strong>{active.scale.toFixed(2)}×</strong>
                    </span>

                    <span>
                      Rotation
                      <strong>
                        {Math.round(active.rotation[1] * 180 / Math.PI)}°
                      </strong>
                    </span>
                  </div>

                  <button
                    className="mxcl-danger"
                    onClick={() => {
                      crew.deleteShape(active.id);
                      setSelected(null);
                    }}
                  >
                    <Trash2 size={16} />
                    Delete object
                  </button>

                </>
              )}

              {crew.isHost && (
                <button
                  className="mxcl-danger"
                  onClick={() => {
                    if (window.confirm(
                      "Remove all shared objects?"
                    )) {
                      crew.clearScene();
                      setSelected(null);
                    }
                  }}
                >
                  <Trash2 size={16} />
                  Clear entire scene
                </button>
              )}

            </aside>

          </section>

          <section className="mxcl-team-grid">

            <article className="mxcl-panel">

              <span className="mxcl-kicker">
                CONNECTED CREATORS
              </span>

              <h2>Participants</h2>

              <div className="mxcl-participants">
                {room.members.map(member => (
                  <div key={member.id}>

                    <span className="mxcl-avatar">
                      {member.name[0].toUpperCase()}
                    </span>

                    <div>
                      <strong>
                        {member.name}
                        {member.id === crew.memberId
                          ? " (You)"
                          : ""}
                      </strong>

                      <small>
                        {member.role === "Host" &&
                          <Crown size={12} />}
                        {member.role}
                      </small>
                    </div>

                    <i />

                  </div>
                ))}
              </div>

            </article>

            <article className="mxcl-panel">

              <span className="mxcl-kicker">
                TEAM CONVERSATION
              </span>

              <h2>Live Chat</h2>

              <div
                className="mxcl-chat"
                ref={chatRef}
                role="log"
              >
                {!room.messages.length && (
                  <p>Start a conversation with your team.</p>
                )}

                {room.messages.map(item => (
                  <div key={item.id}>
                    <strong>{item.sender}</strong>
                    <p>{item.text}</p>
                  </div>
                ))}
              </div>

              <form
                className="mxcl-chat-form"
                onSubmit={e => {
                  e.preventDefault();

                  if (
                    message.trim() &&
                    crew.sendMessage(message.trim())
                  ) {
                    setMessage("");
                  }
                }}
              >
                <input
                  value={message}
                  maxLength={1000}
                  placeholder="Message your team..."
                  onChange={e => setMessage(e.target.value)}
                />

                <button
                  className="mxcl-primary"
                  disabled={!message.trim()}
                  title="Send message"
                >
                  <Send size={17} />
                </button>
              </form>

            </article>

            <article className="mxcl-panel">

              <span className="mxcl-kicker">
                WORKSPACE HISTORY
              </span>

              <h2>Recent Activity</h2>

              <div className="mxcl-activity">
                {[...room.activity].reverse().map(item => (
                  <div key={item.id}>
                    <Activity size={15} />
                    <p>{item.text}</p>
                  </div>
                ))}
              </div>

            </article>

          </section>

        </>
      )}

    </main>
  );
}
