import { useState } from "react";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import LandingSections from "../components/LandingSections";
import {
  ArrowUpRight,
  ArrowRight,
  ArrowDown,
  Sparkles,
  Hand,
  Mic,
  Box,
  Users,
  Orbit,
  Menu,
  X,
  Atom,
  ScanLine,
  ImagePlus,
  Download,
  PlayCircle,
} from "lucide-react";

import "../styles/Landing.css";

const tools = [
  { icon: Sparkles, name: "AI Creation", path: "/app/creation" },
  { icon: Hand, name: "Gesture", path: "/app/gesture" },
  { icon: Mic, name: "Voice", path: "/app/voice" },
  { icon: Box, name: "Spatial", path: "/app/studio" },
  { icon: Users, name: "Collaboration", path: "/app/rooms" },
];

const features = [
  {
    icon: Sparkles,
    title: "AI Creation Studio",
    text: "Transform your imagination into immersive 3D models.",
    path: "/app/creation",
  },
  {
    icon: Hand,
    title: "Gesture Intelligence",
    text: "Interact with your creations using natural hand movements.",
    path: "/app/gesture",
  },
  {
    icon: Mic,
    title: "Voice Intelligence",
    text: "Explore a new way to control your creative workspace.",
    path: "/app/voice",
  },
  {
    icon: Atom,
    title: "Nano Universe",
    text: "Discover the fascinating world beyond visible dimensions.",
    path: "/app/nano",
  },
  {
    icon: ScanLine,
    title: "Deep 3D Inspector",
    text: "Explore the geometry and details behind every creation.",
    path: "/app/inspector",
  },
  {
    icon: Users,
    title: "MorphiX Crew",
    text: "Bring creative minds together in shared environments.",
    path: "/app/rooms",
  },
];

const reveal = {
  hidden: { opacity: 0, y: 35 },
  visible: {
    opacity: 1,
    y: 0,
    transition: {
      duration: 0.85,
      ease: [0.22, 1, 0.36, 1],
    },
  },
};

