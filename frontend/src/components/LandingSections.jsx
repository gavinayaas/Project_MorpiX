import { useState, useRef } from "react";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import { Canvas, useFrame } from "@react-three/fiber";
import { OrbitControls } from "@react-three/drei";

import {
  ArrowUpRight,
  Sparkles,
  Hand,
  Mic,
  Atom,
  Box,
  Users,
  Layers3,
  ScanLine,
  Move3D,
  MousePointer2,
  RotateCcw,
  Maximize,
  Grid3X3,
  Play,
  Check,
  Radio,
  AudioLines,
  Globe2,
} from "lucide-react";

import "../styles/LandingSections.css";

const reveal = {
  hidden: { opacity: 0, y: 55 },
  visible: {
    opacity: 1,
    y: 0,
    transition: {
      duration: 0.85,
      ease: [0.22, 1, 0.36, 1],
    },
  },
};

function Reveal({ children, className = "" }) {
  return (
    <motion.div
      className={className}
      variants={reveal}
      initial="hidden"
      whileInView="visible"
      viewport={{ once: true, amount: 0.15 }}
    >
      {children}
    </motion.div>
  );
}

function SectionHeading({ number, label, title, accent, text }) {
  return (
    <Reveal className="mxs-heading">
      <div className="mxs-label">
        <span>{number}</span>
        <i />
        {label}
      </div>

      <h2>
        {title} <em>{accent}</em>
      </h2>

      {text && <p>{text}</p>}
    </Reveal>
  );
}

function Action({ to, children }) {
  return (
    <Link to={to} className="mxs-action">
      {children}
      <ArrowUpRight size={19} />
    </Link>
  );
}

/* 01 — BENTO EXPERIENCE */

function ExploreSection() {
  return (
    <section className="mxs-section mxs-engine-section" id="features">
      {/* BACKGROUND DECORATIONS */}

      <div className="mxs-engine-ambient" />

      <div className="mxs-engine-bg-ring engine-ring-one" />
      <div className="mxs-engine-bg-ring engine-ring-two" />
      <div className="mxs-engine-bg-ring engine-ring-three" />

      {/* SECTION HEADING */}

      <SectionHeading
        number="01"
        label="THE MORPHIX EXPERIENCE"
        title="One platform."
        accent="Infinite dimensions."
        text="A new creative environment where intelligence, interaction and imagination come together."
      />

      <div className="mxs-engine-grid">
        {/* MAIN ENGINE CARD */}

        <Reveal className="mxs-engine-main">
          <div className="mxs-engine-copy">
            <span className="mxs-engine-tag">
              <Sparkles size={17} />
              INTELLIGENT CREATION
            </span>

            <h3>
              Imagine it.
              <br />
              <em>Create it.</em>
            </h3>

            <p>Turn your ideas into immersive three-dimensional experiences.</p>

            <Action to="/app/creation">AI Creation Studio</Action>
          </div>

          {/* ENGINE IMAGE */}

          <div className="mxs-engine-art">
            <motion.div
              className="mxs-engine-interactive"
              onPointerDown={(e) => {
                e.currentTarget.setPointerCapture(e.pointerId);
                e.currentTarget.dataset.dragging = "true";
              }}
              onPointerMove={(e) => {
                if (e.currentTarget.dataset.dragging !== "true") return;

                const rect = e.currentTarget.getBoundingClientRect();

                const x = (e.clientX - rect.left) / rect.width - 0.5;
                const y = (e.clientY - rect.top) / rect.height - 0.5;

                e.currentTarget.style.setProperty("--rotate-y", `${x * 65}deg`);

                e.currentTarget.style.setProperty(
                  "--rotate-x",
                  `${y * -45}deg`,
                );
              }}
              onLostPointerCapture={(e) => {
                e.currentTarget.dataset.dragging = "false";
                e.currentTarget.style.setProperty("--rotate-x", "0deg");
                e.currentTarget.style.setProperty("--rotate-y", "0deg");
              }}
            >
              <img
                src="/images/exploded-engine.png"
                alt="Interactive exploded engine"
                className="mxs-engine-image"
                draggable={false}
              />
            </motion.div>

            <div className="mxs-engine-drag-hint">
              <Hand size={16} />
              TOUCH & DRAG TO EXPLORE
            </div>
          </div>
          <span className="mxs-engine-index">MX / 001</span>
        </Reveal>

        {/* DEEP INSPECTOR */}

        <Reveal className="mxs-engine-small mxs-engine-dark">
          <div className="mxs-engine-small-copy">
            <span className="mxs-engine-small-tag">DEEP ANALYSIS</span>

            <h3>
              See beyond the
              <br />
              surface.
            </h3>

            <Link to="/app/inspector">
              Deep Inspector
              <ArrowUpRight size={17} />
            </Link>
          </div>

          <div className="mxs-engine-radar">
            <i />
            <i />
            <i />

            <span className="mxs-engine-radar-sweep" />

            <ScanLine size={65} strokeWidth={1} />
          </div>
        </Reveal>

        {/* COLLABORATION */}

        <Reveal className="mxs-engine-small mxs-engine-orange">
          <div className="mxs-engine-small-copy">
            <span className="mxs-engine-small-tag">CONNECTED CREATIVITY</span>

            <h3>
              Ideas are better
              <br />
              together.
            </h3>

            <Link to="/app/rooms">
              Explore Crew Rooms
              <ArrowUpRight size={17} />
            </Link>
          </div>

          <div className="mxs-engine-globe">
            <Globe2 size={90} strokeWidth={1} />

            <i />
            <i />
          </div>
        </Reveal>

        {/* MODULE NAVIGATION STRIP */}

        <Reveal className="mxs-engine-strip">
          <div className="mxs-engine-module-icons">
            {[
              [Hand, "/app/gesture", "Gesture"],
              [Mic, "/app/voice", "Voice"],
              [Box, "/app/studio", "3D Studio"],
              [Atom, "/app/nano", "Nano Studio"],
              [Users, "/app/rooms", "Crew Rooms"],
            ].map(([Icon, path, label]) => (
              <Link
                key={path}
                to={path}
                title={label}
                aria-label={label}
                className="mxs-engine-module"
              >
                <Icon size={29} strokeWidth={1.5} />
              </Link>
            ))}
          </div>

          <div className="mxs-engine-strip-copy">
            <h3>16 creative modules.</h3>

            <p>One connected creative ecosystem.</p>
          </div>

          <Action to="/app/dashboard">Explore All</Action>
        </Reveal>
      </div>
    </section>
  );
}

