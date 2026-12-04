import { useState } from "react";
import { Link } from "react-router-dom";
import { motion, useScroll, useSpring } from "framer-motion";

import {
  ArrowUpRight,
  ArrowDown,
  Sparkles,
  Box,
  Hand,
  Mic,
  Users,
  Atom,
  ScanLine,
  Layers3,
  Globe2,
  Menu,
  X,
  MoveUpRight,
  ImagePlus,
  ChevronRight,
} from "lucide-react";

import HeroScene from "../components/HeroScene";
import "../styles/Landing.css";

const capabilities = [
  {
    Icon: Sparkles,
    title: "AI Creation Studio",
    description: "Turn imagination into interactive 3D experiences.",
    route: "creation",
    number: "01",
  },
  {
    Icon: Hand,
    title: "Spatial Interaction",
    description: "Explore gesture and voice-powered controls.",
    route: "gesture",
    number: "02",
  },
  {
    Icon: Users,
    title: "Collaborative Worlds",
    description: "Discover a shared space for creative minds.",
    route: "rooms",
    number: "03",
  },
];

const modules = [
  {
    Icon: Box,
    title: "3D Studio",
    text: "An immersive workspace for spatial creation.",
    route: "studio",
  },
  {
    Icon: Atom,
    title: "Nano Technology",
    text: "Explore a world beyond human vision.",
    route: "nano",
  },
  {
    Icon: ScanLine,
    title: "Deep Inspector",
    text: "Discover the geometry behind every object.",
    route: "inspector",
  },
  {
    Icon: Mic,
    title: "Voice Academy",
    text: "Explore a new way to interact with 3D.",
    route: "voice",
  },
  {
    Icon: Layers3,
    title: "Model Editor",
    text: "Shape, refine and personalize your models.",
    route: "editor",
  },
  {
    Icon: Globe2,
    title: "Model Library",
    text: "Discover new dimensions of inspiration.",
    route: "library",
  },
];

const reveal = {
  hidden: {
    opacity: 0,
    y: 35,
    filter: "blur(8px)",
  },
  visible: {
    opacity: 1,
    y: 0,
    filter: "blur(0px)",
  },
};

function Particles() {
  return (
    <div className="mx-particles" aria-hidden="true">
      {Array.from({ length: 55 }, (_, i) => (
        <span
          key={i}
          style={{
            "--x": `${(i * 37 + 11) % 100}%`,
            "--y": `${(i * 67 + 23) % 100}%`,
            "--size": `${2 + (i % 4)}px`,
            "--delay": `${i * -0.4}s`,
            "--duration": `${5 + (i % 9)}s`,
          }}
        />
      ))}
    </div>
  );
}