export default function Landing() {
  const [menuOpen, setMenuOpen] = useState(false);

  function handlePointer(e) {
    if (e.pointerType !== "mouse") return;

    const rect = e.currentTarget.getBoundingClientRect();

    const x = (e.clientX - rect.left) / rect.width - 0.5;

    const y = (e.clientY - rect.top) / rect.height - 0.5;

    e.currentTarget.style.setProperty("--move-x", `${x * 18}px`);

    e.currentTarget.style.setProperty("--move-y", `${y * 12}px`);
  }

  function resetPointer(e) {
    e.currentTarget.style.setProperty("--move-x", "0px");
    e.currentTarget.style.setProperty("--move-y", "0px");
  }

  return (
    <div className="mxr-root" id="home">
      {/* NAVBAR */}

      <header className="mxr-header">
        <Link to="/" className="mxr-brand">
          <span className="mxr-brand-icon">
            <Orbit size={42} strokeWidth={2.2} />
          </span>

          <span>
            Morphi<span>X</span>
          </span>
        </Link>

        <nav className={`mxr-nav ${menuOpen ? "open" : ""}`}>
          {[
            ["Home", "#home"],
            ["Experience", "#experience"],
            ["Features", "#features"],
            ["Showcase", "#showcase"],
            ["About", "#about"],
          ].map(([label, href]) => (
            <a key={label} href={href} onClick={() => setMenuOpen(false)}>
              {label}
            </a>
          ))}
        </nav>

        <Link to="/login" className="mxr-launch">
          Launch Studio
          <ArrowUpRight size={17} />
        </Link>

        <button
          className="mxr-menu"
          onClick={() => setMenuOpen(!menuOpen)}
          aria-label="Toggle navigation"
          aria-expanded={menuOpen}
        >
          {menuOpen ? <X /> : <Menu />}
        </button>
      </header>

      <main>
        {/* HERO */}

        <section
          className="mxr-hero"
          id="experience"
          onPointerMove={handlePointer}
          onPointerLeave={resetPointer}
        >
          <div className="mxr-hero-grid" />

          <div className="mxr-decoration">
            <span className="mxr-cross cross-one">+</span>
            <span className="mxr-cross cross-two">+</span>
            <span className="mxr-cross cross-three">+</span>
          </div>

          {/* BACKGROUND TYPOGRAPHY */}

          <div className="mxr-model-number">
            <span>MX</span>
            <strong>01</strong>
          </div>

          {/* ROBOT VISUAL */}

          <motion.div
            className="mxr-robot-stage"
            initial={{ opacity: 0, scale: 1.06 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 1.4 }}
          >
            <div className="mxr-orange-disc" />
            <div className="mxr-radar radar-one" />
            <div className="mxr-radar radar-two" />
            <div className="mxr-radar radar-three" />

            <div className="mxr-robot-parallax">
              <img
                src="/images/morphix-robot.webp"
                alt="MorphiX futuristic humanoid robot"
                className="mxr-robot"
                draggable="false"
                fetchPriority="high"
              />
            </div>
          </motion.div>

          {/* LEFT CONTENT */}

          <motion.div
            className="mxr-content"
            initial="hidden"
            animate="visible"
            variants={reveal}
          >
            <div className="mxr-kicker">
              <span>AI</span>
              <i />
              SPATIAL
              <i />
              3D CREATION
            </div>

            <h1>
              <span>CREATE</span>
              <span>EXPLORE</span>
              <span className="mxr-orange-text">INTERACT</span>
            </h1>

            <p className="mxr-description">
              Transform your imagination into immersive 3D experiences with
              AI-powered creation, spatial interaction and collaborative design.
            </p>

            <div className="mxr-actions">
              <Link to="/login" className="mxr-primary">
                Start Creating
                <ArrowUpRight size={20} />
              </Link>

              <Link to="/app/studio" className="mxr-secondary">
                <PlayCircle size={23} />
                Explore Studio
              </Link>
            </div>

            {/* STATISTICS */}

            <div className="mxr-stats">
              <div>
                <strong>16</strong>
                <span>Creative Modules</span>
              </div>

              <div>
                <strong>3D</strong>
                <span>Interactive Workspace</span>
              </div>

              <div>
                <strong>∞</strong>
                <span>Creative Possibilities</span>
              </div>
            </div>
          </motion.div>

          {/* RIGHT FEATURE NAVIGATION */}

          <div className="mxr-tool-list">
            {tools.map((tool, index) => {
              const Icon = tool.icon;

              return (
                <motion.div
                  key={tool.name}
                  initial={{ opacity: 0, x: 25 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{
                    delay: 0.4 + index * 0.12,
                    duration: 0.6,
                  }}
                >
                  <Link
                    to={tool.path}
                    className={`mxr-tool ${index === 0 ? "highlight" : ""}`}
                  >
                    <span className="mxr-tool-icon">
                      <Icon size={25} strokeWidth={1.8} />
                    </span>

                    <span>{tool.name}</span>
                  </Link>
                </motion.div>
              );
            })}
          </div>

          <div className="mxr-figure">FIG. 001 / MORPHIX</div>

          <a
            href="#features"
            className="mxr-scroll"
            aria-label="Explore features"
          >
            <ArrowDown size={20} />
          </a>
        </section>

        {/* MOVING TEXT STRIP */}

        <div className="mxr-marquee">
          <div className="mxr-marquee-track">
            {[0, 1].map((item) => (
              <div
                className="mxr-marquee-group"
                key={item}
                aria-hidden={item === 1}
              >
                <span>ARTIFICIAL INTELLIGENCE</span>
                <Sparkles />
                <span>SPATIAL COMPUTING</span>
                <Sparkles />
                <span>3D CREATION</span>
                <Sparkles />
                <span>BEYOND DIMENSIONS</span>
                <Sparkles />
              </div>
            ))}
          </div>
        </div>
        <LandingSections />

        <section className="mxr-final" id="about">
          <span className="mxr-final-bg">MORPHIX</span>

          <div className="mxr-final-content">
            <Orbit size={60} strokeWidth={1.3} />

            <span className="mxr-label">THE FUTURE IS YOURS</span>

            <h2>
              Go beyond
              <br />
              dimensions.
            </h2>

            <Link to="/app/dashboard" className="mxr-primary">
              Enter MorphiX
              <ArrowRight size={20} />
            </Link>
          </div>
        </section>
      </main>

      <footer className="mxr-footer">
        <Link to="/" className="mxr-brand">
          Morphi<span>X</span>
        </Link>

        <span>Imagine. Create. Transform.</span>

        <span>© {new Date().getFullYear()} MorphiX</span>
      </footer>
    </div>
  );
}
