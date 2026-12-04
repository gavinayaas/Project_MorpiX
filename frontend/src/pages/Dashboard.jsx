import { useState } from "react";
import { Link } from "react-router-dom";
import CinematicBackground from "../components/CinematicBackground";
import { Play, Pause } from "lucide-react";
import { motion } from "framer-motion";
import {
  Box,
  Sparkles,
  ArrowUpRight,
  ArrowRight,
  Upload,
  Users,
  Layers,
  Clock3,
  Activity,
  Atom,
  Scan,
  Hand,
  Mic,
  ChevronRight,
  CalendarDays,
  Plus,
  Globe2,
} from "lucide-react";

import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from "recharts";

import "../styles/Dashboard.css";

const quickActions = [
  {
    title: "Generate 3D",
    description: "Transform images into models",
    icon: Sparkles,
    path: "/app/creation",
    color: "orange",
  },
  {
    title: "Import Model",
    description: "Explore your existing assets",
    icon: Upload,
    path: "/app/creation?tab=import",
    color: "purple",
  },
  {
    title: "Open 3D Studio",
    description: "Interact with your creations",
    icon: Box,
    path: "/app/studio",
    color: "blue",
  },
  {
    title: "Create Crew Room",
    description: "Design together in real time",
    icon: Users,
    path: "/app/rooms",
    color: "green",
  },
];

const explore = [
  {
    title: "Nano Technology",
    category: "SCIENTIFIC EXPLORATION",
    image: "/images/nano.webp",
    icon: Atom,
    path: "/app/nano",
  },
  {
    title: "Professional 3D Studio",
    category: "CREATIVE WORKSPACE",
    image: "/images/studio.png",
    icon: Box,
    path: "/app/studio",
  },
  {
    title: "Gesture Intelligence",
    category: "NATURAL INTERACTION",
    image: "/images/gesture.webp",
    icon: Hand,
    path: "/app/gesture",
  },
];

const statistics = [
  { label: "Total Models", value: "0", icon: Box },
  { label: "Generated Models", value: "0", icon: Sparkles },
  { label: "Saved Scenes", value: "0", icon: Layers },
  { label: "Crew Rooms", value: "0", icon: Users },
];

const chartData = [
  { day: "Mon", models: 0 },
  { day: "Tue", models: 0 },
  { day: "Wed", models: 0 },
  { day: "Thu", models: 0 },
  { day: "Fri", models: 0 },
  { day: "Sat", models: 0 },
  { day: "Sun", models: 0 },
];

const animation = {
  hidden: { opacity: 0, y: 18 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.45 },
  },
};

function Reveal({ children, className = "", delay = 0 }) {
  return (
    <motion.div
      className={className}
      variants={animation}
      initial="hidden"
      animate="visible"
      transition={{ delay }}
    >
      {children}
    </motion.div>
  );
}

