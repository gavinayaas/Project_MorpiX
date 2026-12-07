import { Suspense, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { Canvas, useFrame } from "@react-three/fiber";

import {
  useGLTF,
  Center,
  OrbitControls,
  ContactShadows,
  Float,
  Environment,
  Lightformer,
} from "@react-three/drei";

import {
  ArrowUpRight,
  ArrowRight,
  Sparkles,
  Box,
  Atom,
  Hand,
  Mic,
  Bot,
  Layers,
  Pause,
  Play,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";

import "../styles/Dashboard.css";

const exhibits = [
  {
    name: "The Observatory",
    type: "Precision engineering",
    url: "/models/household/Telescope.glb",
  },
  {
    name: "The Golden Hour",
    type: "Industrial design",
    url: "/models/household/Grandfathers Clock.glb",
  },
  {
    name: "The Atlas",
    type: "World exploration",
    url: "/models/household/Globe.glb",
  },
];

const experiences = [
  {
    number: "01",
    title: "Creation Studio",
    description: "Transform your imagination into three dimensions.",
    image: "/images/morphix-robot.webp",
    path: "/app/creation",
    icon: Sparkles,
  },
  {
    number: "02",
    title: "3D Workspace",
    description: "Shape, refine and perfect every detail.",
    image: "/images/studio.webp",
    path: "/app/studio",
    icon: Box,
  },
  {
    number: "03",
    title: "Nano Laboratory",
    description: "Discover extraordinary worlds at microscopic scale.",
    image: "/images/nano.webp",
    path: "/app/nano",
    icon: Atom,
  },
  {
    number: "04",
    title: "Gesture Intelligence",
    description: "Interact with digital objects through natural movement.",
    image: "/images/gesture.webp",
    path: "/app/gesture",
    icon: Hand,
  },
];

function Exhibit({ url, playing }) {
  const { scene } = useGLTF(url);
  const group = useRef();

  useFrame((_, delta) => {
    if (playing && group.current) {
      group.current.rotation.y += delta * 0.25;
    }
  });

  return (
    <Float
      speed={playing ? 1.4 : 0}
      rotationIntensity={0}
      floatIntensity={playing ? 0.25 : 0}
    >
      <group ref={group}>
        <Center scale={1}>
          <primitive object={scene} />
        </Center>
      </group>
    </Float>
  );
}

function GoldenOrbit({ playing }) {
  const orbit = useRef();

  useFrame((state) => {
    if (playing && orbit.current) {
      orbit.current.rotation.z =
        Math.sin(state.clock.elapsedTime * 0.3) * 0.2;
    }
  });

  return (
    <group ref={orbit} rotation={[0.65, 0.3, -0.3]}>
      <mesh>
        <torusGeometry args={[2.1, 0.012, 16, 180]} />
        <meshStandardMaterial
          color="#ffd29a"
          emissive="#ffac42"
          emissiveIntensity={4}
          toneMapped={false}
        />
      </mesh>

      <mesh>
        <torusGeometry args={[2.14, 0.035, 16, 180]} />
        <meshBasicMaterial
          color="#ffbd65"
          transparent
          opacity={0.08}
          depthWrite={false}
        />
      </mesh>
    </group>
  );
}

function ExhibitionScene({ model, playing }) {
  return (
    <Canvas
      shadows
      dpr={[1, 1.5]}
      camera={{
        position: [4, 2.2, 6],
        fov: 42,
      }}
      gl={{ alpha: true, antialias: true }}
      fallback={<div className="gold-scene-fallback" />}
    >
      <ambientLight intensity={0.6} />

      <spotLight
        position={[4, 7, 4]}
        color="#ffe0b0"
        intensity={80}
        angle={0.55}
        penumbra={1}
        castShadow
      />

      <pointLight
        position={[-4, 2, -2]}
        color="#ff9a36"
        intensity={25}
      />

      <directionalLight
        position={[0, 3, -5]}
        color="#ffe5bc"
        intensity={2}
      />

      <Environment resolution={256}>
        <Lightformer
          intensity={3}
          position={[0, 5, 0]}
          rotation={[Math.PI / 2, 0, 0]}
          scale={[10, 10, 1]}
        />

        <Lightformer
          intensity={2}
          color="#e9b678"
          position={[5, 2, 2]}
          scale={[4, 6, 1]}
        />
      </Environment>

      <Suspense fallback={null}>
        <group position={[0, 0.2, 0]}>
          <Exhibit
            key={model.url}
            url={model.url}
            playing={playing}
          />

          <GoldenOrbit playing={playing} />
        </group>
      </Suspense>

      <mesh position={[0, -1.55, 0]} receiveShadow>
        <cylinderGeometry args={[1.8, 2, 0.35, 96]} />

        <meshStandardMaterial
          color="#34241b"
          metalness={0.75}
          roughness={0.24}
        />
      </mesh>

      <ContactShadows
        position={[0, -1.35, 0]}
        opacity={0.7}
        scale={8}
        blur={2.5}
        far={5}
      />

      <OrbitControls
        enablePan={false}
        enableZoom={false}
        enableDamping
        minPolarAngle={0.7}
        maxPolarAngle={1.7}
      />
    </Canvas>
  );
}

export default function Dashboard() {
  const [index, setIndex] = useState(0);
  const [playing, setPlaying] = useState(true);

  const model = exhibits[index];

  function changeExhibit(direction) {
    setIndex((current) =>
      (current + direction + exhibits.length) % exhibits.length
    );
  }

  return (
    <div className="gold-dashboard">

      {/* CINEMATIC HERO */}

      <section className="gold-hero">
        <div className="gold-architecture">
          <div className="gold-arch gold-arch-one" />
          <div className="gold-arch gold-arch-two" />
          <div className="gold-column gold-column-one" />
          <div className="gold-column gold-column-two" />
          <div className="gold-floor" />
        </div>

        <div className="gold-hero-copy">
          <div className="gold-eyebrow">
            <span />
            THE ART OF POSSIBILITY
          </div>

          <h1>
            Turn imagination
            <br />
            into <em>reality.</em>
          </h1>

          <p>
            A new dimension of creativity.
            Transform ideas into extraordinary 3D experiences
            with the power of intelligent design.
          </p>

          <div className="gold-hero-actions">
            <Link
              to="/app/creation"
              className="gold-button-primary"
            >
              Start creating
              <ArrowRight size={18} />
            </Link>

            <Link
              to="/app/studio"
              className="gold-button-secondary"
            >
              <Play size={16} />
              Explore studio
            </Link>
          </div>

          <div className="gold-hero-note">
            <span>01 — 03</span>
            <i />
            DESIGNED FOR THE CURIOUS
          </div>
        </div>

        <div className="gold-exhibition">
          <div className="gold-exhibition-light" />

          <div className="gold-canvas">
            <ExhibitionScene
              model={model}
              playing={playing}
            />
          </div>

          <div className="gold-exhibit-caption">
            <div>
              <span>FEATURED EXHIBIT / 0{index + 1}</span>
              <h3>{model.name}</h3>
              <p>{model.type}</p>
            </div>

            <div className="gold-exhibit-controls">
              <button
                onClick={() => changeExhibit(-1)}
                aria-label="Previous exhibit"
              >
                <ChevronLeft size={19} />
              </button>

              <button
                onClick={() => setPlaying(!playing)}
                aria-label={playing ? "Pause" : "Play"}
              >
                {playing ? (
                  <Pause size={17} />
                ) : (
                  <Play size={17} />
                )}
              </button>

              <button
                onClick={() => changeExhibit(1)}
                aria-label="Next exhibit"
              >
                <ChevronRight size={19} />
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* CREATIVE CAPABILITIES */}

      <section className="gold-capabilities">
        <div>
          <Sparkles size={25} />
          <span>
            <strong>AI-powered creation</strong>
            <small>From inspiration to innovation</small>
          </span>
        </div>

        <div>
          <Box size={25} />
          <span>
            <strong>Interactive dimensions</strong>
            <small>Explore beyond the ordinary</small>
          </span>
        </div>

        <div>
          <Hand size={25} />
          <span>
            <strong>Natural interaction</strong>
            <small>Technology that understands you</small>
          </span>
        </div>
      </section>

      {/* EDITORIAL GALLERY */}

      <section className="gold-gallery">
        <div className="gold-section-heading">
          <div>
            <span className="gold-eyebrow">
              THE CREATIVE COLLECTION
            </span>

            <h2>
              A world of <em>possibilities.</em>
            </h2>
          </div>

          <Link to="/app/library">
            Explore collection
            <ArrowUpRight size={18} />
          </Link>
        </div>

        <div className="gold-gallery-grid">
          {experiences.map(
            ({ number, title, description, image, path, icon: Icon }) => (
              <Link
                to={path}
                key={title}
                className={`gold-gallery-item gold-item-${number}`}
              >
                <img
                  src={image}
                  alt={title}
                  loading="lazy"
                />

                <div className="gold-gallery-shade" />

                <div className="gold-gallery-top">
                  <span>EXPERIENCE / {number}</span>
                  <Icon size={22} strokeWidth={1.5} />
                </div>

                <div className="gold-gallery-copy">
                  <h3>{title}</h3>
                  <p>{description}</p>
                </div>

                <div className="gold-gallery-arrow">
                  <ArrowUpRight size={23} />
                </div>
              </Link>
            )
          )}
        </div>
      </section>

      {/* PERSONAL WORKSPACE */}

      <section className="gold-personal">
        <div className="gold-personal-intro">
          <span className="gold-eyebrow">
            YOUR CREATIVE JOURNEY
          </span>

          <h2>
            Make it <em>yours.</em>
          </h2>

          <p>
            Every extraordinary creation begins with a single idea.
          </p>
        </div>

        <div className="gold-personal-links">
          <Link to="/app/assistant">
            <Bot size={24} />

            <div>
              <strong>AI Assistant</strong>
              <small>Your intelligent creative companion</small>
            </div>

            <ArrowUpRight size={19} />
          </Link>

          <Link to="/app/voice">
            <Mic size={24} />

            <div>
              <strong>Voice Academy</strong>
              <small>Speak your imagination into existence</small>
            </div>

            <ArrowUpRight size={19} />
          </Link>

          <Link to="/app/models">
            <Layers size={24} />

            <div>
              <strong>My Models</strong>
              <small>Your personal collection of creations</small>
            </div>

            <ArrowUpRight size={19} />
          </Link>
        </div>
      </section>

      <footer className="gold-dashboard-footer">
        <span>MORPHIX — BEYOND DIMENSIONS</span>
        <span>Where imagination takes shape.</span>
      </footer>
    </div>
  );
}