import { useState, useEffect, useRef, useCallback } from "react";

import {
  Box,
  Layers,
  Hand,
  Mic,
  Move3D,
  Pencil,
  SlidersHorizontal,
  Lightbulb,
  Users,
  History,
  Settings2,
  Maximize,
  Minimize,
  Sun,
  Moon,
  Zap,
  PanelRightClose,
  PanelRightOpen,
  ChevronDown,
  ChevronLeft,
  Download,
  Upload,
  RotateCcw,
  Grid3X3,
  MousePointer2,
  Sparkles,
  CheckCircle2,
  AlertCircle,
  AlertTriangle,
  Info,
  X,
  Menu,
  Monitor,
  Activity,
  Keyboard,
  Eye,
  EyeOff,
  Cpu,
  ArrowUpRight,
  Camera,
  Focus,
  CircleHelp,
} from "lucide-react";

import CinematicBackground from "./CinematicBackground";

import "../styles/studioAnimations.css";
import "./StudioWorkspace.css";

/* =====================================================
   WORKSPACE MODULE CONFIGURATION
===================================================== */

const MODULES = [
  {
    id: "viewer",
    name: "Viewer",
    title: "3D Model Viewer",
    description: "Navigate and inspect your model",
    icon: Box,
  },
  {
    id: "inspection",
    name: "Inspect",
    title: "Model Inspection",
    description: "Explore geometry and topology",
    icon: Layers,
  },
  {
    id: "gesture",
    name: "Gesture",
    title: "Hand Gesture Control",
    description: "Control models using your hands",
    icon: Hand,
  },
  {
    id: "voice",
    name: "Voice",
    title: "Voice Commands",
    description: "Interact using natural speech",
    icon: Mic,
  },
  {
    id: "grab",
    name: "Grab",
    title: "Virtual Manipulation",
    description: "Grab and move model components",
    icon: Move3D,
  },
  {
    id: "drawing",
    name: "Draw",
    title: "Spatial Annotations",
    description: "Draw directly in 3D space",
    icon: Pencil,
  },
  {
    id: "editing",
    name: "Edit",
    title: "Model Editing",
    description: "Transform and customize components",
    icon: SlidersHorizontal,
  },
  {
    id: "lighting",
    name: "Lighting",
    title: "Lighting Studio",
    description: "Create cinematic lighting",
    icon: Lightbulb,
  },
  {
    id: "collaboration",
    name: "Crew",
    title: "Collaboration",
    description: "Work together in shared rooms",
    icon: Users,
  },
  {
    id: "history",
    name: "History",
    title: "Scene History",
    description: "Manage saved scene versions",
    icon: History,
  },
];

const DEFAULT_PREFERENCES = {
  theme: "light",
  performance: false,
  inspectorOpen: true,
  animatedBackground: true,
  backgroundQuality: "balanced",
  showHud: true,
};

const STORAGE_KEY = "morphix-workspace-preferences";

/* =====================================================
   WORKSPACE PREFERENCES
===================================================== */

function loadPreferences() {
  try {
    const stored = JSON.parse(localStorage.getItem(STORAGE_KEY) || "{}");

    return {
      ...DEFAULT_PREFERENCES,
      theme: stored.theme === "dark" ? "dark" : "light",
      performance: stored.performance === true,
      inspectorOpen: stored.inspectorOpen !== false,
      animatedBackground: stored.animatedBackground !== false,
      backgroundQuality: ["low", "balanced", "high"].includes(
        stored.backgroundQuality,
      )
        ? stored.backgroundQuality
        : "balanced",
      showHud: stored.showHud !== false,
    };
  } catch {
    return { ...DEFAULT_PREFERENCES };
  }
}

/* =====================================================
   NOTIFICATION COMPONENT
===================================================== */

function WorkspaceToast({ notification, onClose }) {
  const icons = {
    success: CheckCircle2,
    error: AlertCircle,
    warning: AlertTriangle,
    info: Info,
  };

  const Icon = icons[notification.type] || Info;

  return (
    <div
      className={`mx-toast ${notification.type}`}
      role={notification.type === "error" ? "alert" : "status"}
    >
      <Icon size={20} />

      <div className="mx-toast-content">
        <strong>{notification.title}</strong>
        <p>{notification.message}</p>
      </div>

      <button
        type="button"
        className="mx-toast-close"
        aria-label="Dismiss notification"
        onClick={onClose}
      >
        <X size={16} />
      </button>
    </div>
  );
}

/* =====================================================
   REUSABLE WORKSPACE TOGGLE
===================================================== */

