import { useState, useCallback } from "react";
import { Canvas } from "@react-three/fiber";
import {
  OrbitControls,
  Float,
  Grid,
} from "@react-three/drei";

import {
  Hand,
  Camera,
  Box,
  Sparkles,
  RotateCcw,
  ZoomIn,
  Move,
  Target,
  CheckCircle2,
  Activity,
  Pencil,
  ArrowUpRight,
  ChevronRight,
  Fingerprint,
  ThumbsUp,
  MousePointer2,
} from "lucide-react";

import { Link } from "react-router-dom";

import HandGestureController from "../gestures/HandGestureController";
import AirDrawing from "../gestures/AirDrawing";

import "../styles/GestureAcademy.css";

const lessons = [
  {
    id: "palm",
    title: "Palm Rotation",
    description: "Move your open palm to rotate the model.",
    icon: Hand,
    level: "01",
  },
  {
    id: "pinch",
    title: "Pinch Zoom",
    description: "Bring your thumb and index finger together.",
    icon: ZoomIn,
    level: "02",
  },
  {
    id: "fist",
    title: "Fist Stop",
    description: "Close your hand to stop movement.",
    icon: Target,
    level: "03",
  },
  {
    id: "two",
    title: "Two Fingers",
    description: "Extend two fingers to practice detection.",
    icon: Move,
    level: "04",
  },
  {
    id: "thumb",
    title: "Thumbs Up",
    description: "Raise your thumb to practice recognition.",
    icon: ThumbsUp,
    level: "05",
  },
  {
    id: "point",
    title: "Pointing",
    description: "Extend your index finger to practice pointing.",
    icon: MousePointer2,
    level: "06",
  },
];

function PracticeModel({ rotation, scale }) {
  return (
    <Float
      speed={1.6}
      rotationIntensity={0}
      floatIntensity={0.35}
    >
      <group rotation={rotation} scale={scale}>
        <mesh>
          <icosahedronGeometry args={[1.25, 1]} />

          <meshStandardMaterial
            color="#c69a61"
            metalness={0.65}
            roughness={0.26}
            flatShading
          />
        </mesh>

        <mesh scale={1.006}>
          <icosahedronGeometry args={[1.25, 1]} />

          <meshBasicMaterial
            color="#f7d9a0"
            wireframe
            transparent
            opacity={0.22}
          />
        </mesh>
      </group>
    </Float>
  );
}

