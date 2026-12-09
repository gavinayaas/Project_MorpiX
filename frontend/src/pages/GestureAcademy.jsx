import { useState, useRef, Suspense } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import {
  OrbitControls,
  Center,
  useGLTF,
  Grid
} from "@react-three/drei";

import {
  Hand,
  Camera,
  CameraOff,
  RotateCcw,
  Box,
  Activity,
  ScanLine,
  Move,
  Maximize2,
  Fingerprint
} from "lucide-react";

import { useActiveModel } from "../services/activeModel";
import useHandTracking from "../gestures/useHandTracking";

import GestureCreation from "../gestures/GestureCreation";
import GestureShapes from "../gestures/GestureShapes";

import "../styles/GestureAcademy.css";

const lessons = [
  { id: "palm", name: "Open Palm", action: "Rotate model", icon: Hand },
  { id: "pinch", name: "Pinch", action: "Scale model", icon: Fingerprint },
  { id: "point", name: "Point", action: "Move model", icon: Move },
  { id: "fist", name: "Closed Fist", action: "Hold position", icon: Box },
  { id: "thumb", name: "Thumbs Up", action: "Reset model", icon: RotateCcw }
];

function Model({ url, transform }) {
  const { scene } = useGLTF(url);
  const group = useRef(null);

  useFrame(() => {
    if (!group.current) return;

    const t = transform.current;

    group.current.rotation.x +=
      (t.rx - group.current.rotation.x) * 0.12;

    group.current.rotation.y +=
      (t.ry - group.current.rotation.y) * 0.12;

    group.current.position.x +=
      (t.x - group.current.position.x) * 0.12;

    group.current.position.y +=
      (t.y - group.current.position.y) * 0.12;

    const scale =
      group.current.scale.x +
      (t.scale - group.current.scale.x) * 0.12;

    group.current.scale.setScalar(scale);
  });

  return (
    <group ref={group}>
      <Center>
        <primitive object={scene} />
      </Center>
    </group>
  );
}

const initialTransform = () => ({
  rx: 0,
  ry: 0,
  x: 0,
  y: 0,
  scale: 1
});

