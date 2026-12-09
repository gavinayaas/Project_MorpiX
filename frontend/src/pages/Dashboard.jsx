import { Link } from "react-router-dom";
import { motion } from "framer-motion";

import {
  Box,
  Sparkles,
  ArrowUpRight,
  ArrowRight,
  Upload,
  Users,
  Layers,
  Atom,
  Hand,
  Mic,
  Bot,
  CalendarDays,
  Plus,
  FolderOpen,
  Clock3,
  Command,
  Orbit,
  Grid3X3,
  Cpu,
} from "lucide-react";

import DashboardScene from "../components/DashboardScene";
import "../styles/Dashboard.css";

// ============================================
// CREATION TOOLS
// ============================================

const creationTools = [
  {
    title: "Generate 3D",
    description:
      "Transform your ideas into detailed 3D models.",
    icon: Sparkles,
    path: "/app/creation",
    number: "01",
  },
  {
    title: "Import Model",
    description:
      "Bring existing 3D assets into your workspace.",
    icon: Upload,
    path: "/app/creation?tab=import",
    number: "02",
  },
  {
    title: "3D Studio",
    description:
      "Refine, customize and interact with your models.",
    icon: Box,
    path: "/app/studio",
    number: "03",
  },
  {
    title: "My Models",
    description:
      "Access and manage your personal 3D collection.",
    icon: Layers,
    path: "/app/models",
    number: "04",
  },
];

// ============================================
// ADVANCED MODULES
// ============================================

const advancedTools = [
  {
    title: "Nano Laboratory",
    description: "Scientific visualization",
    icon: Atom,
    path: "/app/nano",
  },
  {
    title: "Gesture Intelligence",
    description: "Natural model interaction",
    icon: Hand,
    path: "/app/gesture",
  },
  {
    title: "Voice Academy",
    description: "Voice-powered creativity",
    icon: Mic,
    path: "/app/voice",
  },
  {
    title: "AI Assistant",
    description: "Intelligent creative assistance",
    icon: Bot,
    path: "/app/assistant",
  },
  {
    title: "Professional Studio",
    description: "Advanced 3D environment",
    icon: Orbit,
    path: "/app/studio",
  },
  {
    title: "Model Library",
    description: "Explore the 3D collection",
    icon: Box,
    path: "/app/library",
  },
];

// ============================================
// REVEAL ANIMATION
// ============================================

function Reveal({
  children,
  className = "",
  delay = 0,
}) {
  return (
    <motion.div
      className={className}
      initial={{
        opacity: 0,
        y: 16,
      }}
      animate={{
        opacity: 1,
        y: 0,
      }}
      transition={{
        duration: 0.5,
        delay,
        ease: [0.22, 1, 0.36, 1],
      }}
    >
      {children}
    </motion.div>
  );
}

// ============================================
// MAIN DASHBOARD
// ============================================