export default function GestureAcademy() {
  const [enabled, setEnabled] = useState(false);
  const [mode, setMode] = useState("tracking");
  const [activeLesson, setActiveLesson] = useState("palm");
  const [detected, setDetected] = useState("");
  const [completed, setCompleted] = useState([]);

  const [rotation, setRotation] = useState([
    0.3, 0.5, 0,
  ]);

  const [scale, setScale] = useState(1);

  const handleGesture = useCallback((gesture, points) => {
    setDetected(gesture || "");

    if (!gesture || !points?.length) return;

    if (lessons.some((lesson) => lesson.id === gesture)) {
      setCompleted((previous) =>
        previous.includes(gesture)
          ? previous
          : [...previous, gesture]
      );
    }

    if (gesture === "palm" && points[9]) {
      setRotation([
        (points[9].y - 0.5) * 4,
        (0.5 - points[9].x) * 5,
        0,
      ]);
    }

    if (gesture === "pinch" && points[4] && points[8]) {
      const distance = Math.hypot(
        points[4].x - points[8].x,
        points[4].y - points[8].y
      );

      setScale(
        Math.max(
          0.7,
          Math.min(1.7, 0.7 + distance * 10)
        )
      );
    }
  }, []);

  function resetModel() {
    setRotation([0.3, 0.5, 0]);
    setScale(1);
  }

  function resetPractice() {
    resetModel();
    setCompleted([]);
    setDetected("");
  }

  function changeMode(nextMode) {
    if (nextMode === mode) return;

    setEnabled(false);
    setDetected("");
    setMode(nextMode);
  }

  function toggleTracking() {
    if (enabled) {
      setDetected("");
    }

    setEnabled((previous) => !previous);
  }

  const lesson =
    lessons.find((item) => item.id === activeLesson) ||
    lessons[0];

  const LessonIcon = lesson.icon;

  const progress = Math.round(
    (completed.length / lessons.length) * 100
  );

  return (
    <section className="mga-page">

      {/* HERO SECTION */}

      <div className="mga-hero">

        <div className="mga-hero-content">

          <span className="mga-eyebrow">
            <Sparkles size={14} />
            MORPHIX MOTION LAB
          </span>

          <h1>
            Master the art
            <span> of motion.</span>
          </h1>

          <p>
            Discover a natural way to interact with 3D
            objects through intelligent hand tracking,
            guided lessons and real-time motion practice.
          </p>

          <div className="mga-tags">
            <span>
              <Camera size={14} />
              Live tracking
            </span>

            <span>
              <Fingerprint size={14} />
              Six gesture lessons
            </span>

            <span>
              <Box size={14} />
              Interactive 3D
            </span>
          </div>

        </div>

        <div
          className="mga-hero-art"
          aria-hidden="true"
        >
          <div className="mga-orbit mga-orbit-one" />
          <div className="mga-orbit mga-orbit-two" />
          <div className="mga-orbit mga-orbit-three" />

          <div className="mga-orbit-dot mga-dot-one" />
          <div className="mga-orbit-dot mga-dot-two" />

          <div className="mga-hand-symbol">
            <Hand size={78} strokeWidth={0.9} />
          </div>

          <span className="mga-art-label">
            SPATIAL INTERACTION
          </span>
        </div>

      </div>

      {/* SESSION OVERVIEW */}

      <div className="mga-overview">

        <div className="mga-overview-card">

          <div className="mga-stat-heading">
            <span>Learning progress</span>
            <Target size={18} />
          </div>

          <div className="mga-stat-value">
            <strong>{completed.length} / 6</strong>
            <small>{progress}% complete</small>
          </div>

          <div className="mga-progress">
            <i style={{ width: `${progress}%` }} />
          </div>

        </div>

        <div className="mga-overview-card">

          <div className="mga-stat-heading">
            <span>Tracking session</span>
            <Camera size={18} />
          </div>

          <strong>
            {enabled ? "Enabled" : "Standby"}
          </strong>

          <small className="mga-session-status">
            <i className={enabled ? "online" : ""} />
            Camera-based recognition
          </small>

        </div>

        <div className="mga-overview-card">

          <div className="mga-stat-heading">
            <span>Detected gesture</span>
            <Activity size={18} />
          </div>

          <strong>{detected || "None"}</strong>

          <small>Real-time gesture recognition</small>

        </div>

      </div>

      {/* MODE NAVIGATION */}

      <div className="mga-navigation">

        <div className="mga-tabs">

          <button
            type="button"
            className={
              mode === "tracking" ? "active" : ""
            }
            onClick={() => changeMode("tracking")}
            aria-pressed={mode === "tracking"}
          >
            <Hand size={17} />
            Gesture Practice
          </button>

          <button
            type="button"
            className={
              mode === "drawing" ? "active" : ""
            }
            onClick={() => changeMode("drawing")}
            aria-pressed={mode === "drawing"}
          >
            <Pencil size={17} />
            Air Drawing
          </button>

        </div>

        {mode === "tracking" && (
          <button
            type="button"
            className="mga-secondary"
            onClick={resetPractice}
          >
            <RotateCcw size={15} />
            Reset progress
          </button>
        )}

      </div>

      {/* MAIN TRAINING WORKSPACE */}

      {mode === "tracking" ? (

        <div className="mga-workspace">

          {/* LEFT COLUMN */}

          <div className="mga-left-column">

            {/* 3D PRACTICE */}

            <article className="mga-practice-card">

              <div className="mga-card-heading">

                <div>
                  <span>INTERACTIVE ENVIRONMENT</span>
                  <h2>Motion practice</h2>
                </div>

                <button
                  type="button"
                  className="mga-icon-button"
                  onClick={resetModel}
                  title="Reset practice model"
                  aria-label="Reset practice model"
                >
                  <RotateCcw size={17} />
                </button>

              </div>

              <div className="mga-viewport">

                <Canvas
                  camera={{
                    position: [3.2, 2.4, 4],
                    fov: 38,
                  }}
                  dpr={[1, 1.5]}
                  gl={{
                    antialias: true,
                    alpha: true,
                  }}
                >

                  <ambientLight intensity={1.4} />

                  <directionalLight
                    position={[4, 6, 5]}
                    intensity={3.5}
                    color="#f7d9a0"
                  />

                  <directionalLight
                    position={[-4, 2, -3]}
                    intensity={2.5}
                    color="#b98b53"
                  />

                  <PracticeModel
                    rotation={rotation}
                    scale={scale}
                  />

                  <Grid
                    position={[0, -1.65, 0]}
                    args={[12, 12]}
                    cellSize={0.5}
                    cellThickness={0.5}
                    cellColor="#493625"
                    sectionColor="#9e7547"
                    sectionThickness={1}
                    fadeDistance={12}
                    infiniteGrid
                  />

                  <OrbitControls
                    enablePan={false}
                    minDistance={3}
                    maxDistance={10}
                    enableDamping
                    dampingFactor={0.08}
                  />

                </Canvas>

                <div className="mga-viewport-label">
                  <Activity size={13} />
                  Interactive practice model
                </div>

                <div className="mga-viewport-bottom">
                  <span>Drag to orbit</span>
                  <span>Scroll to zoom</span>
                </div>

                <i className="mga-corner mga-corner-tl" />
                <i className="mga-corner mga-corner-tr" />
                <i className="mga-corner mga-corner-bl" />
                <i className="mga-corner mga-corner-br" />

              </div>

              {/* CURRENT LESSON */}

              <div className="mga-instruction">

                <div className="mga-instruction-icon">
                  <LessonIcon size={24} />
                </div>

                <div className="mga-instruction-text">
                  <small>ACTIVE LESSON</small>
                  <h3>{lesson.title}</h3>
                  <p>{lesson.description}</p>
                </div>

                <span className="mga-lesson-number">
                  {lesson.level}
                </span>

              </div>

            </article>

            {/* LEARNING GUIDE */}

            <article className="mga-guide-card">

              <div className="mga-section-heading">

                <div>
                  <span>BUILD YOUR SKILLS</span>
                  <h2>Gesture learning guide</h2>
                  <p>
                    Select a lesson and practice using
                    your camera.
                  </p>
                </div>

                <span className="mga-guide-count">
                  06 LESSONS
                </span>

              </div>

              <div className="mga-lessons">

                {lessons.map((item) => {
                  const Icon = item.icon;

                  const done = completed.includes(
                    item.id
                  );

                  const selected =
                    activeLesson === item.id;

                  return (
                    <button
                      type="button"
                      key={item.id}
                      onClick={() =>
                        setActiveLesson(item.id)
                      }
                      aria-pressed={selected}
                      className={[
                        "mga-lesson",
                        selected ? "selected" : "",
                        done ? "completed" : "",
                      ].join(" ")}
                    >

                      <div className="mga-lesson-top">

                        <div className="mga-lesson-icon">
                          <Icon
                            size={21}
                            strokeWidth={1.6}
                          />
                        </div>

                        <span>{item.level}</span>

                      </div>

                      <h3>{item.title}</h3>

                      <p>{item.description}</p>

                      <div className="mga-lesson-bottom">

                        <span>
                          {done
                            ? "Completed"
                            : selected
                            ? "Selected lesson"
                            : "Start practice"}
                        </span>

                        {done ? (
                          <CheckCircle2 size={15} />
                        ) : (
                          <ChevronRight size={15} />
                        )}

                      </div>

                    </button>
                  );
                })}

              </div>

            </article>

          </div>

          {/* RIGHT COLUMN */}

          <div className="mga-right-column">

            <article className="mga-tracking-card">

              <HandGestureController
                enabled={enabled}
                onToggle={toggleTracking}
                onGesture={handleGesture}
              />

            </article>

            <div className="mga-practice-tip">

              <div className="mga-tip-icon">
                <Sparkles size={20} />
              </div>

              <div>
                <h3>For better tracking</h3>
                <p>
                  Keep your hand inside the camera frame,
                  use sufficient lighting and avoid rapid
                  movements while practicing.
                </p>
              </div>

            </div>

          </div>

        </div>

      ) : (

        /* AIR DRAWING */

        <div className="mga-drawing">

          <div className="mga-drawing-heading">

            <div className="mga-instruction-icon">
              <Pencil size={24} />
            </div>

            <div>
              <span>CREATIVE MOTION</span>
              <h2>Air drawing practice</h2>
              <p>
                Explore touchless drawing using natural
                finger movements.
              </p>
            </div>

          </div>

          <AirDrawing />

        </div>

      )}

      {/* FOOTER */}

      <div className="mga-footer">

        <div>
          <h3>Take your skills further.</h3>
          <p>
            Apply your gesture skills to real models
            inside the MorphiX 3D Studio.
          </p>
        </div>

        <Link to="/app/studio">
          Open 3D Studio
          <ArrowUpRight size={17} />
        </Link>

      </div>

    </section>
  );
}