/* 02 — GESTURE AND VOICE */

const gestures = [
  {
    name: "Rotate",
    text: "Move your open hand to rotate the model.",
    symbol: "↻",
  },
  {
    name: "Zoom",
    text: "Use a pinch gesture to adjust the view.",
    symbol: "⊕",
  },
  {
    name: "Select",
    text: "Point towards an object to select it.",
    symbol: "⌖",
  },
  {
    name: "Stop",
    text: "Use a closed fist to stop movement.",
    symbol: "■",
  },
];

function GestureSection() {
  const [active, setActive] = useState(0);
  const [voice, setVoice] = useState(false);

  return (
    <section className="mxs-section mxs-gesture-section">
      <div className="mxs-split">
        <div>
          <SectionHeading
            number="02"
            label="SPATIAL INTELLIGENCE"
            title="Control beyond"
            accent="touch."
            text="Interact with your digital world through natural hand movements and intelligent voice commands."
          />

          <Reveal className="mxs-gesture-controls">
            {gestures.map((gesture, index) => (
              <button
                key={gesture.name}
                className={active === index ? "active" : ""}
                onClick={() => setActive(index)}
              >
                <span>{gesture.symbol}</span>
                {gesture.name}
              </button>
            ))}
          </Reveal>

          <motion.div
            key={active}
            className="mxs-gesture-description"
            initial={{ opacity: 0, x: -15 }}
            animate={{ opacity: 1, x: 0 }}
          >
            <strong>{gestures[active].name}</strong>
            <p>{gestures[active].text}</p>
          </motion.div>

          <div className="mxs-link-row">
            <Action to="/app/gesture">Gesture Academy</Action>

            <Link to="/app/voice" className="mxs-text-link">
              Voice Academy <ArrowUpRight size={17} />
            </Link>
          </div>
        </div>

        <Reveal className="mxs-real-gesture">
          <div className="mxs-real-image">
            <img
              src="/images/gesture.webp"
              alt="Spatial hand gesture tracking"
              loading="lazy"
            />

            <div className="mxs-image-scan" />

            <div className="mxs-glass-label">
              <Radio size={15} />
              SPATIAL INTERACTION
            </div>

            <div className="mxs-image-status">
              <span />
              {gestures[active].name.toUpperCase()} PREVIEW
            </div>

            <div className="mxs-image-corner corner-tl" />
            <div className="mxs-image-corner corner-tr" />
            <div className="mxs-image-corner corner-bl" />
            <div className="mxs-image-corner corner-br" />
          </div>

          <div className="mxs-voice-panel">
            <button
              className={`mxs-mic ${voice ? "active" : ""}`}
              onClick={() => setVoice(!voice)}
              aria-label="Toggle voice animation"
            >
              <Mic size={24} />
            </button>

            <div className="mxs-waveform">
              {Array.from({ length: 32 }, (_, i) => (
                <motion.i
                  key={i}
                  animate={{
                    height: voice ? [5, 10 + ((i * 17) % 35), 5] : 5,
                  }}
                  transition={{
                    duration: 0.7,
                    repeat: voice ? Infinity : 0,
                    delay: i * 0.03,
                  }}
                />
              ))}
            </div>

            <span>{voice ? "Preview playing" : "Voice preview"}</span>
          </div>
        </Reveal>
      </div>
    </section>
  );
}

