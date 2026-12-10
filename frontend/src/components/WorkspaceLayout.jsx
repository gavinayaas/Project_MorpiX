import { useState, useEffect } from "react";
import {
  Link,
  NavLink,
  useNavigate,
  useLocation,
} from "react-router-dom";

import {
  Box,
  Sparkles,
  Bot,
  Pencil,
  Library,
  Atom,
  Scan,
  Hand,
  Mic,
  Sun,
  Users,
  Network,
  History,
  Layers,
  Settings,
  Search,
  Bell,
  ChevronDown,
  LogOut,
  X,
  ArrowUpRight,
  Menu,
} from "lucide-react";

import "../styles/WorkspacePremium.css";
import { logout } from "../services/auth";
const groups = [
  {
    name: "Create",
    items: [
      ["creation", "AI Creation Studio", Sparkles],
      ["assistant", "AI Assistant", Bot],
      ["studio", "3D Studio", Box],
      ["editor", "Model Editor", Pencil],
    ],
  },
  {
    name: "Explore",
    items: [
      ["library", "Model Library", Library],
      ["nano", "Nano Technology", Atom],
      ["inspector", "Deep 3D Inspector", Scan],
      ["lighting", "Smart Lighting", Sun],
    ],
  },
  {
    name: "Academy",
    items: [
      ["gesture", "Gesture Academy", Hand],
      ["voice", "Voice Academy", Mic],
      ["rooms", "Crew Rooms", Users],
      ["collaboration", "Collaboration", Network],
    ],
  },
  {
    name: "Workspace",
    items: [
      ["history", "Scene History", History],
      ["models", "My Models", Layers],
      ["settings", "Settings", Settings],
    ],
  },
];

const allModules = groups.flatMap((group) => group.items);