export default function Dashboard() {
  const today = new Date().toLocaleDateString(
    "en-IN",
    {
      weekday: "long",
      day: "numeric",
      month: "long",
    }
  );

  return (
    <div className="mxdb-dashboard">

      {/* ====================================
          PREMIUM BACKGROUND
      ==================================== */}

      <div
        className="mxdb-background"
        aria-hidden="true"
      >
        <div className="mxdb-grid" />

        <div className="mxdb-glow mxdb-glow-one" />

        <div className="mxdb-glow mxdb-glow-two" />
      </div>

      {/* ====================================
          DASHBOARD HEADER
      ==================================== */}

      <Reveal className="mxdb-heading">
        <div>
          <div className="mxdb-breadcrumb">
            <Command size={13} />

            WORKSPACE

            <span>/</span>

            OVERVIEW
          </div>

          <h1>
            Creative workspace<span>.</span>
          </h1>

          <p>
            Manage your creations and bring your
            next idea to life.
          </p>
        </div>

        <div className="mxdb-heading-actions">
          <div className="mxdb-date">
            <CalendarDays size={16} />

            {today}
          </div>

          <Link
            to="/app/creation"
            className="mxdb-primary"
          >
            <Plus size={18} />

            New creation
          </Link>
        </div>
      </Reveal>

      {/* ====================================
          MAIN WORKSPACE
      ==================================== */}

      <div className="mxdb-workspace-grid">

        {/* CREATION TOOLS */}

        <Reveal
          className="mxdb-creation-panel"
          delay={0.08}
        >
          <div className="mxdb-section-heading">
            <div>
              <div className="mxdb-kicker">
                <Sparkles size={13} />

                CREATION ENGINE
              </div>

              <h2>Start creating</h2>

              <p>
                Choose how you want to work today.
              </p>
            </div>

            <div className="mxdb-heading-icon">
              <Grid3X3 size={20} />
            </div>
          </div>

          <div className="mxdb-tools-grid">
            {creationTools.map(
              ({
                title,
                description,
                icon: Icon,
                path,
                number,
              }) => (
                <Link
                  key={title}
                  to={path}
                  className="mxdb-tool-card"
                >
                  <div className="mxdb-tool-top">
                    <div className="mxdb-tool-icon">
                      <Icon
                        size={25}
                        strokeWidth={1.5}
                      />
                    </div>

                    <span className="mxdb-tool-number">
                      {number}
                    </span>
                  </div>

                  <div className="mxdb-tool-content">
                    <h3>{title}</h3>

                    <p>{description}</p>
                  </div>

                  <div className="mxdb-tool-footer">
                    <span>Open workspace</span>

                    <ArrowUpRight size={17} />
                  </div>
                </Link>
              )
            )}
          </div>
        </Reveal>

        {/* ====================================
            ORIGINAL TELESCOPE EXHIBITION STAGE
        ==================================== */}

        <Reveal
          className="mxdb-preview-panel"
          delay={0.15}
        >
          <div className="mxdb-preview-header">
            <div>
              <div className="mxdb-kicker">
                <Orbit size={13} />

                MORPHIX EXHIBITION
              </div>

              <h2>The creative collection</h2>
            </div>

            <div className="mxdb-live">
              <span />

              LIVE 3D
            </div>
          </div>

          {/* Original telescope, clock and globe */}

          <div className="mxdb-viewport">
            <div className="mxdb-scene">
              <DashboardScene />
            </div>
          </div>

          <div className="mxdb-preview-footer">
            <div>
              <strong>
                Interactive exhibition
              </strong>

              <small>
                Drag to rotate · Explore the collection
              </small>
            </div>

            <Link to="/app/studio">
              Open studio

              <ArrowUpRight size={15} />
            </Link>
          </div>
        </Reveal>
      </div>

      {/* ====================================
          PROJECTS AND QUICK ACCESS
      ==================================== */}

      <div className="mxdb-secondary-grid">

        {/* PROJECT WORKSPACE */}

        <Reveal
          className="mxdb-project-panel"
          delay={0.22}
        >
          <div className="mxdb-section-heading">
            <div>
              <div className="mxdb-kicker">
                <FolderOpen size={13} />

                YOUR WORK
              </div>

              <h2>Projects</h2>

              <p>
                Continue building your 3D creations.
              </p>
            </div>

            <Link
              to="/app/creation"
              className="mxdb-small-button"
            >
              <Plus size={17} />

              Create
            </Link>
          </div>

          <div className="mxdb-empty-project">
            <div className="mxdb-folder-visual">
              <div className="mxdb-folder-orbit" />

              <FolderOpen
                size={37}
                strokeWidth={1.2}
              />
            </div>

            <h3>
              Ready for your next idea?
            </h3>

            <p>
              Create something new or continue
              working on your existing models.
            </p>

            <Link to="/app/models">
              View my models

              <ArrowRight size={15} />
            </Link>
          </div>
        </Reveal>

        {/* QUICK ACCESS */}

        <Reveal
          className="mxdb-activity-panel"
          delay={0.28}
        >
          <div className="mxdb-section-heading">
            <div>
              <div className="mxdb-kicker">
                <Clock3 size={13} />

                WORKSPACE SHORTCUTS
              </div>

              <h2>Quick access</h2>
            </div>
          </div>

          <div className="mxdb-access-list">

            <Link to="/app/creation">
              <div className="mxdb-access-icon">
                <Sparkles size={19} />
              </div>

              <div>
                <strong>Model creation</strong>

                <small>
                  Generate a new 3D asset
                </small>
              </div>

              <ArrowUpRight size={16} />
            </Link>

            <Link to="/app/studio">
              <div className="mxdb-access-icon">
                <Layers size={19} />
              </div>

              <div>
                <strong>Scene workspace</strong>

                <small>
                  Work with your 3D environment
                </small>
              </div>

              <ArrowUpRight size={16} />
            </Link>

            <Link to="/app/assistant">
              <div className="mxdb-access-icon">
                <Bot size={19} />
              </div>

              <div>
                <strong>AI Assistant</strong>

                <small>
                  Get intelligent creative assistance
                </small>
              </div>

              <ArrowUpRight size={16} />
            </Link>

          </div>
        </Reveal>
      </div>

      {/* ====================================
          ADVANCED MODULES
          NO OLD PHOTOS
      ==================================== */}

      <Reveal
        className="mxdb-advanced"
        delay={0.34}
      >
        <div className="mxdb-section-heading">
          <div>
            <div className="mxdb-kicker">
              <Cpu size={13} />

              ADVANCED CAPABILITIES
            </div>

            <h2>Explore your tools</h2>

            <p>
              Everything you need to create
              beyond dimensions.
            </p>
          </div>
        </div>

        <div className="mxdb-advanced-grid">
          {advancedTools.map(
            ({
              title,
              description,
              icon: Icon,
              path,
            }) => (
              <Link
                key={title}
                to={path}
                className="mxdb-advanced-card"
              >
                <div className="mxdb-advanced-icon">
                  <Icon
                    size={25}
                    strokeWidth={1.4}
                  />
                </div>

                <div>
                  <h3>{title}</h3>

                  <p>{description}</p>
                </div>

                <ArrowUpRight size={17} />
              </Link>
            )
          )}
        </div>
      </Reveal>

      {/* ====================================
          DASHBOARD FOOTER
      ==================================== */}

      <footer className="mxdb-footer">
        <span>
          MORPHI
          <span className="mxdb-gold">X</span>
          {" / CREATIVE WORKSPACE"}
        </span>

        <span>Beyond Dimensions.</span>
      </footer>

    </div>
  );
}