function WorkspaceToggle({
  icon: Icon,
  title,
  description,
  checked,
  onChange,
}) {
  return (
    <div className="mxw-setting-row">
      <div className="mxw-setting-icon">
        <Icon size={18} />
      </div>

      <div className="mxw-setting-description">
        <strong>{title}</strong>
        <small>{description}</small>
      </div>

      <button
        type="button"
        role="switch"
        aria-label={title}
        aria-checked={checked}
        className={`mxw-switch ${checked ? "active" : ""}`}
        onClick={() => onChange(!checked)}
      >
        <span />
      </button>
    </div>
  );
}

/* =====================================================
   SETTINGS DIALOG
===================================================== */

function WorkspaceSettings({
  preferences,
  updatePreference,
  onReset,
  onClose,
}) {
  const dialogRef = useRef(null);

  useEffect(() => {
    const dialog = dialogRef.current;

    dialog?.showModal();

    return () => {
      dialog?.close();
    };
  }, []);

  return (
    <dialog
      ref={dialogRef}
      className="mxw-settings-dialog"
      aria-labelledby="mxw-settings-title"
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      onClick={(event) => {
        if (event.target === event.currentTarget) {
          onClose();
        }
      }}
    >
      <div className="mx-premium-modal mxw-settings-modal">
        <header className="mxw-modal-header">
          <div className="mxw-modal-icon">
            <Settings2 size={23} />
          </div>

          <div>
            <h2 id="mxw-settings-title">Workspace settings</h2>
            <p>Personalize your MorphiX experience.</p>
          </div>

          <button
            type="button"
            className="mxw-icon-button"
            onClick={onClose}
            aria-label="Close settings"
          >
            <X size={20} />
          </button>
        </header>

        <section className="mxw-settings-section">
          <h3>Appearance</h3>

          <div className="mxw-theme-options">
            {["light", "dark"].map((theme) => (
              <button
                key={theme}
                type="button"
                aria-pressed={preferences.theme === theme}
                className={[
                  "mxw-theme-option",
                  theme,
                  preferences.theme === theme ? "selected" : "",
                ].join(" ")}
                onClick={() => updatePreference("theme", theme)}
              >
                <div className="mxw-theme-preview">
                  <span />
                  <span />
                  <span />
                </div>

                {theme === "light" ? <Sun size={16} /> : <Moon size={16} />}

                {theme === "light" ? "Light studio" : "Dark studio"}

                {preferences.theme === theme && <CheckCircle2 size={15} />}
              </button>
            ))}
          </div>
        </section>

        <section className="mxw-settings-section">
          <h3>Visual experience</h3>

          <WorkspaceToggle
            icon={Sparkles}
            title="Animated 3D background"
            description="Floating mechanical objects"
            checked={preferences.animatedBackground}
            onChange={(value) => updatePreference("animatedBackground", value)}
          />

          <WorkspaceToggle
            icon={Zap}
            title="Performance mode"
            description="Reduce background rendering effects"
            checked={preferences.performance}
            onChange={(value) => updatePreference("performance", value)}
          />

          <WorkspaceToggle
            icon={Monitor}
            title="Viewport information"
            description="Show model information overlays"
            checked={preferences.showHud}
            onChange={(value) => updatePreference("showHud", value)}
          />

          <div className="mxw-quality-settings">
            <label htmlFor="mxw-quality">Background rendering quality</label>

            <select
              id="mxw-quality"
              className="mx-premium-input"
              value={preferences.backgroundQuality}
              disabled={preferences.performance}
              onChange={(event) =>
                updatePreference("backgroundQuality", event.target.value)
              }
            >
              <option value="low">Low — Battery friendly</option>

              <option value="balanced">Balanced — Recommended</option>

              <option value="high">High — Maximum detail</option>
            </select>
          </div>
        </section>

        <footer className="mxw-modal-footer">
          <button type="button" className="mx-outline-button" onClick={onReset}>
            <RotateCcw size={15} />
            Restore defaults
          </button>

          <button type="button" className="mx-premium-button" onClick={onClose}>
            <CheckCircle2 size={16} />
            Done
          </button>
        </footer>
      </div>
    </dialog>
  );
}

/* =====================================================
   KEYBOARD SHORTCUTS DIALOG
===================================================== */

