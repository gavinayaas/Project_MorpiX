
import { useEffect, useRef, useState } from "react";
import { Link, NavLink, useNavigate } from "react-router-dom";

import {
  Box,
  LayoutDashboard,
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
  PanelLeftClose,
  PanelLeftOpen,
  Search,
  Bell,
  ChevronDown,
  LogOut,
  ArrowUpRight,
  X,
} from "lucide-react";

import "../styles/Dashboard.css";

const navigation = [
  {
    title: "WORKSPACE",
    items: [
      ["dashboard", "Overview", LayoutDashboard],
      ["creation", "AI Creation Studio", Sparkles],
      ["assistant", "AI Assistant", Bot],
      ["studio", "3D Studio", Box],
      ["editor", "Model Editor", Pencil],
    ],
  },
  {
    title: "EXPLORE & DISCOVER",
    items: [
      ["library", "Model Library", Library],
      ["nano", "Nano Technology", Atom],
      ["inspector", "Deep 3D Inspector", Scan],
      ["lighting", "Smart Lighting", Sun],
    ],
  },
  {
    title: "INTERACTION",
    items: [
      ["gesture", "Gesture Academy", Hand],
      ["voice", "Voice Academy", Mic],
      ["rooms", "Crew Rooms", Users],
      ["collaboration", "Collaboration", Network],
    ],
  },
  {
    title: "MANAGEMENT",
    items: [
      ["history", "Scene History", History],
      ["models", "My Models", Layers],
      ["settings", "Settings", Settings],
    ],
  },
];