/* 03 — INTERACTIVE NANO VISUALIZATION */

function Molecule({ type }) {
  const group = useRef();

  useFrame((_, delta) => {
    if (group.current) {
      group.current.rotation.y += delta * 0.25;
      group.current.rotation.z += delta * 0.04;
    }
  });

  const atoms =
    type === "Water"
      ? [
          [0, 0, 0, "#ff6508", 0.55],
          [-1, 0.8, 0, "#e9eef1", 0.34],
          [1, 0.8, 0, "#e9eef1", 0.34],
        ]
      : type === "Methane"
        ? [
            [0, 0, 0, "#30383d", 0.5],
            [0.85, 0.85, 0.85, "#ffffff", 0.3],
            [-0.85, -0.85, 0.85, "#ffffff", 0.3],
            [-0.85, 0.85, -0.85, "#ffffff", 0.3],
            [0.85, -0.85, -0.85, "#ffffff", 0.3],
          ]
        : Array.from({ length: 6 }, (_, i) => [
            Math.cos((i * Math.PI) / 3) * 1.3,
            Math.sin((i * Math.PI) / 3) * 1.3,
            0,
            i % 2 ? "#a7b1b8" : "#ff6508",
            0.35,
          ]);

  return (
    <group ref={group}>
      {atoms.map(([x, y, z, color, radius], i) => (
        <mesh key={i} position={[x, y, z]}>
          <sphereGeometry args={[radius, 48, 48]} />
          <meshStandardMaterial
            color={color}
            metalness={0.45}
            roughness={0.2}
          />
        </mesh>
      ))}

      {atoms.map(([x, y, z], i) => {
        if (type !== "Carbon ring" && i === 0) return null;

        const end =
          type === "Carbon ring" ? atoms[(i + 1) % atoms.length] : atoms[0];

        const start = [x, y, z];

        const points = [start, [end[0], end[1], end[2]]];

        return <Bond key={i} points={points} />;
      })}
    </group>
  );
}

import * as THREE from "three";

function Bond({ points }) {
  const start = new THREE.Vector3(...points[0]);
  const end = new THREE.Vector3(...points[1]);

  const direction = end.clone().sub(start);
  const center = start.clone().add(end).multiplyScalar(0.5);

  const quaternion = new THREE.Quaternion().setFromUnitVectors(
    new THREE.Vector3(0, 1, 0),
    direction.clone().normalize(),
  );

  return (
    <mesh position={center} quaternion={quaternion}>
      <cylinderGeometry args={[0.085, 0.085, direction.length(), 20]} />
      <meshStandardMaterial color="#aab5bc" metalness={0.6} roughness={0.25} />
    </mesh>
  );
}

function NanoSection() {
  const [interactive, setInteractive] = useState(false);

  return (
    <section className="mxs-nano-section">
      <div className="mxs-section mxs-split mxs-nano-layout">
        <Reveal className="mxs-real-nano">
          <div className="mxs-nano-orbit orbit-a" />
          <div className="mxs-nano-orbit orbit-b" />

          <div className="mxs-nano-top">
            <span>MOLECULAR EXPLORER</span>
            <Atom size={25} />
          </div>

          {!interactive ? (
            <motion.img
              src="/images/nano.webp"
              alt="Orange and white molecular structure"
              className="mxs-nano-art"
              animate={{ y: [0, -14, 0] }}
              transition={{
                duration: 6,
                repeat: Infinity,
                ease: "easeInOut",
              }}
              loading="lazy"
            />
          ) : (
            <div className="mxs-molecule-canvas">
              <Canvas camera={{ position: [0, 0, 6], fov: 40 }} dpr={[1, 1.5]}>
                <ambientLight intensity={2} />

                <directionalLight position={[4, 5, 5]} intensity={3} />

                <Molecule type="Water" />

                <OrbitControls enablePan={false} enableZoom={false} />
              </Canvas>
            </div>
          )}

          <div className="mxs-nano-switch">
            <button
              className={!interactive ? "active" : ""}
              onClick={() => setInteractive(false)}
            >
              Concept
            </button>

            <button
              className={interactive ? "active" : ""}
              onClick={() => setInteractive(true)}
            >
              Interactive 3D
            </button>
          </div>
        </Reveal>

        <div>
          <SectionHeading
            number="03"
            label="NANO TECHNOLOGY STUDIO"
            title="Small worlds."
            accent="Limitless discovery."
            text="Journey beyond the visible world. Discover atoms, molecules and extraordinary nanoscale structures through immersive three-dimensional experiences."
          />

          <div className="mxs-nano-details">
            {[
              ["01", "Molecular Structures"],
              ["02", "Atomic Visualization"],
              ["03", "Nano Engineering"],
            ].map(([number, text]) => (
              <Reveal key={number} className="mxs-detail-row">
                <span>{number}</span>
                <strong>{text}</strong>
                <Atom size={20} />
              </Reveal>
            ))}
          </div>

          <Action to="/app/nano">Explore Nano Universe</Action>
        </div>
      </div>
    </section>
  );
}