function KeyboardShortcuts({ onClose }) {
  const dialogRef = useRef(null);

  const shortcuts = [
    ["Alt + 1", "Model viewer"],
    ["Alt + 2", "Model inspection"],
    ["Alt + 3", "Gesture control"],
    ["Alt + 4", "Voice control"],
    ["Alt + 5", "Virtual grab"],
    ["Alt + 6", "Air drawing"],
    ["Alt + 7", "Model editing"],
    ["Alt + 8", "Lighting studio"],
    ["Alt + 9", "Collaboration"],
    ["Alt + 0", "Scene history"],
    ["Alt + F", "Toggle fullscreen"],
    ["Alt + I", "Toggle inspector"],
    ["Alt + T", "Switch theme"],
    ["Alt + P", "Performance mode"],
    ["Alt + R", "Reset camera"],
  ];

  useEffect(() => {
    dialogRef.current?.showModal();

    return () => {
      dialogRef.current?.close();
    };
  }, []);

  return (
    <dialog
      ref={dialogRef}
      className="mxw-settings-dialog"
      aria-labelledby="mxw-shortcuts-title"
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
    >
      <div className="mx-premium-modal">
        <header className="mxw-modal-header">
          <div className="mxw-modal-icon">
            <Keyboard size={23} />
          </div>

          <div>
            <h2 id="mxw-shortcuts-title">Keyboard shortcuts</h2>
            <p>Navigate your studio faster.</p>
          </div>

          <button
            type="button"
            className="mxw-icon-button"
            aria-label="Close shortcuts"
            onClick={onClose}
          >
            <X size={20} />
          </button>
        </header>

        <div className="mxw-shortcut-list">
          {shortcuts.map(([key, description]) => (
            <div className="mxw-shortcut-row" key={key}>
              <span>{description}</span>
              <kbd>{key}</kbd>
            </div>
          ))}
        </div>

        <button type="button" className="mx-premium-button" onClick={onClose}>
          Close
        </button>
      </div>
    </dialog>
  );
}

/* =====================================================
   EMPTY VIEWPORT
===================================================== */

function EmptyViewport({ preferences, onUpload, onGenerate }) {
  return (
    <div className="mxw-empty-viewport">
      <CinematicBackground
        theme="dark"
        quality={
          preferences.performance ? "low" : preferences.backgroundQuality
        }
        animated={preferences.animatedBackground && !preferences.performance}
        interactive={!preferences.performance}
      />

      <div className="mxw-empty-content">
        <div className="mxw-empty-icon">
          <Box size={38} />
        </div>

        <span className="mxw-empty-eyebrow">MORPHIX CREATIVE STUDIO</span>

        <h1>
          Bring your ideas
          <span> into dimensions.</span>
        </h1>

        <p>
          Generate, inspect and manipulate interactive 3D models in your
          workspace.
        </p>

        <div className="mx-cinematic-actions">
          {onGenerate && (
            <button
              type="button"
              className="mx-cinematic-primary"
              onClick={onGenerate}
            >
              <Sparkles size={18} />
              Generate model
              <ArrowUpRight size={15} />
            </button>
          )}

          {onUpload && (
            <button
              type="button"
              className="mx-cinematic-secondary"
              onClick={onUpload}
            >
              <Upload size={17} />
              Import model
            </button>
          )}
        </div>

        <div className="mxw-supported-formats">
          <span>GLB</span>
          <span>GLTF</span>
        </div>
      </div>
    </div>
  );
}

/* =====================================================
   VIEWPORT INFORMATION OVERLAY
===================================================== */

function ViewportHUD({
  modelName,
  modelInfo,
  gestureActive,
  voiceActive,
  connected,
}) {
  return (
    <div className="mx-viewport-hud">
      <div className="mx-hud-label">
        <Box size={13} />

        {modelName || "Untitled model"}
      </div>

      {Number.isFinite(modelInfo?.triangles) && (
        <div className="mx-hud-label">
          <Layers size={13} />

          {modelInfo.triangles.toLocaleString()}
          {" triangles"}
        </div>
      )}

      {Number.isFinite(modelInfo?.vertices) && (
        <div className="mx-hud-label">
          <Grid3X3 size={13} />

          {modelInfo.vertices.toLocaleString()}
          {" vertices"}
        </div>
      )}

      {gestureActive && (
        <div className="mx-hud-label">
          <span className="mx-live-dot" />
          <Hand size={13} />
          Gesture tracking
        </div>
      )}

      {voiceActive && (
        <div className="mx-hud-label">
          <span className="mx-live-dot" />
          <Mic size={13} />
          Voice active
        </div>
      )}

      {connected && (
        <div className="mx-hud-label">
          <span className="mx-live-dot" />
          <Users size={13} />
          Crew connected
        </div>
      )}
    </div>
  );
}

/* =====================================================
   VIEWPORT TOOLBAR
===================================================== */

function ViewportToolbar({ controls, onAction, fullscreen, onFullscreen }) {
  const tools = [
    {
      id: "select",
      label: "Select",
      icon: MousePointer2,
    },
    {
      id: "rotate",
      label: "Auto rotation",
      icon: RotateCcw,
    },
    {
      id: "wireframe",
      label: "Wireframe",
      icon: Grid3X3,
    },
    {
      id: "reset",
      label: "Reset camera",
      icon: Focus,
    },
    {
      id: "screenshot",
      label: "Capture viewport",
      icon: Camera,
    },
  ];

  return (
    <div className="mx-floating-toolbar">
      {tools.map((tool) => {
        const Icon = tool.icon;

        return (
          <button
            key={tool.id}
            type="button"
            title={tool.label}
            aria-label={tool.label}
            aria-pressed={
              ["rotate", "wireframe", "select"].includes(tool.id)
                ? Boolean(controls[tool.id])
                : undefined
            }
            disabled={!onAction}
            className={[
              "mx-floating-tool",
              controls[tool.id] ? "active" : "",
            ].join(" ")}
            onClick={() => onAction?.(tool.id)}
          >
            <Icon size={19} />
          </button>
        );
      })}

      <span className="mx-toolbar-divider" />

      <button
        type="button"
        className="mx-floating-tool"
        title={fullscreen ? "Exit fullscreen" : "Enter fullscreen"}
        aria-label="Toggle fullscreen"
        onClick={onFullscreen}
      >
        {fullscreen ? <Minimize size={19} /> : <Maximize size={19} />}
      </button>
    </div>
  );
}

