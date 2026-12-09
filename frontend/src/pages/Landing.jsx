import { useState } from "react";
import { Link } from "react-router-dom";

import {
  Box,
  ArrowRight,
  ArrowUpRight,
  Sparkles,
  Layers3,
  Hand,
  Menu,
  X,
  Play,
  Orbit,
  Mic,
  ImagePlus,
  MousePointer2,
  Move3D,
  Rotate3D,
  ScanLine,
  Check,
  ChevronRight,
  Command,
  Cpu,
  Lightbulb,
  Upload,
  Download,
  Globe,
  Github,
  Linkedin,
  AudioLines,
  Wand2,
  SlidersHorizontal,
  CircleHelp,
} from "lucide-react";

import {
  motion,
  useScroll,
  useSpring,
  useReducedMotion,
} from "framer-motion";

import "../styles/Landing.css";
import "../styles/LandingSections.css";

/* =========================================
   PLATFORM DATA
   ========================================= */

const features = [
  {
    icon: Sparkles,
    title: "AI Creation",
    description:
      "Transform visual inspiration into dimensional assets.",
    route: "/app/creation",
  },
  {
    icon: Layers3,
    title: "Model Editing",
    description:
      "Refine geometry and customize every detail.",
    route: "/app/studio",
  },
  {
    icon: Hand,
    title: "Gesture Control",
    description:
      "Interact naturally through intuitive movements.",
    route: "/app/studio",
  },
  {
    icon: Mic,
    title: "Voice Intelligence",
    description:
      "Control your creative workflow through voice.",
    route: "/app/assistant",
  },
  {
    icon: Lightbulb,
    title: "Smart Lighting",
    description:
      "Explore lighting and material possibilities.",
    route: "/app/studio",
  },
  {
    icon: Cpu,
    title: "AI Assistant",
    description:
      "Get intelligent guidance throughout your workflow.",
    route: "/app/assistant",
  },
];

const workflows = [
  {
    number: "01",
    icon: Upload,
    title: "Bring your ideas",
    description:
      "Start with an image, a reference or an existing asset.",
  },
  {
    number: "02",
    icon: Wand2,
    title: "Make it yours",
    description:
      "Generate, refine and explore your creation.",
  },
  {
    number: "03",
    icon: Download,
    title: "Beyond the screen",
    description:
      "Export your work and continue your creative journey.",
  },
];

const modes = [
  {
    title: "AI Creation",
    icon: Sparkles,
    heading: "From inspiration to creation.",
    description:
      "An intelligent workspace that transforms your visual ideas into three-dimensional possibilities.",
    route: "/app/creation",
  },
  {
    title: "3D Workspace",
    icon: Box,
    heading: "Designed for creative precision.",
    description:
      "Explore geometry, materials and lighting through a connected professional workspace.",
    route: "/app/studio",
  },
  {
    title: "AI Assistant",
    icon: Command,
    heading: "Intelligence at your fingertips.",
    description:
      "Discover ideas, understand complex geometry and get guidance throughout your creative process.",
    route: "/app/assistant",
  },
];

/* =========================================
   SCROLL REVEAL
   ========================================= */

function Reveal({ children, className = "", delay = 0 }) {
  const reducedMotion = useReducedMotion();

  return (
    <motion.div
      className={className}
      initial={
        reducedMotion
          ? false
          : { opacity: 0, y: 28 }
      }
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.12 }}
      transition={{
        duration: reducedMotion ? 0 : 0.85,
        delay: reducedMotion ? 0 : delay,
        ease: [0.22, 1, 0.36, 1],
      }}
    >
      {children}
    </motion.div>
  );
}

/* =========================================
   ABSTRACT ANIMATED GEOMETRY
   SVG ONLY — NO ADDITIONAL 3D MODELS
   ========================================= */