/* 04 — PROFESSIONAL STUDIO PREVIEW */

function StudioSection() {
  return (
    <section className="mxs-section" id="showcase">
      <SectionHeading
        number="04"
        label="THE CREATIVE WORKSPACE"
        title="Professional tools."
        accent="Extraordinary creations."
        text="A powerful spatial workspace for modelling, materials, inspection and intelligent creation."
      />

      <motion.div
        className="mxs-real-studio"
        initial={{ opacity: 0, y: 65, scale: 0.95 }}
        whileInView={{ opacity: 1, y: 0, scale: 1 }}
        viewport={{ once: true }}
        transition={{ duration: 1.1 }}
      >
        <img
          src="/images/studio1.png"
          alt="Professional orange and white 3D modelling workspace"
          loading="lazy"
        />

        <div className="mxs-glass-label">
          <Box size={17} />
          MORPHIX PROFESSIONAL STUDIO
        </div>

        <motion.div
          className="mxs-floating-info mxs-float-top"
          animate={{ y: [0, -10, 0] }}
          transition={{ duration: 5, repeat: Infinity }}
        >
          <Layers3 size={26} />
          <div>
            <strong>Advanced Materials</strong>
            <span>Textures & surfaces</span>
          </div>
        </motion.div>

        <motion.div
          className="mxs-floating-info mxs-float-bottom"
          animate={{ y: [0, 10, 0] }}
          transition={{ duration: 6, repeat: Infinity }}
        >
          <ScanLine size={26} />
          <div>
            <strong>Deep Inspection</strong>
            <span>Geometry & topology</span>
          </div>
        </motion.div>

        <div className="mxs-studio-image-footer">
          <span>MX / PROFESSIONAL EXPERIENCE</span>

          <Action to="/app/studio">Launch Studio</Action>
        </div>
      </motion.div>

      <div className="mxs-studio-capabilities">
        {[
          [Box, "3D Modelling"],
          [Layers3, "Materials"],
          [ScanLine, "Deep Inspection"],
          [Move3D, "Spatial Controls"],
        ].map(([Icon, title]) => (
          <Reveal key={title} className="mxs-capability">
            <Icon size={27} strokeWidth={1.5} />
            <strong>{title}</strong>
          </Reveal>
        ))}
      </div>
    </section>
  );
}

/* 05 — COLLABORATION */

function CollaborationSection() {
  return (
    <section className="mxs-collaboration-section">
      <div className="mxs-section mxs-split">
        <div>
          <SectionHeading
            number="05"
            label="MORPHIX CREW ROOMS"
            title="Create better."
            accent="Together."
            text="A connected creative environment where designers, developers and explorers bring their ideas together."
          />

          <Reveal className="mxs-collaboration-list">
            {[
              "Shared 3D workspaces",
              "Interactive model exploration",
              "Collaborative design sessions",
              "Team presentations and annotations",
            ].map((text) => (
              <div key={text}>
                <Check size={18} />
                {text}
              </div>
            ))}
          </Reveal>

          <Action to="/app/rooms">Explore Crew Rooms</Action>
        </div>

        <Reveal className="mxs-real-collaboration">
          <img
            src="/images/collaboration.webp"
            alt="Shared futuristic collaborative workspace"
            loading="lazy"
          />

          <div className="mxs-glass-label">
            <Users size={17} />
            CONNECTED CREATIVITY
          </div>

          <motion.div
            className="mxs-collab-float"
            animate={{ y: [0, -8, 0] }}
            transition={{
              duration: 4,
              repeat: Infinity,
            }}
          >
            <div className="mxs-avatar-stack">
              <span>C</span>
              <span>D</span>
              <span>M</span>
            </div>

            <div>
              <strong>One shared space.</strong>
              <small>Unlimited imagination.</small>
            </div>
          </motion.div>
        </Reveal>
      </div>
    </section>
  );
}

export default function LandingSections() {
  return (
    <div className="mxs-root">
      <ExploreSection />
      <GestureSection />
      <NanoSection />
      <StudioSection />
      <CollaborationSection />
    </div>
  );
}