function FeatureCard({ item, index }) {
  const Icon = item.Icon;

  return (
    <motion.div
      initial={{ opacity: 0, x: 40 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{
        duration: 0.8,
        delay: 0.6 + index * 0.2,
      }}
    >
      <Link to={`/app/${item.route}`} className="mx-glass-feature"
onPointerMove={(e) => {
  const rect = e.currentTarget.getBoundingClientRect();

  e.currentTarget.style.setProperty(
    "--card-x",
    `${e.clientX - rect.left}px`
  );

  e.currentTarget.style.setProperty(
    "--card-y",
    `${e.clientY - rect.top}px`
  );
}}
      >
        <div className="mx-feature-icon">
          <Icon size={21} />
        </div>

        <div className="mx-feature-text">
          <h3>{item.title}</h3>
          <p>{item.description}</p>
        </div>

        <ChevronRight className="mx-feature-arrow" size={16} />
      </Link>
    </motion.div>
  );
}

export default function Landing() {
  const [menuOpen, setMenuOpen] = useState(false);

  const { scrollYProgress } = useScroll();

  const progress = useSpring(scrollYProgress, {
    stiffness: 100,
    damping: 25,
  });

  return (
    <div
      className="mx-landing"
      onPointerMove={(e) => {
        e.currentTarget.style.setProperty("--mouse-x", `${e.clientX}px`);

        e.currentTarget.style.setProperty("--mouse-y", `${e.clientY}px`);
      }}
    >
      <motion.div className="mx-scroll-progress" style={{ scaleX: progress }} />

      <div className="mx-background" aria-hidden="true">
        <div className="mx-glow mx-glow-one" />
        <div className="mx-glow mx-glow-two" />
        <div className="mx-cursor-light" />
        <Particles />
      </div>

      {/* NAVIGATION */}

      <Link to="/" className="mx-brand">
  <div className="mx-brand-glow" />

  <img
    src="/logo/morphix.webp"
    alt="MorphiX"
    className="mx-brand-image"
  />
</Link>

        <nav className={menuOpen ? "mx-navlinks open" : "mx-navlinks"}>
          <a href="#home" onClick={() => setMenuOpen(false)}>
            Home
          </a>

          <a href="#experience" onClick={() => setMenuOpen(false)}>
            Experience
          </a>

          <a href="#features" onClick={() => setMenuOpen(false)}>
            Features
          </a>

          <Link to="/app/library">Explore</Link>

          <a href="#about" onClick={() => setMenuOpen(false)}>
            About
          </a>
        </nav>

        <Link to="/app/dashboard" className="mx-nav-launch">
          Launch Studio
          <ArrowUpRight size={17} />
        </Link>

        <button
          className="mx-menu-button"
          onClick={() => setMenuOpen(!menuOpen)}
          aria-label="Toggle navigation"
          aria-expanded={menuOpen}
        >
          {menuOpen ? <X /> : <Menu />}
        </button>
      </header>

      {/* FULL SCREEN CINEMATIC HERO */}

     <section className="mx-hero" id="home">
  <div className="mx-hero-halo" />

  <div className="mx-atmosphere">
    <div className="mx-energy-beam beam-one" />
    <div className="mx-energy-beam beam-two" />
    <div className="mx-energy-beam beam-three" />
    <div className="mx-energy-floor" />
  </div>

  <div className="mx-orbital-system">
    <div className="mx-energy-orbit orbit-one" />
    <div className="mx-energy-orbit orbit-two" />
    <div className="mx-energy-orbit orbit-three" />
  </div>

  <div className="mx-hero-watermark" aria-hidden="true">
    MORPHIX
  </div>

  <div className="mx-radar radar-one" />
  <div className="mx-radar radar-two" />
  <div className="mx-radar radar-three" />
  <div className="mx-radar radar-four" />

  {/* LEFT CONTENT */}

        {/* LEFT CONTENT */}

        <motion.div
          className="mx-hero-copy"
          initial="hidden"
          animate="visible"
          variants={reveal}
          transition={{ duration: 1 }}
        >
          <div className="mx-eyebrow">
            <Sparkles size={14} />
            THE NEXT GENERATION OF 3D
          </div>

          <h1>
            Imagine
            <br />
            Beyond
            <br />
            <span>Dimensions.</span>
          </h1>

          <p className="mx-description">
            Where imagination becomes reality. Experience a new universe of
            AI-powered creation, spatial interaction and collaborative design.
          </p>

          <div className="mx-hero-actions">
            <Link to="/app/dashboard" className="mx-primary-button">
              Get Started
              <ArrowUpRight size={18} />
            </Link>

            <a href="#experience" className="mx-secondary-button">
              Discover
              <ArrowDown size={16} />
            </a>
          </div>

          <div className="mx-hero-caption">
            <span className="mx-status-dot" />
            INTERACTIVE 3D EXPERIENCE
          </div>
        </motion.div>

        {/* MASSIVE CENTRAL 3D MODEL */}

        <motion.div
          className="mx-model"
          initial={{ opacity: 0, scale: 0.7 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{
            duration: 1.8,
            ease: [0.22, 1, 0.36, 1],
          }}
        >
          <div className="mx-model-aura" />

          <HeroScene />

          <div className="mx-model-label">
            <span>FIG. 01</span>
            MORPHIX / ENERGY CORE
          </div>

          <div className="mx-model-control">
            <span className="mx-status-dot" />
            DRAG TO ROTATE
          </div>
        </motion.div>

        {/* RIGHT TRANSPARENT PANELS */}

        <div className="mx-hero-features">
          <div className="mx-side-label">
            <span />
            EXPLORE THE POSSIBILITIES
          </div>

          {capabilities.map((item, index) => (
            <FeatureCard key={item.route} item={item} index={index} />
          ))}
        </div>

        <a className="mx-scroll-down" href="#experience">
          <span>SCROLL TO EXPLORE</span>
          <div>
            <ArrowDown size={17} />
          </div>
        </a>

        <div className="mx-hero-index">
          01 <span>/</span> 03
        </div>
      </section>

      {/* ANIMATED TECHNOLOGY STRIP */}

      <div className="mx-marquee">
        <div className="mx-marquee-track">
          {[0, 1].map((copy) => (
            <div className="mx-marquee-group" key={copy}>
              {[
                "AI CREATION",
                "SPATIAL COMPUTING",
                "GESTURE CONTROL",
                "VOICE INTERACTION",
                "NANO TECHNOLOGY",
                "3D COLLABORATION",
              ].map((text) => (
                <span key={text}>
                  <Sparkles size={15} />
                  {text}
                </span>
              ))}
            </div>
          ))}
        </div>
      </div>

      {/* EXPERIENCE SECTION */}

      <section className="mx-experience" id="experience">
        <motion.div
          className="mx-section-heading"
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, amount: 0.25 }}
          variants={reveal}
          transition={{ duration: 0.8 }}
        >
          <div className="mx-eyebrow">
            <span className="mx-status-dot" />
            01 / THE EXPERIENCE
          </div>

          <h2>
            From imagination
            <br />
            <span>to a new reality.</span>
          </h2>

          <p>
            Discover a connected workflow that brings your ideas into
            three-dimensional space.
          </p>
        </motion.div>

        <div className="mx-transformation">
          <motion.div
            className="mx-transform-card"
            initial={{ opacity: 0, x: -50 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.8 }}
          >
            <div className="mx-transform-number">01</div>

            <div className="mx-transform-visual">
              <div className="mx-image-frame">
                <ImagePlus size={68} strokeWidth={0.8} />
              </div>
            </div>

            <h3>Start with an idea.</h3>
            <p>Upload your image or import a model.</p>

            <Link to="/app/creation">
              Creation Studio <ArrowUpRight size={15} />
            </Link>
          </motion.div>

          <div className="mx-transform-connector">
            <div className="mx-connector-line" />
            <div className="mx-connector-icon">
              <Sparkles />
            </div>
            <div className="mx-connector-line" />
          </div>

          <motion.div
            className="mx-transform-card"
            initial={{ opacity: 0, x: 50 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.8 }}
          >
            <div className="mx-transform-number">02</div>

            <div className="mx-transform-visual">
              <div className="mx-css-cube">
                {["front", "back", "left", "right", "top", "bottom"].map(
                  (side) => (
                    <div key={side} className={`mx-cube-face ${side}`} />
                  ),
                )}
              </div>
            </div>

            <h3>Explore every dimension.</h3>
            <p>Interact, inspect and refine your creation.</p>

            <Link to="/app/studio">
              Open 3D Studio <ArrowUpRight size={15} />
            </Link>
          </motion.div>
        </div>
      </section>

      {/* MODULES SECTION */}

      <section className="mx-modules" id="features">
        <motion.div
          className="mx-section-heading"
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true }}
          variants={reveal}
          transition={{ duration: 0.8 }}
        >
          <div className="mx-eyebrow">02 / BUILT FOR EXPLORATION</div>

          <h2>
            One universe.
            <br />
            <span>Infinite possibilities.</span>
          </h2>
        </motion.div>

        <div className="mx-bento">
          {modules.map(({ Icon, title, text, route }, i) => (
            <motion.div
              key={route}
              initial={{ opacity: 0, y: 40 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{
                duration: 0.6,
                delay: (i % 3) * 0.15,
              }}
              className={`mx-bento-item mx-bento-${i}`}
            >
              <Link to={`/app/${route}`}>
                <div className="mx-bento-decoration" />

                <div className="mx-bento-icon">
                  <Icon size={38} strokeWidth={1.3} />
                </div>

                <div className="mx-bento-copy">
                  <h3>{title}</h3>
                  <p>{text}</p>
                </div>

                <MoveUpRight className="mx-bento-arrow" size={22} />
              </Link>
            </motion.div>
          ))}
        </div>
      </section>

      {/* FINAL CALL TO ACTION */}

      <section className="mx-final" id="about">
        <div className="mx-final-ring" />

        <motion.div
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true }}
          variants={reveal}
          transition={{ duration: 0.9 }}
        >
          <div className="mx-eyebrow">03 / THE FUTURE IS YOURS</div>

          <h2>
            The next dimension
            <br />
            <span>starts with you.</span>
          </h2>

          <Link to="/app/dashboard" className="mx-primary-button">
            Enter MorphiX
            <ArrowUpRight size={19} />
          </Link>
        </motion.div>
      </section>

      <footer className="mx-footer">
        <Link to="/">
          <img src="/logo/morphix.webp" alt="MorphiX" />
        </Link>

        <p>Create. Control. Collaborate.</p>

        <span>© {new Date().getFullYear()} MorphiX</span>
      </footer>
    </div>
  );
}