function GeometryArtwork() {
  return (
    <div className="mx-product-geometry">

      <svg
        viewBox="0 0 400 320"
        fill="none"
        aria-hidden="true"
      >
        <defs>
          <linearGradient
            id="mx-geometry-gold"
            x1="0"
            y1="0"
            x2="400"
            y2="320"
            gradientUnits="userSpaceOnUse"
          >
            <stop stopColor="#fff0c9" />
            <stop offset=".5" stopColor="#d5a467" />
            <stop offset="1" stopColor="#62401f" />
          </linearGradient>
        </defs>

        <g
          stroke="url(#mx-geometry-gold)"
          strokeWidth=".8"
        >
          {Array.from({ length: 17 }, (_, i) => (
            <ellipse
              key={i}
              cx="200"
              cy="160"
              rx="125"
              ry={20 + i * 5}
              transform={`rotate(${i * 12} 200 160)`}
              opacity={0.25 + i * 0.035}
            />
          ))}

          <circle
            cx="200"
            cy="160"
            r="128"
            strokeDasharray="3 8"
            opacity=".6"
          />

          <path
            d="M200 15V305M55 160H345"
            opacity=".25"
          />
        </g>

        {Array.from({ length: 8 }, (_, i) => {
          const angle = (i * Math.PI) / 4;

          return (
            <circle
              key={i}
              cx={200 + Math.cos(angle) * 125}
              cy={160 + Math.sin(angle) * 125}
              r="2.5"
              fill="#f5d8a6"
            />
          );
        })}
      </svg>

      <div className="mx-geometry-caption">
        <span>GEOMETRY ANALYSIS</span>
        <strong>Spatial visualization</strong>
      </div>

    </div>
  );
}

/* =========================================
   PRODUCT INTERFACE PREVIEW
   ========================================= */

function ProductPreview({ active }) {
  return (
    <div className="mx-product-window">

      <div className="mx-product-window-header">

        <div className="mx-window-dots">
          <i />
          <i />
          <i />
        </div>

        <span>
          MorphiX / {modes[active].title}
        </span>

        <div className="mx-preview-badge">
          Interface preview
        </div>

      </div>

      <div className="mx-product-interface">

        <aside className="mx-preview-sidebar">

          <div className="mx-preview-brand">
            <Box size={20} />
          </div>

          {[
            Sparkles,
            Box,
            Layers3,
            Hand,
            Mic,
            SlidersHorizontal,
          ].map((Icon, i) => (
            <div
              key={i}
              className={
                i === active
                  ? "mx-preview-tool active"
                  : "mx-preview-tool"
              }
            >
              <Icon size={18} />
            </div>
          ))}

          <div className="mx-preview-help">
            <CircleHelp size={18} />
          </div>

        </aside>

        {active === 0 && (
          <div className="mx-preview-creation">

            <div className="mx-preview-heading">
              <div>
                <small>CREATIVE WORKSPACE</small>
                <h4>Image to 3D</h4>
              </div>

              <Sparkles size={22} />
            </div>

            <div className="mx-preview-creation-grid">

              <div className="mx-preview-source">

                <span className="mx-preview-label">
                  SOURCE IMAGE
                </span>

                <div className="mx-preview-upload">
                  <div className="mx-upload-scan" />

                  <ImagePlus size={34} />

                  <strong>Import inspiration</strong>

                  <small>PNG, JPG or WEBP</small>
                </div>

                <div className="mx-preview-setting">
                  <span>Generation mode</span>
                  <strong>Standard</strong>
                </div>

                <div className="mx-preview-setting">
                  <span>Geometry</span>
                  <strong>Automatic</strong>
                </div>

                <div className="mx-preview-generate">
                  <Sparkles size={15} />
                  Generate asset
                </div>

              </div>

              <div className="mx-preview-result">

                <span className="mx-preview-label">
                  GENERATION PREVIEW
                </span>

                <GeometryArtwork />

                <div className="mx-preview-progress">
                  <span />
                </div>

                <div className="mx-preview-setting">
                  <span>Geometry processing</span>
                  <span>Preview</span>
                </div>

              </div>

            </div>

          </div>
        )}

        {active === 1 && (
          <div className="mx-preview-editor">

            <div className="mx-preview-viewport">

              <div className="mx-preview-viewport-tools">
                <MousePointer2 size={17} />
                <Move3D size={17} />
                <Rotate3D size={17} />
                <ScanLine size={17} />
              </div>

              <GeometryArtwork />

              <div className="mx-preview-axes">
                <span>X</span>
                <span>Y</span>
                <span>Z</span>
              </div>

            </div>

            <div className="mx-preview-properties">

              <h4>Properties</h4>

              <span className="mx-preview-label">
                TRANSFORM
              </span>

              {[
                ["Position X", "0.00"],
                ["Position Y", "0.00"],
                ["Position Z", "0.00"],
                ["Rotation", "45°"],
                ["Scale", "1.00"],
              ].map(([label, value]) => (
                <div
                  className="mx-preview-setting"
                  key={label}
                >
                  <span>{label}</span>
                  <strong>{value}</strong>
                </div>
              ))}

              <span className="mx-preview-label">
                MATERIAL
              </span>

              <div className="mx-preview-materials">
                <i />
                <i />
                <i />
                <i />
              </div>

              <div className="mx-preview-setting">
                <span>Roughness</span>
                <strong>0.45</strong>
              </div>

              <div className="mx-preview-progress">
                <span />
              </div>

            </div>

          </div>
        )}

        {active === 2 && (
          <div className="mx-preview-assistant">

            <div className="mx-assistant-symbol">
              <Sparkles size={30} />
            </div>

            <span className="mx-preview-label">
              YOUR CREATIVE PARTNER
            </span>

            <h4>What will we create today?</h4>

            <p>
              Explore ideas and discover new possibilities.
            </p>

            <div className="mx-preview-prompts">

              {[
                "Explore material properties",
                "Understand model geometry",
                "Plan a creative project",
                "Improve my 3D workflow",
              ].map((text) => (
                <div key={text}>
                  <Sparkles size={15} />
                  {text}
                  <ArrowUpRight size={14} />
                </div>
              ))}

            </div>

            <div className="mx-preview-input">
              Ask MorphiX anything...
              <span>
                <ArrowRight size={17} />
              </span>
            </div>

          </div>
        )}

      </div>

      <div className="mx-preview-footer">
        <span>
          <i />
          MorphiX creative environment
        </span>

        <span>Product demonstration</span>
      </div>

    </div>
  );
}