export default function WorkspaceLayout({ children }) {
  const [collapsed, setCollapsed] = useState(false);
  const [search, setSearch] = useState("");
  const [searchOpen, setSearchOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);

  const cursorRef = useRef(null);

  const navigate = useNavigate();

  // CUSTOM MORPHIX ORANGE CURSOR
  useEffect(() => {
    const cursor = cursorRef.current;
    const shell = cursor?.closest(".mxd-shell");

    if (!cursor || !shell) return;

    const handleMove = (event) => {
      cursor.style.transform =
        `translate3d(${event.clientX}px, ${event.clientY}px, 0)`;

      cursor.classList.add("is-visible");

      const target = event.target;

      const interactive =
        target instanceof Element &&
        target.closest(
          "button, a, input, select, textarea, [role='button']"
        );

      cursor.classList.toggle("is-hover", Boolean(interactive));
    };

    const handleLeave = () => {
      cursor.classList.remove("is-visible");
    };

    shell.addEventListener("pointermove", handleMove);
    shell.addEventListener("pointerleave", handleLeave);

    return () => {
      shell.removeEventListener("pointermove", handleMove);
      shell.removeEventListener("pointerleave", handleLeave);
    };
  }, []);

  const results = navigation
    .flatMap((group) => group.items)
    .filter((item) =>
      item[1].toLowerCase().includes(search.toLowerCase())
    );

  return (
    <div className={`mxd-shell ${collapsed ? "mxd-collapsed" : ""}`}>

      {/* CUSTOM ORANGE ARROW CURSOR */}

      <div
        ref={cursorRef}
        className="mxd-custom-cursor"
        aria-hidden="true"
      >
        <svg viewBox="0 0 48 64">
          <path d="M5 3 Q2 1 2 8 L2 53 Q2 60 8 56 L19 46 L29 62 Q32 66 36 63 L43 59 Q47 56 44 51 L34 36 L46 33 Q53 30 46 25 Z" />
        </svg>
      </div>

      {/* SIDEBAR */}

      <aside className="mxd-sidebar">

        <div className="mxd-sidebar-header">

          <Link to="/" className="mxd-brand">
            <div className="mxd-brand-icon">
              <Box size={24} />
            </div>

            {!collapsed && (
              <span>
                Morphi<strong>X</strong>
              </span>
            )}
          </Link>

          <button
            className="mxd-icon-button mxd-collapse-button"
            onClick={() => setCollapsed(!collapsed)}
            aria-label="Toggle sidebar"
          >
            {collapsed ? (
              <PanelLeftOpen size={18} />
            ) : (
              <PanelLeftClose size={18} />
            )}
          </button>

        </div>

        {/* NAVIGATION */}

        <div className="mxd-navigation">

          {navigation.map((group) => (
            <div className="mxd-nav-group" key={group.title}>

              {!collapsed && <small>{group.title}</small>}

              {group.items.map(([id, name, Icon]) => (
                <NavLink
                  key={id}
                  to={`/app/${id}`}
                  title={name}
                  className={({ isActive }) =>
                    `mxd-nav-link ${isActive ? "active" : ""}`
                  }
                >
                  <Icon size={19} />

                  {!collapsed && <span>{name}</span>}
                </NavLink>
              ))}

            </div>
          ))}

        </div>

        {/* SIDEBAR PROMO */}

        {!collapsed && (
          <div className="mxd-sidebar-promo">

            <div className="mxd-promo-orbit" />

            <Sparkles size={22} />

            <h4>Imagine beyond.</h4>

            <p>Your next creation starts here.</p>

            <Link to="/app/creation">
              Start creating <ArrowUpRight size={15} />
            </Link>

          </div>
        )}

        {/* SIDEBAR BOTTOM */}

        <div className="mxd-sidebar-bottom">

          <div className="mxd-online-dot" />

          {!collapsed && (
            <span>Development workspace</span>
          )}

        </div>

      </aside>

      {/* MAIN WORKSPACE */}

      <div className="mxd-workspace">

        {/* TOPBAR */}

        <header className="mxd-topbar">

          <div className="mxd-topbar-title">
            <small>YOUR CREATIVE UNIVERSE</small>
            <strong>MorphiX Workspace</strong>
          </div>

          <div className="mxd-topbar-actions">

            {/* GLOBAL SEARCH */}

            <div className="mxd-search-wrap">

              <div className="mxd-search">

                <Search size={18} />

                <input
                  value={search}
                  placeholder="Search workspace..."
                  onFocus={() => setSearchOpen(true)}
                  onChange={(e) => {
                    setSearch(e.target.value);
                    setSearchOpen(true);
                  }}
                />

                {searchOpen && (
                  <button
                    aria-label="Close search"
                    onClick={() => {
                      setSearchOpen(false);
                      setSearch("");
                    }}
                  >
                    <X size={15} />
                  </button>
                )}

              </div>

              {searchOpen && (
                <div className="mxd-dropdown mxd-search-results">

                  {results.length ? (
                    results.map(([id, name, Icon]) => (
                      <button
                        key={id}
                        onClick={() => {
                          navigate(`/app/${id}`);
                          setSearch("");
                          setSearchOpen(false);
                        }}
                      >
                        <Icon size={17} />
                        {name}
                      </button>
                    ))
                  ) : (
                    <p>No matching modules.</p>
                  )}

                </div>
              )}

            </div>

            {/* NOTIFICATIONS */}

            <div className="mxd-popover-wrap">

              <button
                className="mxd-icon-button"
                aria-label="Notifications"
                onClick={() => {
                  setNotificationsOpen(!notificationsOpen);
                  setProfileOpen(false);
                }}
              >
                <Bell size={21} />
              </button>

              {notificationsOpen && (
                <div className="mxd-dropdown mxd-notifications">
                  <h4>Notifications</h4>
                  <p>No notifications to display.</p>
                </div>
              )}

            </div>

            {/* PROFILE */}

            <div className="mxd-popover-wrap">

              <button
                className="mxd-profile"
                onClick={() => {
                  setProfileOpen(!profileOpen);
                  setNotificationsOpen(false);
                }}
              >
                <div className="mxd-avatar">M</div>

                <div className="mxd-profile-text">
                  <strong>Creator</strong>
                  <small>Workspace</small>
                </div>

                <ChevronDown size={15} />
              </button>

              {profileOpen && (
                <div className="mxd-dropdown mxd-profile-menu">

                  <Link to="/app/settings">
                    <Settings size={17} />
                    Settings
                  </Link>

                  <Link to="/login">
                    <LogOut size={17} />
                    Return to login
                  </Link>

                </div>
              )}

            </div>

          </div>

        </header>

        {/* PAGE CONTENT */}

        <main className="mxd-main">
          {children}
        </main>

      </div>
    </div>
  );
}