export default function GestureAcademy() {
  const modelUrl = useActiveModel(
    "/models/household/Telescope.glb"
  );

  const [enabled, setEnabled] = useState(false);
  const [createdShapes, setCreatedShapes] = useState([]);
  const creationModeRef = useRef(false);
  const [mode, setMode] = useState("palm");
  const [completed, setCompleted] = useState([]);
  const [action, setAction] = useState("Waiting for camera");

  const transform = useRef(initialTransform());
  const previousPinch = useRef(null);

  function resetModel() {
    transform.current = initialTransform();
    previousPinch.current = null;
    setAction("Model reset");
  }

  function handleGesture(gesture, landmarks, metadata = {}) {
    if (creationModeRef.current) return;

    const t = transform.current;
    const movement = metadata.movement || {};

    if (gesture !== "pinch") {
      previousPinch.current = null;
    }

    if (gesture === "none" || gesture === "release") {
      setAction("Waiting for gesture");
      return;
    }

    if (gesture === "fist") {
      setAction("Model held in position");
    } else if (gesture === "thumb") {
      resetModel();
    } else if (gesture === "palm" && mode === "palm") {
      t.ry += (movement.x || 0) * 7;
      t.rx += (movement.y || 0) * 7;
      setAction("Rotating model");
    } else if (gesture === "pinch" && mode === "pinch") {
      const distance = metadata.pinchDistance;

      if (Number.isFinite(distance)) {
        if (previousPinch.current !== null) {
          t.scale = Math.max(
            0.35,
            Math.min(
              3,
              t.scale + (distance - previousPinch.current) * 5
            )
          );
        }

        previousPinch.current = distance;
      }

      setAction("Scaling model");
    } else if (gesture === "point" && mode === "point") {
      t.x = Math.max(
        -3,
        Math.min(3, t.x - (movement.x || 0) * 6)
      );

      t.y = Math.max(
        -3,
        Math.min(3, t.y - (movement.y || 0) * 6)
      );

      setAction("Moving model");
    } else {
      return;
    }

    setCompleted(previous =>
      previous.includes(gesture)
        ? previous
        : [...previous, gesture]
    );
  }

  const {
    videoRef,
    gesture,
    landmarks,
    confidence,
    fps,
    error,
    handDetected,
    isLoading
  } = useHandTracking(enabled, handleGesture);

  function addCreatedShape(item) {
    setCreatedShapes(previous => [...previous, item]);
  }

  function toggleCamera() {
    previousPinch.current = null;
    setEnabled(previous => !previous);
    setAction(enabled ? "Camera stopped" : "Starting camera");
  }

  return (
    <main className="mxga">

      <header className="mxga-header">
        <div>
          <div className="mxga-eyebrow">
            <ScanLine size={14} />
            MORPHIX / INTERACTIVE ACADEMY
          </div>

          <h1>Gesture Academy<span>.</span></h1>

          <p>
            Your hands. Your imagination. A new dimension of control.
          </p>
        </div>

        <div className="mxga-live">
          <span className={enabled && handDetected ? "online" : ""} />
          {enabled && handDetected ? "Tracking active" : "Standby"}
        </div>
      </header>

      <section className="mxga-stats">

        <article>
          <Activity size={19} />
          <div>
            <small>Tracking confidence</small>
            <strong>
              {enabled ? Math.round((confidence || 0) * 100) : 0}%
            </strong>
          </div>
        </article>

        <article>
          <ScanLine size={19} />
          <div>
            <small>Tracking speed</small>
            <strong>{enabled ? fps || 0 : 0} FPS</strong>
          </div>
        </article>

        <article>
          <Hand size={19} />
          <div>
            <small>Detected gesture</small>
            <strong>{enabled ? gesture || "None" : "None"}</strong>
          </div>
        </article>

        <article>
          <Fingerprint size={19} />
          <div>
            <small>Gestures practised</small>
            <strong>{completed.length} / 5</strong>
          </div>
        </article>

      </section>

      <section className="mxga-workspace">

        <article className="mxga-panel mxga-model-panel">

          <div className="mxga-panel-header">
            <div>
              <span className="mxga-kicker">INTERACTIVE SCENE</span>
              <h2>3D Workspace</h2>
            </div>

            <button
              className="mxga-icon-button"
              onClick={resetModel}
              title="Reset model"
            >
              <RotateCcw size={17} />
            </button>
          </div>

          <div className="mxga-viewport">

            <Canvas camera={{ position: [4, 3, 6], fov: 45 }}>
              <color attach="background" args={["#141412"]} />

              <ambientLight intensity={1.4} />

              <directionalLight
                position={[5, 8, 5]}
                intensity={2.5}
              />

              <directionalLight
                position={[-4, 3, -3]}
                intensity={1.2}
                color="#e9d6ad"
              />

              <Suspense fallback={null}>
                <Model
                  url={modelUrl}
                  transform={transform}
                />
              </Suspense>

              <Grid
                position={[0, -2, 0]}
                infiniteGrid
                cellColor="#33312c"
                sectionColor="#6b6250"
                fadeDistance={25}
              />

              <GestureShapes shapes={createdShapes} />

              <OrbitControls makeDefault />
            </Canvas>

            <div className="mxga-viewport-label">
              <Box size={14} />
              PERSPECTIVE VIEW
            </div>

            <div className="mxga-action">
              <span />
              {action}
            </div>

          </div>

          <div className="mxga-model-footer">
            <span>Real-time gesture interaction</span>
            <span><Maximize2 size={13} /> Interactive 3D</span>
          </div>

        </article>

        <aside className="mxga-panel mxga-camera-panel">

          <div className="mxga-panel-header">
            <div>
              <span className="mxga-kicker">VISION ENGINE</span>
              <h2>Hand Tracking</h2>
            </div>

            <Camera size={20} />
          </div>

          <div className="mxga-camera">

            <video
              ref={videoRef}
              autoPlay
              muted
              playsInline
              className={enabled ? "visible" : ""}
            />

            {!enabled && (
              <div className="mxga-camera-placeholder">
                <div className="mxga-camera-symbol">
                  <Hand size={38} strokeWidth={1.3} />
                </div>
                <h3>Camera is offline</h3>
                <p>Activate your camera to begin.</p>
              </div>
            )}

            {enabled && (
              <svg
                className="mxga-landmarks"
                viewBox="0 0 1000 1000"
                preserveAspectRatio="none"
              >
                {(landmarks || []).map((point, index) => (
                  <circle
                    key={index}
                    cx={(1 - point.x) * 1000}
                    cy={point.y * 1000}
                    r="9"
                    fill="#ead7ad"
                    stroke="#171613"
                    strokeWidth="3"
                  />
                ))}
              </svg>
            )}

            <div className="mxga-camera-corner top-left" />
            <div className="mxga-camera-corner top-right" />
            <div className="mxga-camera-corner bottom-left" />
            <div className="mxga-camera-corner bottom-right" />

          </div>

          <button
            className="mxga-camera-button"
            onClick={toggleCamera}
          >
            {enabled ? <CameraOff size={18} /> : <Camera size={18} />}

            {enabled
              ? "Stop Camera"
              : "Activate Camera"}
          </button>

          {isLoading && enabled && (
            <p className="mxga-message">Initializing vision engine...</p>
          )}

          {error && (
            <p className="mxga-error">{String(error)}</p>
          )}

          <div className="mxga-tracking-info">
            <span>Hand detection</span>
            <strong>
              {enabled && handDetected ? "Detected" : "Waiting"}
            </strong>
          </div>

          <div className="mxga-tracking-info">
            <span>Landmarks</span>
            <strong>
              {enabled ? landmarks?.length || 0 : 0} / 21
            </strong>
          </div>

        </aside>

      </section>

      <section className="mxga-lessons">

        <div className="mxga-section-heading">
          <div>
            <span className="mxga-kicker">MASTER YOUR MOVEMENTS</span>
            <h2>Gesture Controls</h2>
          </div>
          <span>Select a gesture to practise</span>
        </div>

        <div className="mxga-lesson-grid">

          {lessons.map(({ id, name, action, icon: Icon }) => (
            <button
              key={id}
              className={`mxga-lesson ${mode === id ? "selected" : ""}`}
              onClick={() => {
                setMode(id);
                previousPinch.current = null;
              }}
            >
              <div className="mxga-lesson-icon">
                <Icon size={25} strokeWidth={1.5} />
              </div>

              <strong>{name}</strong>
              <small>{action}</small>

              <span className="mxga-lesson-status">
                {completed.includes(id)
                  ? "Practised"
                  : mode === id
                    ? "Selected"
                    : "Ready to practise"}
              </span>
            </button>
          ))}

        </div>

      </section>

    <GestureCreation
        enabled={enabled}
        landmarks={landmarks}
        gesture={gesture}
        onCreateShape={addCreatedShape}
        onClearShapes={() => setCreatedShapes([])}
        onModeChange={(value) => {
          creationModeRef.current = value;
        }}
      />

    </main>
  );
}