export default function Dashboard() {
  const [period, setPeriod] = useState("7");
  const [backgroundAnimated, setBackgroundAnimated] = useState(true);

  const [backgroundQuality, setBackgroundQuality] = useState("balanced");
  const displayedChart =
    period === "7"
      ? chartData
      : Array.from({ length: 30 }, (_, i) => ({
          day: `${i + 1}`,
          models: 0,
        }));

  const today = new Date().toLocaleDateString("en-IN", {
    weekday: "long",
    day: "numeric",
    month: "long",
  });

  return (
    <div className="mxd-dashboard">
      {/* PAGE TITLE */}

      <Reveal className="mxd-page-heading">
        <div>
          <div className="mxd-eyebrow">
            <span /> CREATIVE COMMAND CENTER
          </div>

          <h1>
            Overview<span>.</span>
          </h1>

          <p>Everything you need to create beyond dimensions.</p>
        </div>

        <div className="mxd-date">
          <CalendarDays size={17} />
          {today}
        </div>
      </Reveal>

      {/* HERO SECTION */}

      <Reveal className="mxd-hero mxd-cinematic-hero">
        <div className="mxd-live-scene">
          <CinematicBackground
            theme="dark"
            quality={backgroundQuality}
            animated={backgroundAnimated}
            interactive={true}
            opacity={1}
          />
        </div>

        <div className="mxd-cinematic-gradient" />
        <div className="mxd-cinematic-grid" />

        <div className="mxd-hero-copy">
          <div className="mxd-live-badge">
            <span className="mxd-live-pulse" />
            INTERACTIVE 3D WORKSPACE
          </div>

          <div className="mxd-hero-kicker">IMAGINATION WITHOUT LIMITS</div>

          <h2>
            Imagine.
            <br />
            Create.
            <br />
            <span>Go beyond.</span>
          </h2>

          <p>
            Transform your imagination into immersive three-dimensional
            experiences with MorphiX.
          </p>

          <div className="mxd-cinematic-actions">
            <Link to="/app/creation" className="mxd-cinematic-primary">
              <Sparkles size={19} />
              Generate 3D
              <ArrowUpRight size={17} />
            </Link>

            <Link to="/app/studio" className="mxd-cinematic-secondary">
              <Box size={18} />
              Open Studio
            </Link>
          </div>

          <div className="mxd-hero-capabilities">
            <span>
              <Hand size={14} /> Gesture
            </span>

            <span>
              <Mic size={14} /> Voice
            </span>

            <span>
              <Users size={14} /> Collaborate
            </span>
          </div>
        </div>

        <div className="mxd-scene-label">
          <span />
          MORPHIX REALTIME ENGINE
          <small>Interactive procedural 3D</small>
        </div>

        <div className="mxd-scene-controls">
          <button
            title={backgroundAnimated ? "Pause animation" : "Resume animation"}
            aria-label={
              backgroundAnimated ? "Pause animation" : "Resume animation"
            }
            onClick={() => setBackgroundAnimated((previous) => !previous)}
          >
            {backgroundAnimated ? <Pause size={17} /> : <Play size={17} />}
          </button>

          <select
            aria-label="3D background quality"
            value={backgroundQuality}
            onChange={(event) => setBackgroundQuality(event.target.value)}
          >
            <option value="low">Performance</option>
            <option value="balanced">Balanced</option>
            <option value="high">High Quality</option>
          </select>
        </div>

        <span className="mxd-corner top-left" />
        <span className="mxd-corner top-right" />
        <span className="mxd-corner bottom-left" />
        <span className="mxd-corner bottom-right" />
      </Reveal>

      {/* STATISTICS */}

      <div className="mxd-stats">
        {statistics.map(({ label, value, icon: Icon }, i) => (
          <Reveal key={label} className="mxd-stat-card" delay={i * 0.08}>
            <div className="mxd-stat-top">
              <div className="mxd-stat-icon">
                <Icon size={21} />
              </div>

              <ArrowUpRight size={17} />
            </div>

            <strong>{value}</strong>
            <span>{label}</span>
            <small>Data integration pending</small>
          </Reveal>
        ))}
      </div>

      {/* QUICK ACTIONS */}

      <section className="mxd-section">
        <div className="mxd-section-heading">
          <div>
            <h2>Quick actions</h2>
            <p>Jump directly into your creative workflow.</p>
          </div>
        </div>

        <div className="mxd-quick-grid">
          {quickActions.map(
            ({ title, description, icon: Icon, path, color }) => (
              <Link key={title} to={path} className="mxd-quick-card">
                <div className={`mxd-quick-icon ${color}`}>
                  <Icon size={24} />
                </div>

                <h3>{title}</h3>
                <p>{description}</p>

                <ArrowUpRight size={18} className="mxd-quick-arrow" />
              </Link>
            ),
          )}
        </div>
      </section>

      {/* ANALYTICS AND ACTIVITY */}

      <div className="mxd-analytics-grid">
        <Reveal className="mxd-panel">
          <div className="mxd-panel-heading">
            <div>
              <h2>Creation activity</h2>
              <p>Track your model generation activity.</p>
            </div>

            <select value={period} onChange={(e) => setPeriod(e.target.value)}>
              <option value="7">Last 7 days</option>
              <option value="30">Last 30 days</option>
            </select>
          </div>

          <div className="mxd-chart-total">
            <strong>0</strong>
            <span>Models generated</span>
          </div>

          <div className="mxd-chart">
            <ResponsiveContainer width="100%" height={230}>
              <AreaChart data={displayedChart}>
                <defs>
                  <linearGradient id="mxdChartFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#ff6508" stopOpacity={0.3} />
                    <stop offset="100%" stopColor="#ff6508" stopOpacity={0} />
                  </linearGradient>
                </defs>

                <CartesianGrid
                  stroke="#e9e6e3"
                  strokeDasharray="4 4"
                  vertical={false}
                />

                <XAxis
                  dataKey="day"
                  tickLine={false}
                  axisLine={false}
                  tick={{ fontSize: 11, fill: "#8b949b" }}
                />

                <YAxis
                  allowDecimals={false}
                  domain={[0, 4]}
                  tickLine={false}
                  axisLine={false}
                  tick={{ fontSize: 11, fill: "#8b949b" }}
                />

                <Tooltip />

                <Area
                  type="monotone"
                  dataKey="models"
                  stroke="#ff6508"
                  strokeWidth={3}
                  fill="url(#mxdChartFill)"
                  animationDuration={1200}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>

          <div className="mxd-data-note">
            <Activity size={15} />
            Empty-state preview — analytics not connected.
          </div>
        </Reveal>

        <Reveal className="mxd-panel">
          <div className="mxd-panel-heading">
            <div>
              <h2>Recent activity</h2>
              <p>Your latest workspace updates.</p>
            </div>

            <Clock3 size={20} />
          </div>

          <div className="mxd-empty">
            <div className="mxd-empty-icon">
              <Activity size={34} />
            </div>

            <h3>No activity yet</h3>

            <p>
              Your creations and saved scenes will appear here after
              integration.
            </p>

            <Link to="/app/history">
              View scene history <ArrowRight size={16} />
            </Link>
          </div>
        </Reveal>
      </div>

      {/* EXPLORE MODULES */}

      <section className="mxd-section">
        <div className="mxd-section-heading">
          <div>
            <h2>Explore your universe</h2>
            <p>Discover new dimensions of creation.</p>
          </div>

          <Link to="/app/library" className="mxd-text-link">
            Explore library <ArrowRight size={17} />
          </Link>
        </div>

        <div className="mxd-explore-grid">
          {explore.map(({ title, category, image, icon: Icon, path }) => (
            <Link key={title} to={path} className="mxd-explore-card">
              <div className="mxd-explore-image">
                <img src={image} alt={title} />

                <div className="mxd-explore-icon">
                  <Icon size={20} />
                </div>
              </div>

              <div className="mxd-explore-content">
                <small>{category}</small>
                <h3>{title}</h3>
                <span>
                  Explore module <ArrowUpRight size={16} />
                </span>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* INTERACTION MODULES */}

      <section className="mxd-section">
        <div className="mxd-section-heading">
          <div>
            <h2>Beyond traditional controls</h2>
            <p>Experience a new way to interact with 3D.</p>
          </div>
        </div>

        <div className="mxd-interaction-grid">
          {[
            ["Gesture Academy", Hand, "/app/gesture"],
            ["Voice Academy", Mic, "/app/voice"],
            ["Deep 3D Inspector", Scan, "/app/inspector"],
            ["Crew Rooms", Globe2, "/app/rooms"],
          ].map(([title, Icon, path]) => (
            <Link key={title} to={path} className="mxd-interaction-card">
              <div className="mxd-stat-icon">
                <Icon size={22} />
              </div>

              <strong>{title}</strong>
              <ChevronRight size={18} />
            </Link>
          ))}
        </div>
      </section>

      <footer className="mxd-footer">
        <span>© {new Date().getFullYear()} MorphiX</span>
        <span>CREATE. EXPLORE. INTERACT.</span>
      </footer>
    </div>
  );
}