/* =========================================
   LANDING PAGE
   ========================================= */

export default function Landing() {
  const [menuOpen, setMenuOpen] = useState(false);
  const [activeMode, setActiveMode] = useState(0);

  const reducedMotion = useReducedMotion();

  const { scrollYProgress } = useScroll();

  const progress = useSpring(scrollYProgress, {
    stiffness: 100,
    damping: 30,
    restDelta: 0.001,
  });

  return (
    <div className="mx-royal">

      <motion.div
        className="mx-scroll-progress"
        style={{ scaleX: progress }}
        aria-hidden="true"
      />

      {/* =================================
          HERO — EXISTING SCULPTURE
          ================================= */}

      <section
        className="mx-royal-hero"
        id="home"
      >

   <div className="mx-royal-scene">
  <img
    src="/images/hero-collage.png"
    alt="MorphiX creative collection"
    className="mx-hero-collage"
    fetchPriority="high"
  />
</div>
        
        <div className="mx-royal-overlay" />
        <div className="mx-royal-grain" />

        <header className="mx-royal-nav">

          <Link
            to="/"
            className="mx-royal-logo"
          >
            <Box size={32} strokeWidth={1.5} />

            <span>
              Morphi<b>X</b>
            </span>
          </Link>

          <nav className={menuOpen ? "open" : ""}>

            <a
              href="#home"
              onClick={() => setMenuOpen(false)}
            >
              Home
            </a>

            <a
              href="#experience"
              onClick={() => setMenuOpen(false)}
            >
              Platform
            </a>

            <a
              href="#technology"
              onClick={() => setMenuOpen(false)}
            >
              Technology
            </a>

            <Link
              to="/login"
              onClick={() => setMenuOpen(false)}
            >
              Sign in
            </Link>

          </nav>

          <Link
            to="/register"
            className="mx-royal-button"
          >
            Get started
            <ArrowRight size={17} />
          </Link>

          <button
            type="button"
            className="mx-royal-menu"
            aria-label="Toggle navigation"
            aria-expanded={menuOpen}
            onClick={() => setMenuOpen(!menuOpen)}
          >
            {menuOpen ? <X /> : <Menu />}
          </button>

        </header>

        <div className="mx-royal-hero-content">

          <motion.div
            className="mx-royal-copy"
            initial={
              reducedMotion
                ? false
                : { opacity: 0, y: 35 }
            }
            animate={{ opacity: 1, y: 0 }}
            transition={{
              duration: reducedMotion ? 0 : 1.1,
            }}
          >

            <div className="mx-royal-kicker">
              <span />
              THE ART OF INTELLIGENT CREATION
            </div>

            <h1>
              Turn imagination
              <br />
              into <em>3D reality.</em>
            </h1>

            <p>
              Bring extraordinary ideas to life.
              Create, explore and experience a world
              beyond dimensions.
            </p>

            <div className="mx-royal-actions">

              <Link
                to="/register"
                className="mx-royal-button mx-royal-primary"
              >
                Start creating
                <ArrowRight size={20} />
              </Link>

              <a
                href="#experience"
                className="mx-royal-discover"
              >
                <span>
                  <Play size={16} />
                </span>
                Discover MorphiX
              </a>

            </div>

          </motion.div>

         

        </div>

        <div className="mx-royal-capabilities">

          {[
            [
              Sparkles,
              "AI-powered creation",
              "From imagination to reality",
            ],
            [
              Box,
              "Immersive 3D",
              "Explore every dimension",
            ],
            [
              Orbit,
              "Natural interaction",
              "Technology that understands you",
            ],
          ].map(([Icon, title, description]) => (
            <div key={title}>
              <Icon />

              <span>
                <strong>{title}</strong>
                <small>{description}</small>
              </span>
            </div>
          ))}

        </div>

      </section>

      <main className="mx-next-landing">

        {/* =================================
            PLATFORM INTRODUCTION
            ================================= */}

        <section
          className="mx-next-container mx-next-intro"
          id="experience"
        >

          <Reveal>

            <span className="mx-next-label">
              <i />
              THE MORPHIX PLATFORM
            </span>

            <h2>
              Everything you imagine.
              <br />
              <em>One creative universe.</em>
            </h2>

          </Reveal>

          <Reveal delay={0.1}>

            <p>
              From the first spark of inspiration to
              the finest detail, MorphiX brings AI,
              three-dimensional creation and natural
              interaction together in one environment.
            </p>

            <a
              href="#platform-preview"
              className="mx-next-text-link"
            >
              Explore the platform
              <ArrowUpRight size={17} />
            </a>

          </Reveal>

        </section>

        {/* =================================
            INTERACTIVE PRODUCT SHOWCASE
            ================================= */}

        <section
          className="mx-next-container mx-platform-showcase"
          id="platform-preview"
        >

          <Reveal className="mx-platform-tabs">

            {modes.map((mode, index) => {
              const Icon = mode.icon;

              return (
                <button
                  type="button"
                  key={mode.title}
                  className={
                    activeMode === index
                      ? "mx-platform-tab active"
                      : "mx-platform-tab"
                  }
                  aria-pressed={activeMode === index}
                  onClick={() => setActiveMode(index)}
                >
                  <Icon size={19} />
                  {mode.title}

                  {activeMode === index && (
                    <motion.span
                      layoutId="mx-active-tab"
                      className="mx-tab-indicator"
                    />
                  )}

                </button>
              );
            })}

          </Reveal>

          <Reveal className="mx-platform-stage">

            <div className="mx-platform-ambient" />

            <motion.div
              key={`copy-${activeMode}`}
              className="mx-platform-copy"
              initial={
                reducedMotion
                  ? false
                  : { opacity: 0, x: -15 }
              }
              animate={{ opacity: 1, x: 0 }}
              transition={{
                duration: reducedMotion ? 0 : 0.45,
              }}
            >

              <span className="mx-next-label">
                INSIDE MORPHIX
              </span>

              <h3>{modes[activeMode].heading}</h3>

              <p>{modes[activeMode].description}</p>

              <div className="mx-platform-benefits">

                <span>
                  <Check size={15} />
                  Connected creative tools
                </span>

                <span>
                  <Check size={15} />
                  Intuitive workflows
                </span>

                <span>
                  <Check size={15} />
                  Intelligent assistance
                </span>

              </div>

              <Link
                to={modes[activeMode].route}
                className="mx-next-gold-button"
              >
                Open workspace
                <ArrowRight size={17} />
              </Link>

            </motion.div>

            <motion.div
              key={`preview-${activeMode}`}
              className="mx-platform-preview"
              initial={
                reducedMotion
                  ? false
                  : { opacity: 0, y: 15 }
              }
              animate={{ opacity: 1, y: 0 }}
              transition={{
                duration: reducedMotion ? 0 : 0.55,
              }}
            >
              <ProductPreview active={activeMode} />
            </motion.div>

          </Reveal>

          <div className="mx-platform-bottom">

            <span>
              <i />
              A connected creative experience
            </span>

            <span>01 — PLATFORM OVERVIEW</span>

          </div>

        </section>

        {/* =================================
            TECHNOLOGY STRIP
            ================================= */}

        <section className="mx-next-container mx-tech-strip">

          <span>BUILT AROUND CREATIVITY</span>

          <div>
            <Sparkles />
            Artificial Intelligence
          </div>

          <div>
            <Box />
            Spatial Computing
          </div>

          <div>
            <Hand />
            Natural Interaction
          </div>

          <div>
            <Cpu />
            Intelligent Systems
          </div>

        </section>

        {/* =================================
            ASYMMETRIC FEATURE GRID
            ================================= */}

        <section
          className="mx-next-container mx-next-features"
          id="technology"
        >

          <Reveal className="mx-next-section-heading">

            <div>

              <span className="mx-next-label">
                <i />
                BUILT FOR THE EXTRAORDINARY
              </span>

              <h2>
                Powerful by design.
                <br />
                <em>Natural by nature.</em>
              </h2>

            </div>

            <p>
              A collection of connected capabilities
              designed to make complex creative work
              feel intuitive.
            </p>

          </Reveal>

          <div className="mx-feature-bento">

            {features.map((feature, index) => {
              const Icon = feature.icon;

              return (
                <Reveal
                  key={feature.title}
                  className={`mx-bento-item mx-bento-${index}`}
                  delay={(index % 3) * 0.08}
                >

                  <Link
                    to={feature.route}
                    className="mx-bento-link"
                  >

                    <div className="mx-bento-top">

                      <div className="mx-bento-icon">
                        <Icon size={23} strokeWidth={1.5} />
                      </div>

                      <span>
                        0{index + 1}
                      </span>

                    </div>

                    {index === 0 && (
                      <div
                        className="mx-bento-visual mx-bento-ai"
                        aria-hidden="true"
                      >
                        {Array.from(
                          { length: 12 },
                          (_, i) => (
                            <span
                              key={i}
                              style={{
                                "--index": i,
                              }}
                            />
                          )
                        )}

                        <Sparkles size={44} />
                      </div>
                    )}

                    {index === 2 && (
                      <div
                        className="mx-bento-visual mx-gesture-visual"
                        aria-hidden="true"
                      >
                        <div className="mx-gesture-frame">
                          <Hand size={70} strokeWidth={0.8} />
                          <div className="mx-gesture-scan" />
                        </div>

                        <small>
                          GESTURE INTERFACE
                        </small>
                      </div>
                    )}

                    {index === 3 && (
                      <div
                        className="mx-bento-visual mx-audio-visual"
                        aria-hidden="true"
                      >
                        {Array.from(
                          { length: 25 },
                          (_, i) => (
                            <i
                              key={i}
                              style={{
                                "--wave-height":
                                  `${12 + (i * 17) % 65}px`,
                                "--wave-delay":
                                  `${i * 0.07}s`,
                              }}
                            />
                          )
                        )}
                      </div>
                    )}

                    <div className="mx-bento-bottom">

                      <div>
                        <h3>{feature.title}</h3>
                        <p>{feature.description}</p>
                      </div>

                      <div className="mx-bento-arrow">
                        <ArrowUpRight size={19} />
                      </div>

                    </div>

                  </Link>

                </Reveal>
              );
            })}

          </div>

        </section>

        {/* =================================
            NATURAL INTERACTION SECTION
            ================================= */}

        <section className="mx-next-container mx-interaction-section">

          <Reveal className="mx-interaction-panel">

            <div className="mx-interaction-copy">

              <span className="mx-next-label">
                THE HUMAN CONNECTION
              </span>

              <h2>
                Less complexity.
                <br />
                <em>More creativity.</em>
              </h2>

              <p>
                Move beyond conventional interfaces.
                Explore a creative environment where
                gestures, voice and intelligent tools
                work together.
              </p>

              <Link
                to="/app/studio"
                className="mx-next-text-link"
              >
                Experience natural interaction
                <ArrowUpRight size={18} />
              </Link>

            </div>

            <div className="mx-interaction-visual">

              <div className="mx-interaction-grid" />

              <div className="mx-interaction-core">
                <Hand size={68} strokeWidth={0.9} />
                <span />
                <span />
              </div>

              <div className="mx-interaction-chip chip-one">
                <ScanLine size={17} />
                Gesture tracking
              </div>

              <div className="mx-interaction-chip chip-two">
                <AudioLines size={17} />
                Voice commands
              </div>

              <div className="mx-interaction-chip chip-three">
                <Sparkles size={17} />
                AI assistance
              </div>

              <div className="mx-interaction-chip chip-four">
                <Move3D size={17} />
                Spatial control
              </div>

              <div className="mx-interaction-light" />

            </div>

          </Reveal>

        </section>

        {/* =================================
            WORKFLOW
            ================================= */}

        <section className="mx-next-container mx-next-workflow">

          <Reveal className="mx-workflow-heading">

            <span className="mx-next-label">
              FROM IDEA TO REALITY
            </span>

            <h2>
              Your next creation.
              <em> Three steps away.</em>
            </h2>

            <p>
              A straightforward workflow for extraordinary ideas.
            </p>

          </Reveal>

          <div className="mx-workflow-grid">

            {workflows.map((step, index) => {
              const Icon = step.icon;

              return (
                <Reveal
                  className="mx-workflow-step"
                  key={step.number}
                  delay={index * 0.12}
                >

                  <div className="mx-workflow-step-top">

                    <span>{step.number}</span>

                    <div className="mx-workflow-icon">
                      <Icon size={26} strokeWidth={1.5} />
                    </div>

                  </div>

                  <h3>{step.title}</h3>

                  <p>{step.description}</p>

                  {index !== workflows.length - 1 && (
                    <ChevronRight
                      className="mx-workflow-connector"
                      size={24}
                    />
                  )}

                </Reveal>
              );
            })}

          </div>

        </section>

        {/* =================================
            FINAL CTA
            ================================= */}

        <section className="mx-next-container mx-next-cta-wrap">

          <Reveal className="mx-next-cta">

            <div className="mx-cta-light" />

            <div className="mx-cta-lines">
              <span />
              <span />
              <span />
              <span />
            </div>

            <div className="mx-cta-content">

              <div className="mx-cta-brand">
                <Box size={30} strokeWidth={1.4} />
              </div>

              <span className="mx-next-label">
                YOUR NEXT DIMENSION
              </span>

              <h2>
                The future is yours
                <br />
                <em>to create.</em>
              </h2>

              <p>
                Begin your creative journey with MorphiX.
              </p>

              <div className="mx-cta-actions">

                <Link
                  to="/register"
                  className="mx-next-gold-button"
                >
                  Start creating
                  <ArrowRight size={19} />
                </Link>

                <Link
                  to="/login"
                  className="mx-next-outline-button"
                >
                  Sign in
                </Link>

              </div>

            </div>

          </Reveal>

        </section>

      </main>

      {/* =================================
          PROFESSIONAL FOOTER
          ================================= */}

      <footer className="mx-next-footer">

        <div className="mx-next-container">

          <div className="mx-footer-grid">

            <div className="mx-footer-brand">

              <Link
                to="/"
                className="mx-royal-logo"
              >
                <Box size={30} strokeWidth={1.5} />

                <span>
                  Morphi<b>X</b>
                </span>
              </Link>

              <p>
                An intelligent creative environment.
                Designed for a world beyond dimensions.
              </p>

              <div className="mx-footer-tag">
                <Globe size={15} />
                Beyond Dimensions
              </div>

            </div>

            <div className="mx-footer-column">
              <h4>Platform</h4>

              <Link to="/app/creation">
                AI Creation
              </Link>

              <Link to="/app/studio">
                3D Workspace
              </Link>

              <Link to="/app/assistant">
                AI Assistant
              </Link>
            </div>

            <div className="mx-footer-column">
              <h4>Discover</h4>

              <a href="#experience">
                Platform overview
              </a>

              <a href="#technology">
                Technology
              </a>

              <a href="#platform-preview">
                Product preview
              </a>
            </div>

            <div className="mx-footer-column">
              <h4>Get started</h4>

              <Link to="/register">
                Create account
              </Link>

              <Link to="/login">
                Sign in
              </Link>

              <a href="#home">
                Back to top
              </a>
            </div>

          </div>

          <div className="mx-footer-bottom">

            <span>
              © {new Date().getFullYear()} MorphiX.
              All rights reserved.
            </span>

            <span>
              Designed for the extraordinary.
            </span>

          </div>

        </div>

      </footer>

    </div>
  );
}