/* =====================================================
   MAIN WORKSPACE COMPONENT
===================================================== */

export default function StudioWorkspace({
  projectName = "Untitled project",
  modelName = "",
  modelInfo = null,

  viewport = null,
  panels = {},
  controls = {},

  activeModule: controlledModule,
  onModuleChange,

  gestureActive = false,
  voiceActive = false,
  connected = false,

  loading = false,
  loadingProgress = null,
  loadingMessage = "Preparing your model...",

  onUpload,
  onGenerate,
  onDownload,
  onBack,
  onViewportAction,
  onPreferencesChange,

  children,
}) {
  const workspaceRef = useRef(null);
  const fileInputRef = useRef(null);
  const toastTimers = useRef(new Map());

  const [preferences, setPreferences] = useState(loadPreferences);

  const [internalModule, setInternalModule] = useState("viewer");

  const [fullscreen, setFullscreen] = useState(false);

  const [settingsOpen, setSettingsOpen] = useState(false);

  const [shortcutsOpen, setShortcutsOpen] = useState(false);

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [exportOpen, setExportOpen] = useState(false);

  const [notifications, setNotifications] = useState([]);

  const [dragging, setDragging] = useState(false);

  const [pageVisible, setPageVisible] = useState(() => !document.hidden);

  const activeModule = controlledModule ?? internalModule;

  const selectedModule =
    MODULES.find((module) => module.id === activeModule) || MODULES[0];

  const ModuleIcon = selectedModule.icon;

  const hasViewport = Boolean(viewport);

  const activePanel = panels[selectedModule.id];

  /* ===================================================
     NOTIFICATIONS
  =================================================== */

  const dismissToast = useCallback((id) => {
    clearTimeout(toastTimers.current.get(id));

    toastTimers.current.delete(id);

    setNotifications((previous) => previous.filter((item) => item.id !== id));
  }, []);

  const notify = useCallback(
    (title, message, type = "info") => {
      const id = crypto.randomUUID();

      setNotifications((previous) => [
        ...previous.slice(-4),
        {
          id,
          title,
          message,
          type,
        },
      ]);

      const timer = setTimeout(() => {
        dismissToast(id);
      }, 4500);

      toastTimers.current.set(id, timer);

      return id;
    },
    [dismissToast],
  );

  useEffect(() => {
    const timers = toastTimers.current;

    return () => {
      timers.forEach(clearTimeout);
      timers.clear();
    };
  }, []);

  /* ===================================================
     PERSISTENT PREFERENCES
  =================================================== */

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(preferences));
    } catch {
      // Workspace remains usable without local storage.
    }
  }, [preferences]);

  useEffect(() => {
    onPreferencesChange?.(preferences);
  }, [preferences, onPreferencesChange]);

  const updatePreference = useCallback((key, value) => {
    setPreferences((previous) => ({
      ...previous,
      [key]: value,
    }));
  }, []);

  const toggleTheme = useCallback(() => {
    setPreferences((previous) => ({
      ...previous,
      theme: previous.theme === "dark" ? "light" : "dark",
    }));
  }, []);

  const togglePerformance = useCallback(() => {
    setPreferences((previous) => ({
      ...previous,
      performance: !previous.performance,
    }));
  }, []);

  const toggleInspector = useCallback(() => {
    setPreferences((previous) => ({
      ...previous,
      inspectorOpen: !previous.inspectorOpen,
    }));
  }, []);

  const resetPreferences = () => {
    setPreferences({
      ...DEFAULT_PREFERENCES,
    });

    notify(
      "Preferences restored",
      "Default workspace settings applied.",
      "success",
    );
  };

  /* ===================================================
     MODULE NAVIGATION
  =================================================== */

  const selectModule = useCallback(
    (id) => {
      if (!MODULES.some((module) => module.id === id)) {
        return;
      }

      setInternalModule(id);

      onModuleChange?.(id);

      setPreferences((previous) => ({
        ...previous,
        inspectorOpen: true,
      }));

      setMobileMenuOpen(false);
    },
    [onModuleChange],
  );

  /* ===================================================
     FULLSCREEN MANAGEMENT
  =================================================== */

  const toggleFullscreen = useCallback(async () => {
    try {
      if (document.fullscreenElement === workspaceRef.current) {
        await document.exitFullscreen();
        return;
      }

      if (!workspaceRef.current?.requestFullscreen) {
        notify(
          "Fullscreen unavailable",
          "Your browser does not support this action.",
          "warning",
        );

        return;
      }

      await workspaceRef.current.requestFullscreen();
    } catch (error) {
      notify(
        "Fullscreen unavailable",
        error.message || "Unable to enter fullscreen.",
        "error",
      );
    }
  }, [notify]);

  useEffect(() => {
    const handleFullscreen = () => {
      setFullscreen(document.fullscreenElement === workspaceRef.current);
    };

    document.addEventListener("fullscreenchange", handleFullscreen);

    return () => {
      document.removeEventListener("fullscreenchange", handleFullscreen);
    };
  }, []);

  /* ===================================================
     PAGE VISIBILITY
  =================================================== */

  useEffect(() => {
    const handleVisibility = () => {
      setPageVisible(!document.hidden);
    };

    document.addEventListener("visibilitychange", handleVisibility);

    return () => {
      document.removeEventListener("visibilitychange", handleVisibility);
    };
  }, []);

  /* ===================================================
     KEYBOARD SHORTCUTS
  =================================================== */

  useEffect(() => {
    const handleKeyDown = (event) => {
      const target = event.target;

      if (
        target?.matches?.("input, textarea, select") ||
        target?.isContentEditable ||
        settingsOpen ||
        shortcutsOpen
      ) {
        return;
      }

      if (event.key === "Escape") {
        setExportOpen(false);
        setMobileMenuOpen(false);
      }

      if (!event.altKey || event.ctrlKey || event.metaKey || event.repeat) {
        return;
      }

      const key = event.key.toLowerCase();

      const index = key === "0" ? 9 : Number(key) - 1;

      if (/^[0-9]$/.test(key) && MODULES[index]) {
        event.preventDefault();
        selectModule(MODULES[index].id);
        return;
      }

      switch (key) {
        case "f":
          event.preventDefault();
          toggleFullscreen();
          break;

        case "i":
          event.preventDefault();
          toggleInspector();
          break;

        case "t":
          event.preventDefault();
          toggleTheme();
          break;

        case "p":
          event.preventDefault();
          togglePerformance();
          break;

        case "r":
          if (onViewportAction && hasViewport) {
            event.preventDefault();
            onViewportAction("reset");
          }
          break;

        default:
          break;
      }
    };

    window.addEventListener("keydown", handleKeyDown);

    return () => {
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [
    selectModule,
    toggleFullscreen,
    toggleInspector,
    toggleTheme,
    togglePerformance,
    onViewportAction,
    hasViewport,
    settingsOpen,
    shortcutsOpen,
  ]);

  /* ===================================================
     MODEL IMPORT
  =================================================== */

  const handleFile = async (file) => {
    if (!file || !onUpload) return;

    const extension = file.name.split(".").pop().toLowerCase();

    if (!["glb", "gltf"].includes(extension)) {
      notify(
        "Unsupported format",
        "Choose a GLB or self-contained GLTF model.",
        "error",
      );

      return;
    }

    if (file.size > 100 * 1024 * 1024) {
      notify(
        "Model too large",
        "Choose a model smaller than 100 MB.",
        "warning",
      );

      return;
    }

    try {
      const result = await onUpload(file);

      if (result === false) {
        throw new Error("Model import was rejected.");
      }

      notify("Import requested", file.name, "info");
    } catch (error) {
      notify(
        "Import failed",
        error.message || "Unable to import model.",
        "error",
      );
    }
  };

  const openFilePicker = () => {
    fileInputRef.current?.click();
  };

  const handleDrop = (event) => {
    event.preventDefault();

    setDragging(false);

    handleFile(event.dataTransfer.files?.[0]);
  };

  /* ===================================================
     MODEL EXPORT
  =================================================== */

  const handleExport = async (format) => {
    setExportOpen(false);

    if (!onDownload || !hasViewport) return;

    try {
      const result = await onDownload(format);

      if (result === false) {
        throw new Error("Export was rejected.");
      }

      notify(
        "Export requested",
        `Preparing ${format.toUpperCase()} output.`,
        "info",
      );
    } catch (error) {
      notify(
        "Export failed",
        error.message || "Unable to export model.",
        "error",
      );
    }
  };

  /* ===================================================
     VIEWPORT ACTIONS
  =================================================== */

  const handleViewportAction = async (action) => {
    if (!onViewportAction) return;

    try {
      const result = await onViewportAction(action);

      if (result === false) {
        notify(
          "Action unavailable",
          "This action could not be completed.",
          "warning",
        );
      }
    } catch (error) {
      notify(
        "Viewport error",
        error.message || "Unable to perform action.",
        "error",
      );
    }
  };

  const progressKnown = Number.isFinite(loadingProgress);

  const progress = progressKnown
    ? Math.min(100, Math.max(0, loadingProgress))
    : null;

  /* ===================================================
     WORKSPACE RENDER
  =================================================== */

  return (
    <div
      ref={workspaceRef}
      data-theme={preferences.theme}
      data-paused={!pageVisible}
      className={[
        "mx-studio-shell",
        "mx-workspace",
        preferences.performance ? "mx-performance-mode" : "",
        fullscreen ? "mxw-fullscreen" : "",
      ].join(" ")}
    >
      <input
        ref={fileInputRef}
        type="file"
        accept=".glb,.gltf"
        hidden
        onChange={(event) => {
          handleFile(event.target.files?.[0]);
          event.target.value = "";
        }}
      />

      {/* =============================================
          TOP NAVIGATION
      ============================================= */}

      <header className="mx-studio-header">
        <div className="mxw-header-left">
          {onBack && (
            <button
              type="button"
              className="mxw-icon-button"
              aria-label="Return to dashboard"
              title="Return to dashboard"
              onClick={onBack}
            >
              <ChevronLeft size={21} />
            </button>
          )}

          <button
            type="button"
            className="mxw-icon-button mxw-mobile-menu"
            aria-label="Toggle module navigation"
            aria-expanded={mobileMenuOpen}
            onClick={() => setMobileMenuOpen((previous) => !previous)}
          >
            <Menu size={21} />
          </button>

          <div className="mx-studio-brand">
            <div className="mx-brand-icon">
              <Box size={24} strokeWidth={2.2} />
            </div>

            <div className="mxw-brand-text">
              <strong>
                Morphi<span>X</span>
              </strong>

              <small>CREATIVE STUDIO</small>
            </div>
          </div>

          <div className="mxw-header-divider" />

          <div className="mxw-project-name">
            <span>Workspace</span>
            <strong>{projectName}</strong>
          </div>
        </div>

        <div className="mxw-header-actions">
          {connected && (
            <div className="mxw-connection-status">
              <span className="mx-live-dot" />
              Crew connected
            </div>
          )}

          <button
            type="button"
            title="Performance mode"
            aria-label="Toggle performance mode"
            aria-pressed={preferences.performance}
            className={[
              "mxw-icon-button",
              preferences.performance ? "active" : "",
            ].join(" ")}
            onClick={togglePerformance}
          >
            <Zap size={19} />
          </button>

          <button
            type="button"
            title="Switch theme"
            aria-label="Switch workspace theme"
            className="mxw-icon-button"
            onClick={toggleTheme}
          >
            {preferences.theme === "dark" ? (
              <Sun size={19} />
            ) : (
              <Moon size={19} />
            )}
          </button>

          <button
            type="button"
            className="mxw-icon-button"
            aria-label="Workspace settings"
            title="Workspace settings"
            onClick={() => setSettingsOpen(true)}
          >
            <Settings2 size={19} />
          </button>

          {onUpload && (
            <button
              type="button"
              className="mx-outline-button mxw-import-button"
              onClick={openFilePicker}
              disabled={loading}
            >
              <Upload size={16} />
              Import
            </button>
          )}

          {onDownload && (
            <div className="mxw-export-wrapper">
              <button
                type="button"
                className="mx-premium-button"
                disabled={!hasViewport || loading}
                aria-expanded={exportOpen}
                onClick={() => setExportOpen((previous) => !previous)}
              >
                <Download size={16} />
                Export
                <ChevronDown size={14} />
              </button>

              {exportOpen && (
                <>
                  <button
                    type="button"
                    className="mxw-dropdown-backdrop"
                    aria-label="Close export menu"
                    onClick={() => setExportOpen(false)}
                  />

                  <div className="mxw-export-menu">
                    {[
                      ["glb", "Binary glTF"],
                      ["obj", "Wavefront OBJ"],
                      ["stl", "Stereolithography"],
                    ].map(([format, label]) => (
                      <button
                        key={format}
                        type="button"
                        onClick={() => handleExport(format)}
                      >
                        <Box size={17} />

                        <span>
                          <strong>{format.toUpperCase()}</strong>

                          <small>{label}</small>
                        </span>

                        <Download size={14} />
                      </button>
                    ))}
                  </div>
                </>
              )}
            </div>
          )}
        </div>
      </header>

      {/* =============================================
          MAIN WORKSPACE
      ============================================= */}

      <div
        className={[
          "mx-studio-layout",
          preferences.inspectorOpen ? "" : "mxw-inspector-collapsed",
        ].join(" ")}
      >
        {/* Navigation rail */}

        <nav
          aria-label="Studio modules"
          className={[
            "mx-studio-rail",
            mobileMenuOpen ? "mxw-mobile-open" : "",
          ].join(" ")}
        >
          {MODULES.map((module) => {
            const Icon = module.icon;

            return (
              <button
                key={module.id}
                type="button"
                title={module.title}
                aria-label={module.title}
                aria-pressed={activeModule === module.id}
                className={[
                  "mx-rail-button",
                  activeModule === module.id ? "active" : "",
                ].join(" ")}
                onClick={() => selectModule(module.id)}
              >
                <Icon size={21} />

                <small>{module.name}</small>
              </button>
            );
          })}

          <div className="mx-rail-divider" />

          <button
            type="button"
            className="mx-rail-button"
            aria-label="Keyboard shortcuts"
            onClick={() => setShortcutsOpen(true)}
          >
            <Keyboard size={20} />
            <small>Keys</small>
          </button>

          <button
            type="button"
            className="mx-rail-button"
            aria-label="Workspace settings"
            onClick={() => setSettingsOpen(true)}
          >
            <Settings2 size={20} />
            <small>Settings</small>
          </button>
        </nav>

        {/* ===========================================
            CENTRAL WORKSPACE
        =========================================== */}

        <main className="mx-studio-main">
          <div className="mxw-workspace-heading">
            <div className="mxw-heading-content">
              <div className="mxw-heading-icon">
                <ModuleIcon size={23} />
              </div>

              <div>
                <h1>{selectedModule.title}</h1>

                <p>{selectedModule.description}</p>
              </div>
            </div>

            <div className="mxw-heading-actions">
              <button
                type="button"
                className="mxw-icon-button"
                aria-label="Toggle viewport information"
                aria-pressed={preferences.showHud}
                title="Viewport information"
                onClick={() =>
                  updatePreference("showHud", !preferences.showHud)
                }
              >
                {preferences.showHud ? <Eye size={19} /> : <EyeOff size={19} />}
              </button>

              <button
                type="button"
                className="mxw-icon-button"
                aria-label="Toggle inspector"
                aria-expanded={preferences.inspectorOpen}
                title="Toggle inspector"
                onClick={toggleInspector}
              >
                {preferences.inspectorOpen ? (
                  <PanelRightClose size={19} />
                ) : (
                  <PanelRightOpen size={19} />
                )}
              </button>
            </div>
          </div>

          {/* =========================================
              ACTUAL 3D VIEWPORT
          ========================================= */}

          <section
            aria-label="3D model viewport"
            className={[
              "mx-cinematic-viewport",
              "mxw-model-viewport",
              dragging ? "mxw-dragging" : "",
            ].join(" ")}
            onDragOver={(event) => {
              if (!onUpload) return;

              event.preventDefault();
              setDragging(true);
            }}
            onDragLeave={(event) => {
              if (!event.currentTarget.contains(event.relatedTarget)) {
                setDragging(false);
              }
            }}
            onDrop={onUpload ? handleDrop : undefined}
          >
            <div className="mx-viewport-corner top-left" />
            <div className="mx-viewport-corner top-right" />
            <div className="mx-viewport-corner bottom-left" />
            <div className="mx-viewport-corner bottom-right" />

            {hasViewport ? (
              <div className="mxw-viewport-content">{viewport}</div>
            ) : (
              <EmptyViewport
                preferences={preferences}
                onUpload={onUpload ? openFilePicker : undefined}
                onGenerate={onGenerate}
              />
            )}

            {hasViewport && preferences.showHud && (
              <ViewportHUD
                modelName={modelName}
                modelInfo={modelInfo}
                gestureActive={gestureActive}
                voiceActive={voiceActive}
                connected={connected}
              />
            )}

            {hasViewport && !loading && (
              <ViewportToolbar
                controls={controls}
                onAction={onViewportAction ? handleViewportAction : undefined}
                fullscreen={fullscreen}
                onFullscreen={toggleFullscreen}
              />
            )}

            {loading && (
              <div
                className="mx-loading-overlay"
                role="status"
                aria-live="polite"
              >
                <div className="mx-loader-core">
                  <Box />
                </div>

                <strong>Preparing your model</strong>

                <p>{loadingMessage}</p>

                <div
                  className="mx-progress-track"
                  role="progressbar"
                  aria-label="Model loading progress"
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-valuenow={progressKnown ? progress : undefined}
                >
                  {progressKnown ? (
                    <div
                      className="mx-progress-fill"
                      style={{
                        width: `${progress}%`,
                      }}
                    />
                  ) : (
                    <div className="mx-progress-indeterminate" />
                  )}
                </div>

                {progressKnown && <span>{Math.round(progress)}%</span>}
              </div>
            )}

            {dragging && (
              <div className="mxw-drop-overlay">
                <div className="mxw-drop-icon">
                  <Upload size={38} />
                </div>

                <strong>Drop your model here</strong>

                <span>GLB or self-contained GLTF</span>
              </div>
            )}
          </section>

          {/* =========================================
              MODEL INFORMATION STRIP
          ========================================= */}

          <div className="mxw-information-strip">
            <div className="mxw-information-item">
              <Box size={18} />

              <div>
                <small>Model</small>
                <strong>{modelName || "No model loaded"}</strong>
              </div>
            </div>

            <div className="mxw-information-item">
              <Layers size={18} />

              <div>
                <small>Meshes</small>

                <strong>
                  {Number.isFinite(modelInfo?.meshes)
                    ? modelInfo.meshes.toLocaleString()
                    : "—"}
                </strong>
              </div>
            </div>

            <div className="mxw-information-item">
              <Grid3X3 size={18} />

              <div>
                <small>Triangles</small>

                <strong>
                  {Number.isFinite(modelInfo?.triangles)
                    ? modelInfo.triangles.toLocaleString()
                    : "—"}
                </strong>
              </div>
            </div>

            <div className="mxw-information-item">
              <Cpu size={18} />

              <div>
                <small>Background quality</small>

                <strong>
                  {preferences.performance
                    ? "Performance"
                    : preferences.backgroundQuality}
                </strong>
              </div>
            </div>
          </div>

          {/* =========================================
              OPTIONAL EXTRA WORKSPACE CONTENT
          ========================================= */}

          {children && <div className="mxw-extra-content">{children}</div>}
        </main>

        {/* ===========================================
            RIGHT INSPECTOR
        =========================================== */}

        <aside
          className="mx-studio-inspector"
          hidden={!preferences.inspectorOpen}
          aria-label="Module inspector"
        >
          <div className="mxw-inspector-header">
            <div className="mxw-inspector-heading">
              <div className="mxw-inspector-icon">
                <ModuleIcon size={19} />
              </div>

              <div>
                <strong>{selectedModule.title}</strong>
                <small>Workspace controls</small>
              </div>
            </div>

            <button
              type="button"
              className="mxw-icon-button"
              aria-label="Close inspector"
              onClick={toggleInspector}
            >
              <PanelRightClose size={18} />
            </button>
          </div>

          {/* Keep module controllers mounted so
              switching tabs does not reset state. */}

          {MODULES.map((module) => (
            <div
              key={module.id}
              hidden={module.id !== activeModule}
              className={
                module.id === activeModule
                  ? "mxw-module-panel mx-module-enter"
                  : "mxw-module-panel"
              }
            >
              {panels[module.id]}
            </div>
          ))}

          {!activePanel && (
            <div className="mxw-module-empty mx-glass-panel">
              <div className="mxw-module-empty-icon">
                <ModuleIcon size={32} />
              </div>

              <h3>{selectedModule.title}</h3>

              <p>This module has not been connected to the workspace yet.</p>
            </div>
          )}
        </aside>
      </div>

      {/* =============================================
          WORKSPACE STATUS BAR
      ============================================= */}

      <footer className="mxw-status-bar">
        <div className="mxw-status-left">
          <span className="mxw-status-item">
            <Activity size={13} />

            {loading
              ? "Loading model"
              : hasViewport
                ? "Viewport mounted"
                : "Awaiting model"}
          </span>

          <span className="mxw-status-separator" />

          <span className="mxw-status-item">
            <Hand size={13} />

            {gestureActive ? "Gesture active" : "Gesture off"}
          </span>

          <span className="mxw-status-item">
            <Mic size={13} />

            {voiceActive ? "Voice active" : "Voice off"}
          </span>
        </div>

        <div className="mxw-status-right">
          <button type="button" onClick={() => setShortcutsOpen(true)}>
            <Keyboard size={14} />
            Shortcuts
          </button>

          <button type="button" onClick={() => setSettingsOpen(true)}>
            <CircleHelp size={14} />
            Workspace
          </button>

          <button type="button" onClick={toggleFullscreen}>
            {fullscreen ? <Minimize size={14} /> : <Maximize size={14} />}

            {fullscreen ? "Exit fullscreen" : "Fullscreen"}
          </button>
        </div>
      </footer>

      {/* =============================================
          MODALS
      ============================================= */}

      {settingsOpen && (
        <WorkspaceSettings
          preferences={preferences}
          updatePreference={updatePreference}
          onReset={resetPreferences}
          onClose={() => setSettingsOpen(false)}
        />
      )}

      {shortcutsOpen && (
        <KeyboardShortcuts onClose={() => setShortcutsOpen(false)} />
      )}

      {/* =============================================
          NOTIFICATIONS
      ============================================= */}

      <div className="mx-toast-container">
        {notifications.map((notification) => (
          <WorkspaceToast
            key={notification.id}
            notification={notification}
            onClose={() => dismissToast(notification.id)}
          />
        ))}
      </div>
    </div>
  );
}