export default function WorkspaceLayout({ children }) {
  const navigate = useNavigate();
  const location = useLocation();

  const [open, setOpen] = useState(null);
  const [search, setSearch] = useState("");
  const [mobile, setMobile] = useState(false);

  const savedUser =
    localStorage.getItem("morphixUser") ||
    sessionStorage.getItem("morphixUser");

  let currentUser = null;
  try {
    currentUser = savedUser ? JSON.parse(savedUser) : null;
  } catch {
    currentUser = null;
  }

  const handleLogout = () => {
    logout();
    navigate("/login", { replace: true });
  };

  useEffect(() => {
    setOpen(null);
    setSearch("");
    setMobile(false);
  }, [location.pathname]);

  useEffect(() => {
    function handleKey(event) {
      if (event.key === "Escape") {
        setOpen(null);
        setMobile(false);
      }

      if ((event.ctrlKey || event.metaKey) && event.key === "k") {
        event.preventDefault();
        setOpen("search");
      }
    }

    window.addEventListener("keydown", handleKey);

    return () => window.removeEventListener("keydown", handleKey);
  }, []);

  const toggle = (name) => {
    setOpen((current) => (current === name ? null : name));
  };

  const results = allModules.filter((item) =>
    item[1].toLowerCase().includes(search.toLowerCase())
  );

  const currentModule = allModules.find(
    ([id]) => location.pathname === `/app/${id}`
  );

  return (
    <div className="cg-shell">
      <div className="cg-atmosphere" aria-hidden="true">
        <div className="cg-light cg-light-one" />
        <div className="cg-light cg-light-two" />
        <div className="cg-grain" />
      </div>

      {open && (
        <div
          className="cg-dismiss"
          onClick={() => setOpen(null)}
        />
      )}

      <header className="cg-header">
        <Link to="/app/dashboard" className="cg-brand">
          <span className="cg-brand-symbol">
            <Box size={26} strokeWidth={1.5} />
          </span>

          <span>
            Morphi<span className="cg-gold">X</span>
            <small>BEYOND DIMENSIONS</small>
          </span>
        </Link>

        <nav className={`cg-nav ${mobile ? "cg-nav-open" : ""}`}>
          <NavLink
            to="/app/dashboard"
            className={({ isActive }) =>
              `cg-nav-item ${isActive ? "cg-active" : ""}`
            }
          >
            Overview
          </NavLink>

          {groups.map((group) => {
            const active = group.items.some(
              ([id]) => location.pathname === `/app/${id}`
            );

            return (
              <div className="cg-nav-group" key={group.name}>
                <button
                  className={`cg-nav-item ${active ? "cg-active" : ""}`}
                  onClick={() => toggle(group.name)}
                  aria-expanded={open === group.name}
                >
                  {group.name}
                  <ChevronDown size={13} />
                </button>

                {open === group.name && (
                  <div className="cg-dropdown">
                    <span className="cg-dropdown-label">
                      {group.name.toUpperCase()}
                    </span>

                    {group.items.map(([id, label, Icon]) => (
                      <NavLink
                        key={id}
                        to={`/app/${id}`}
                        className={({ isActive }) =>
                          `cg-menu-link ${isActive ? "cg-selected" : ""}`
                        }
                      >
                        <Icon size={18} strokeWidth={1.6} />
                        <span>{label}</span>
                        <ArrowUpRight size={13} />
                      </NavLink>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </nav>

        <div className="cg-header-actions">
          <button
            className="cg-icon-button"
            onClick={() => toggle("search")}
            aria-label="Search workspace"
          >
            <Search size={19} />
          </button>

          <div className="cg-nav-group">
            <button
              className="cg-icon-button"
              onClick={() => toggle("notifications")}
              aria-label="Notifications"
            >
              <Bell size={19} />
            </button>

            {open === "notifications" && (
              <div className="cg-dropdown cg-right">
                <span className="cg-dropdown-label">
                  NOTIFICATIONS
                </span>
                <p className="cg-empty">
                  You're all caught up.
                </p>
              </div>
            )}
          </div>

          <div className="cg-nav-group">
            <button
              className="cg-profile"
              onClick={() => toggle("profile")}
              aria-label="Profile menu"
            >
              <span className="cg-avatar">{currentUser?.name?.charAt(0)?.toUpperCase() || "M"}</span>
              <span className="cg-profile-name">{currentUser?.name || "Creator"}</span>
              <ChevronDown size={13} />
            </button>

            {open === "profile" && (
              <div className="cg-dropdown cg-right">
                <span className="cg-dropdown-label">
                  YOUR WORKSPACE
                </span>

                <Link to="/app/models" className="cg-menu-link">
                  <Layers size={17} />
                  My Models
                </Link>

                <Link to="/app/settings" className="cg-menu-link">
                  <Settings size={17} />
                  Settings
                </Link>

                <button
                  type="button"
                  className="cg-menu-link"
                  onClick={handleLogout}
                >
                  <LogOut size={17} />
                  Logout
                </button>
              </div>
            )}
          </div>

          <button
            className="cg-icon-button cg-mobile-toggle"
            onClick={() => setMobile(!mobile)}
            aria-label="Toggle navigation"
          >
            {mobile ? <X size={20} /> : <Menu size={20} />}
          </button>
        </div>
      </header>

      <div className="cg-breadcrumb">
        <span>MorphiX</span>
        <span>/</span>
        <strong>{currentModule?.[1] || "Overview"}</strong>

        <div className="cg-workspace-status">
          <i />
          Creative workspace
        </div>
      </div>

      <main className="cg-main">
        {children}
      </main>

      {open === "search" && (
        <div className="cg-search-modal">
          <div className="cg-search-input">
            <Search size={22} />

            <input
              autoFocus
              placeholder="Explore your creative universe..."
              value={search}
              onChange={(event) => setSearch(event.target.value)}
            />

            <button onClick={() => setOpen(null)}>
              <X size={19} />
            </button>
          </div>

          <div className="cg-search-results">
            {results.map(([id, label, Icon]) => (
              <button
                key={id}
                onClick={() => {
                  navigate(`/app/${id}`);
                  setOpen(null);
                }}
              >
                <Icon size={20} />
                {label}
                <ArrowUpRight size={15} />
              </button>
            ))}

            {!results.length && (
              <p className="cg-empty">No matching modules.</p>
            )}
          </div>
        </div>
      )}
    </div>
  );
}