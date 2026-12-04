import { useState, useRef, useId } from "react";

import {
  PenTool,
  Highlighter,
  Eraser,
  Crosshair,
  Palette,
  Settings2,
  Undo2,
  Redo2,
  Trash2,
  Download,
  Upload,
  Eye,
  EyeOff,
  Layers,
  Activity,
  Hand,
  Sparkles,
  ChevronDown,
  Check,
  X,
  RotateCcw,
  Pencil,
  Target,
  Ruler,
  ShieldCheck,
  MousePointer2,
  CircleDot,
  Zap,
  Box,
  AlertCircle,
} from "lucide-react";

import {
  DEFAULT_DRAWING_SETTINGS,
  DRAWING_COLORS,
  DRAWING_TOOLS,
} from "./useAirDrawing";

import "./airDrawing.css";

/* =========================================
   MORPHIX — SPATIAL ANNOTATION STUDIO
========================================= */

const TOOL_ICONS = {
  pen: PenTool,
  highlighter: Highlighter,
  eraser: Eraser,
  laser: Crosshair,
};

const TOOL_COLORS = {
  pen: "#ff6508",
  highlighter: "#eab308",
  eraser: "#ef4444",
  laser: "#ec4899",
};

const STATUS_CONFIG = {
  idle: {
    label: "Ready to draw",
    color: "#94a3b8",
  },

  drawing: {
    label: "Drawing in progress",
    color: "#ff6508",
  },

  pointing: {
    label: "Laser pointer active",
    color: "#ec4899",
  },

  erasing: {
    label: "Erasing annotations",
    color: "#ef4444",
  },

  completed: {
    label: "Annotation completed",
    color: "#10b981",
  },

  cancelled: {
    label: "Drawing cancelled",
    color: "#f59e0b",
  },

  undone: {
    label: "Action undone",
    color: "#3b82f6",
  },

  redone: {
    label: "Action restored",
    color: "#3b82f6",
  },

  cleared: {
    label: "Annotations cleared",
    color: "#94a3b8",
  },

  deleted: {
    label: "Annotation removed",
    color: "#94a3b8",
  },

  imported: {
    label: "Annotations imported",
    color: "#10b981",
  },

  "stroke-limit": {
    label: "Annotation limit reached",
    color: "#ef4444",
  },

  "point-limit": {
    label: "Stroke length limit reached",
    color: "#f59e0b",
  },
};

const BRUSH_PRESETS = [
  {
    name: "Fine",
    thickness: 1,
  },

  {
    name: "Precision",
    thickness: 3,
  },

  {
    name: "Standard",
    thickness: 5,
  },

  {
    name: "Bold",
    thickness: 8,
  },

  {
    name: "Marker",
    thickness: 12,
  },
];

const DEFAULT_DISPLAY_SETTINGS = {
  visible: true,
  showGlow: true,
  showEndpoints: false,
  showLabels: true,
  showCursor: true,
  depthTest: true,
};

const GESTURE_GUIDE = [
  {
    icon: Hand,
    title: "Enable hand tracking",
    description: "Turn on your webcam and enable air drawing.",
  },

  {
    icon: MousePointer2,
    title: "Extend your index finger",
    description: "Point toward the model to start drawing.",
  },

  {
    icon: PenTool,
    title: "Draw in 3D space",
    description: "Move your fingertip to create spatial annotations.",
  },

  {
    icon: Check,
    title: "Complete the annotation",
    description: "Lower your finger to finish the current stroke.",
  },

  {
    icon: X,
    title: "Cancel a stroke",
    description: "Close your hand into a fist to discard the active stroke.",
  },
];

/* =========================================
   REUSABLE PREMIUM SLIDER
========================================= */

function DrawingSlider({
  label,
  value,
  min,
  max,
  step,
  suffix = "",
  decimals = 0,
  onChange,
  disabled = false,
}) {
  const id = useId();

  const safeValue = Number.isFinite(Number(value)) ? Number(value) : min;

  const progress = ((safeValue - min) / (max - min)) * 100;

  return (
    <div className="mxd-slider">
      <label htmlFor={id}>
        <span>{label}</span>

        <strong>
          {safeValue.toFixed(decimals)}
          {suffix}
        </strong>
      </label>

      <input
        id={id}
        type="range"
        min={min}
        max={max}
        step={step}
        value={safeValue}
        disabled={disabled}
        style={{
          "--drawing-progress": `${progress}%`,
        }}
        onChange={(event) => onChange(Number(event.target.value))}
      />
    </div>
  );
}

/* =========================================
   REUSABLE TOGGLE
========================================= */

function DrawingToggle({
  icon: Icon,
  title,
  description,
  checked,
  onChange,
  disabled = false,
}) {
  return (
    <div className="mxd-toggle-row">
      <div className="mxd-toggle-icon">
        <Icon size={18} />
      </div>

      <div className="mxd-toggle-info">
        <strong>{title}</strong>

        <small>{description}</small>
      </div>

      <button
        type="button"
        role="switch"
        aria-label={title}
        aria-checked={Boolean(checked)}
        disabled={disabled}
        className={["mxd-switch", checked ? "checked" : ""].join(" ")}
        onClick={() => onChange(!checked)}
      >
        <span />
      </button>
    </div>
  );
}

/* =========================================
   ANIMATED ACCORDION
========================================= */

function DrawingAccordion({
  icon: Icon,
  title,
  count,
  expanded,
  onToggle,
  children,
}) {
  return (
    <div className={["mxd-accordion", expanded ? "expanded" : ""].join(" ")}>
      <button
        type="button"
        className="mxd-accordion-trigger"
        aria-expanded={expanded}
        onClick={onToggle}
      >
        <span className="mxd-accordion-title">
          <Icon size={17} />

          {title}

          {count !== undefined && (
            <span className="mxd-count-badge">{count}</span>
          )}
        </span>

        <ChevronDown size={17} className="mxd-chevron" />
      </button>

      <div
        className="mxd-accordion-content"
        inert={!expanded ? true : undefined}
      >
        <div className="mxd-accordion-inner">{children}</div>
      </div>
    </div>
  );
}

/* =========================================
   COLOR PALETTE
========================================= */

function ColorPalette({ color, onChange, disabled = false }) {
  const id = useId();

  return (
    <div className="mxd-palette">
      <div className="mxd-color-grid">
        {DRAWING_COLORS.map((item) => (
          <button
            type="button"
            key={item}
            disabled={disabled}
            title={item}
            aria-label={`Select color ${item}`}
            aria-pressed={color.toLowerCase() === item.toLowerCase()}
            className={[
              "mxd-color-button",
              color.toLowerCase() === item.toLowerCase() ? "selected" : "",
            ].join(" ")}
            style={{
              "--swatch-color": item,
            }}
            onClick={() => onChange(item)}
          >
            {color.toLowerCase() === item.toLowerCase() && (
              <Check
                size={16}
                color={item === "#ffffff" ? "#20232d" : "#ffffff"}
              />
            )}
          </button>
        ))}
      </div>

      <div className="mxd-custom-color">
        <label htmlFor={id}>
          <Palette size={16} />
          Custom color
        </label>

        <div className="mxd-color-input">
          <span>{color.toUpperCase()}</span>

          <input
            id={id}
            type="color"
            value={color}
            disabled={disabled}
            onChange={(event) => onChange(event.target.value)}
          />
        </div>
      </div>
    </div>
  );
}

/* =========================================
   BRUSH PREVIEW
========================================= */

function BrushPreview({ settings, enabled, isDrawing, isPointing }) {
  const tool = settings.tool;

  const Icon = TOOL_ICONS[tool] || PenTool;

  const color =
    tool === "laser"
      ? settings.laserColor
      : tool === "eraser"
        ? "#ef4444"
        : settings.color;

  const width =
    tool === "highlighter" ? settings.thickness * 2.5 : settings.thickness;

  const opacity =
    tool === "highlighter"
      ? Math.min(settings.opacity, 0.35)
      : settings.opacity;

  return (
    <div
      className={[
        "mxd-preview",
        enabled ? "enabled" : "",
        isDrawing || isPointing ? "active" : "",
      ].join(" ")}
      style={{
        "--preview-color": color,
      }}
    >
      <div className="mxd-preview-grid" />

      <div className="mxd-preview-glow" />

      <div className="mxd-preview-header">
        <span className="mxd-preview-tag">
          <span
            className={["mxd-live-dot", enabled ? "active" : ""].join(" ")}
          />
          BRUSH PREVIEW
        </span>

        <span className="mxd-preview-tag">
          <Box size={12} />
          SPATIAL INK
        </span>
      </div>

      <div className="mxd-preview-stage">
        {tool === "laser" ? (
          <div className="mxd-laser-demo">
            <div className="mxd-laser-ring ring-one" />

            <div className="mxd-laser-ring ring-two" />

            <div className="mxd-laser-ring ring-three" />

            <div className="mxd-laser-core" />

            <div className="mxd-laser-crosshair">
              <span />
              <span />
            </div>
          </div>
        ) : tool === "eraser" ? (
          <div className="mxd-eraser-demo">
            <svg viewBox="0 0 260 120" aria-hidden="true">
              <path
                d="M15 80 C60 5 100 110 150 35 S220 20 245 60"
                fill="none"
                stroke="#ff6508"
                strokeWidth="5"
                strokeLinecap="round"
                strokeDasharray="8 7"
                opacity="0.35"
              />
            </svg>

            <div
              className="mxd-eraser-radius"
              style={{
                width: Math.min(130, 30 + settings.eraserRadius * 80),

                height: Math.min(130, 30 + settings.eraserRadius * 80),
              }}
            >
              <Eraser size={25} />
            </div>
          </div>
        ) : (
          <svg
            className="mxd-brush-svg"
            viewBox="0 0 280 140"
            aria-hidden="true"
          >
            <path
              d="M20 95 C45 20 80 125 125 65 S190 5 260 70"
              fill="none"
              stroke={color}
              strokeWidth={width + 8}
              strokeLinecap="round"
              opacity="0.1"
            />

            <path
              className="mxd-preview-stroke"
              d="M20 95 C45 20 80 125 125 65 S190 5 260 70"
              fill="none"
              stroke={color}
              strokeWidth={width}
              strokeLinecap="round"
              strokeLinejoin="round"
              opacity={opacity}
            />

            <circle cx="260" cy="70" r={Math.max(3, width / 2)} fill={color} />
          </svg>
        )}

        <div className="mxd-floating-tool">
          <Icon size={20} />
        </div>
      </div>

      <div className="mxd-preview-message">
        <h4>
          {DRAWING_TOOLS.find((item) => item.id === tool)?.name ||
            "Precision Pen"}
        </h4>

        <p>
          {isDrawing
            ? "Live spatial drawing in progress"
            : isPointing
              ? "Laser targeting is active"
              : "Preview of your selected drawing tool"}
        </p>
      </div>

      <div className="mxd-preview-readout">
        <div>
          <span>COLOR</span>

          <strong>
            <i
              style={{
                background: color,
              }}
            />

            {color.toUpperCase()}
          </strong>
        </div>

        <div>
          <span>
            {tool === "laser"
              ? "LASER SIZE"
              : tool === "eraser"
                ? "RADIUS"
                : "THICKNESS"}
          </span>

          <strong>
            {tool === "laser"
              ? settings.laserSize.toFixed(3)
              : tool === "eraser"
                ? settings.eraserRadius.toFixed(2)
                : `${width.toFixed(1)} px`}
          </strong>
        </div>

        <div>
          <span>MODE</span>

          <strong>{settings.surfaceDrawing ? "Surface" : "Spatial"}</strong>
        </div>
      </div>
    </div>
  );
}

/* =========================================
   ANNOTATION LIBRARY ITEM
========================================= */

function AnnotationItem({ stroke, index, selected, onSelect, onDelete }) {
  const Icon = TOOL_ICONS[stroke.tool] || PenTool;

  const length = Number(stroke.length) || 0;

  return (
    <div
      className={["mxd-annotation-item", selected ? "selected" : ""].join(" ")}
      style={{
        "--annotation-color": stroke.color || "#ff6508",
      }}
    >
      <button
        type="button"
        className="mxd-annotation-select"
        disabled={typeof onSelect !== "function"}
        aria-pressed={selected}
        onClick={() => onSelect?.(selected ? null : stroke.id)}
      >
        <div className="mxd-annotation-icon">
          <Icon size={19} />
        </div>

        <div className="mxd-annotation-info">
          <strong>
            {stroke.tool === "highlighter" ? "Highlight" : "Annotation"}{" "}
            {String(index + 1).padStart(2, "0")}
          </strong>

          <small>
            {stroke.points?.length || 0} points
            {" · "}
            {length.toFixed(2)} units
          </small>
        </div>
      </button>

      <span className="mxd-annotation-swatch" title={stroke.color} />

      <button
        type="button"
        className="mxd-delete-annotation"
        aria-label={`Delete annotation ${index + 1}`}
        disabled={typeof onDelete !== "function"}
        onClick={() => onDelete?.(stroke.id)}
      >
        <Trash2 size={15} />
      </button>
    </div>
  );
}

/* =========================================
   MAIN AIR DRAWING CONTROLLER
========================================= */

export default function AirDrawingController({
  enabled = false,
  onToggle,

  settings = DEFAULT_DRAWING_SETTINGS,
  onSettingsChange,

  drawing = {},

  displaySettings = DEFAULT_DISPLAY_SETTINGS,
  onDisplaySettingsChange,

  selectedStrokeId = null,
  onSelectStroke,
}) {
  const [libraryOpen, setLibraryOpen] = useState(true);

  const [settingsOpen, setSettingsOpen] = useState(false);

  const [displayOpen, setDisplayOpen] = useState(false);

  const [guideOpen, setGuideOpen] = useState(false);

  const [confirmClear, setConfirmClear] = useState(false);

  const [importing, setImporting] = useState(false);

  const [notification, setNotification] = useState(null);

  const fileInputRef = useRef(null);

  const config = {
    ...DEFAULT_DRAWING_SETTINGS,
    ...settings,
  };

  const display = {
    ...DEFAULT_DISPLAY_SETTINGS,
    ...displaySettings,
  };

  const {
    strokes = [],
    currentStroke = null,
    status = "idle",
    statistics = {},
    canUndo = false,
    canRedo = false,
    isDrawing = false,
    isPointing = false,
    undo,
    redo,
    clearDrawing,
    deleteStroke,
    cancelStroke,
    finishStroke,
    exportDrawing,
    importDrawing,
  } = drawing;

  const {
    totalStrokes = strokes.length,
    totalPoints = 0,
    totalLength = 0,
    erasedStrokes = 0,
  } = statistics;

  const statusInfo = STATUS_CONFIG[status] || STATUS_CONFIG.idle;

  const canEdit = typeof onSettingsChange === "function";

  const canEditDisplay = typeof onDisplaySettingsChange === "function";

  const activeTool =
    DRAWING_TOOLS.find((tool) => tool.id === config.tool) || DRAWING_TOOLS[0];

  function updateSetting(key, value) {
    onSettingsChange?.({
      ...config,
      [key]: value,
    });
  }

  function updateDisplay(key, value) {
    onDisplaySettingsChange?.({
      ...display,
      [key]: value,
    });
  }

  function restoreDefaults() {
    onSettingsChange?.({
      ...DEFAULT_DRAWING_SETTINGS,
    });
  }

  function handleClear() {
    const cleared = clearDrawing?.();

    if (cleared) {
      onSelectStroke?.(null);

      setNotification({
        type: "success",
        message: "All annotations cleared. Undo is available.",
      });
    }

    setConfirmClear(false);
  }

  function handleDelete(id) {
    const deleted = deleteStroke?.(id);

    if (deleted && selectedStrokeId === id) {
      onSelectStroke?.(null);
    }
  }

  function handleExport() {
    try {
      if (!exportDrawing) return;

      exportDrawing();

      setNotification({
        type: "success",
        message: "Annotation export requested.",
      });
    } catch (error) {
      setNotification({
        type: "error",
        message: error.message || "Unable to export annotations.",
      });
    }
  }

  async function handleImport(event) {
    const file = event.target.files?.[0];

    event.target.value = "";

    if (!file || !importDrawing) {
      return;
    }

    setImporting(true);

    setNotification(null);

    try {
      const result = await importDrawing(file);

      if (result?.success) {
        onSelectStroke?.(null);

        setNotification({
          type: "success",

          message: `${result.count} annotations imported successfully.`,
        });
      } else {
        setNotification({
          type: "error",

          message: result?.error || "Unable to import annotations.",
        });
      }
    } catch (error) {
      setNotification({
        type: "error",

        message: error.message || "Import failed.",
      });
    } finally {
      setImporting(false);
    }
  }

  return (
    <section
      className={[
        "mx-drawing-panel",
        enabled ? "enabled" : "",
        isDrawing ? "drawing" : "",
        isPointing ? "pointing" : "",
      ].join(" ")}
    >
      {/* =====================================
          PREMIUM HEADER
      ===================================== */}

      <header className="mxd-header">
        <div className="mxd-heading">
          <div className="mxd-header-icon">
            <PenTool size={25} />

            <span className="mxd-icon-orbit" />
          </div>

          <div>
            <span className="mxd-eyebrow">CREATIVE INTERACTION</span>

            <h3>Air Drawing Studio</h3>

            <p>Spatial annotations and laser tools</p>
          </div>
        </div>

        <div className="mxd-header-actions">
          <button
            type="button"
            className={["mxd-icon-button", settingsOpen ? "active" : ""].join(
              " ",
            )}
            aria-label="Drawing settings"
            aria-expanded={settingsOpen}
            onClick={() => setSettingsOpen(!settingsOpen)}
          >
            <Settings2 size={18} />
          </button>

          {typeof onToggle === "function" && (
            <button
              type="button"
              className={["mxd-power-button", enabled ? "active" : ""].join(
                " ",
              )}
              aria-pressed={enabled}
              onClick={() => onToggle(!enabled)}
            >
              <PenTool size={15} />

              {enabled ? "ON" : "OFF"}
            </button>
          )}
        </div>
      </header>

      {/* =====================================
          LIVE ENGINE STATUS
      ===================================== */}

      <div className="mxd-status-bar">
        <div
          className="mxd-status"
          role="status"
          style={{
            "--status-color": enabled ? statusInfo.color : "#94a3b8",
          }}
        >
          <span className="mxd-status-dot" />

          {enabled ? statusInfo.label : "Standby"}
        </div>

        <span className="mxd-engine-label">
          <Sparkles size={13} />
          Spatial Drawing Engine
        </span>
      </div>

      {/* =====================================
          INTERACTIVE BRUSH PREVIEW
      ===================================== */}

      <BrushPreview
        settings={config}
        enabled={enabled}
        isDrawing={isDrawing}
        isPointing={isPointing}
      />

      {/* =====================================
          DRAWING TOOL SELECTION
      ===================================== */}

      <div className="mxd-tool-section">
        <div className="mxd-section-heading">
          <Layers size={17} />

          <h4>Drawing Tools</h4>

          <span>4 TOOLS</span>
        </div>

        <div className="mxd-tool-grid">
          {DRAWING_TOOLS.map((tool) => {
            const Icon = TOOL_ICONS[tool.id];

            const selected = config.tool === tool.id;

            return (
              <button
                type="button"
                key={tool.id}
                disabled={!canEdit}
                aria-pressed={selected}
                className={["mxd-tool-card", selected ? "selected" : ""].join(
                  " ",
                )}
                style={{
                  "--tool-color": TOOL_COLORS[tool.id],
                }}
                onClick={() => updateSetting("tool", tool.id)}
              >
                <div className="mxd-tool-icon">
                  <Icon size={23} />
                </div>

                <strong>{tool.name}</strong>

                <small>{tool.description}</small>

                {selected && (
                  <span className="mxd-tool-check">
                    <Check size={11} />
                  </span>
                )}
              </button>
            );
          })}
        </div>

        <div className="mxd-active-tool">
          <CircleDot size={15} />

          <span>
            Active tool: <strong>{activeTool.name}</strong>
          </span>
        </div>
      </div>

      {/* =====================================
          PEN AND HIGHLIGHTER SETTINGS
      ===================================== */}

      {["pen", "highlighter"].includes(config.tool) && (
        <div className="mxd-brush-card">
          <div className="mxd-section-heading">
            <Palette size={17} />

            <h4>Brush Customization</h4>
          </div>

          <ColorPalette
            color={config.color}
            disabled={!canEdit}
            onChange={(color) => updateSetting("color", color)}
          />

          <DrawingSlider
            label="Stroke thickness"
            value={config.thickness}
            min={1}
            max={12}
            step={1}
            suffix=" px"
            disabled={!canEdit}
            onChange={(value) => updateSetting("thickness", value)}
          />

          <div className="mxd-brush-presets">
            {BRUSH_PRESETS.map((preset) => (
              <button
                type="button"
                key={preset.name}
                disabled={!canEdit}
                className={
                  config.thickness === preset.thickness ? "selected" : ""
                }
                onClick={() => updateSetting("thickness", preset.thickness)}
              >
                <span
                  className="mxd-preset-line"
                  style={{
                    height: preset.thickness,

                    background: config.color,
                  }}
                />

                <small>{preset.name}</small>
              </button>
            ))}
          </div>

          <DrawingSlider
            label="Stroke opacity"
            value={Math.round(config.opacity * 100)}
            min={5}
            max={100}
            step={5}
            suffix="%"
            disabled={!canEdit}
            onChange={(value) => updateSetting("opacity", value / 100)}
          />

          {config.tool === "highlighter" && (
            <div className="mxd-tool-notice">
              <Highlighter size={16} />
              Highlighter mode uses wider, translucent strokes with a maximum
              opacity of 35%.
            </div>
          )}
        </div>
      )}

      {/* =====================================
          SPATIAL ERASER SETTINGS
      ===================================== */}

      {config.tool === "eraser" && (
        <div className="mxd-brush-card">
          <div className="mxd-section-heading">
            <Eraser size={17} />

            <h4>Eraser Settings</h4>
          </div>

          <DrawingSlider
            label="Eraser radius"
            value={config.eraserRadius}
            min={0.01}
            max={1}
            step={0.01}
            decimals={2}
            suffix=" units"
            disabled={!canEdit}
            onChange={(value) => updateSetting("eraserRadius", value)}
          />

          <div className="mxd-eraser-presets">
            {[
              {
                name: "Fine",
                value: 0.05,
              },

              {
                name: "Standard",
                value: 0.15,
              },

              {
                name: "Wide",
                value: 0.4,
              },

              {
                name: "Large",
                value: 0.8,
              },
            ].map((preset) => (
              <button
                type="button"
                key={preset.name}
                disabled={!canEdit}
                className={
                  config.eraserRadius === preset.value ? "selected" : ""
                }
                onClick={() => updateSetting("eraserRadius", preset.value)}
              >
                <Eraser size={17} />

                <strong>{preset.name}</strong>

                <small>{preset.value}</small>
              </button>
            ))}
          </div>

          <div className="mxd-tool-notice">
            <AlertCircle size={16} />
            The spatial eraser removes entire touched annotations. Undo restores
            the previous drawing state.
          </div>
        </div>
      )}

      {/* =====================================
          LASER POINTER CUSTOMIZATION
      ===================================== */}

      {config.tool === "laser" && (
        <div className="mxd-brush-card">
          <div className="mxd-section-heading">
            <Crosshair size={17} />

            <h4>Laser Customization</h4>
          </div>

          <ColorPalette
            color={config.laserColor}
            disabled={!canEdit}
            onChange={(color) => updateSetting("laserColor", color)}
          />

          <DrawingSlider
            label="Laser pointer size"
            value={config.laserSize}
            min={0.005}
            max={0.2}
            step={0.005}
            decimals={3}
            suffix=" units"
            disabled={!canEdit}
            onChange={(value) => updateSetting("laserSize", value)}
          />

          <div className="mxd-tool-notice">
            <Target size={16} />
            Laser mode highlights a spatial position without creating permanent
            annotations.
          </div>
        </div>
      )}

      {/* =====================================
          DRAWING HISTORY ACTIONS
      ===================================== */}

      <div className="mxd-history-actions">
        <button
          type="button"
          disabled={!canUndo || isDrawing || typeof undo !== "function"}
          onClick={() => undo?.()}
        >
          <Undo2 size={19} />

          <span>Undo</span>
        </button>

        <button
          type="button"
          disabled={!canRedo || isDrawing || typeof redo !== "function"}
          onClick={() => redo?.()}
        >
          <Redo2 size={19} />

          <span>Redo</span>
        </button>

        <button
          type="button"
          disabled={!canEditDisplay}
          className={!display.visible ? "selected" : ""}
          onClick={() => updateDisplay("visible", !display.visible)}
        >
          {display.visible ? <Eye size={19} /> : <EyeOff size={19} />}

          <span>{display.visible ? "Hide" : "Show"}</span>
        </button>

        <button
          type="button"
          className="danger"
          disabled={!strokes.length || typeof clearDrawing !== "function"}
          onClick={() => setConfirmClear(true)}
        >
          <Trash2 size={19} />

          <span>Clear</span>
        </button>
      </div>

      {/* =====================================
          CLEAR CONFIRMATION
      ===================================== */}

      {confirmClear && (
        <div className="mxd-clear-confirm">
          <AlertCircle size={21} />

          <div>
            <strong>Clear all annotations?</strong>

            <p>
              This removes {strokes.length} completed annotations. You can
              restore them using Undo.
            </p>

            <div className="mxd-confirm-actions">
              <button type="button" onClick={() => setConfirmClear(false)}>
                Cancel
              </button>

              <button type="button" className="danger" onClick={handleClear}>
                Clear all
              </button>
            </div>
          </div>
        </div>
      )}

      {/* =====================================
          ACTIVE STROKE ACTIONS
      ===================================== */}

      {isDrawing && (
        <div className="mxd-live-stroke">
          <div className="mxd-live-stroke-info">
            <div className="mxd-recording-dot" />

            <div>
              <strong>Live annotation</strong>

              <small>
                {currentStroke?.points?.length || 0} points captured
              </small>
            </div>
          </div>

          <div className="mxd-live-stroke-actions">
            <button
              type="button"
              aria-label="Complete current stroke"
              disabled={typeof finishStroke !== "function"}
              onClick={() => finishStroke?.()}
            >
              <Check size={18} />
            </button>

            <button
              type="button"
              aria-label="Cancel current stroke"
              disabled={typeof cancelStroke !== "function"}
              onClick={() => cancelStroke?.()}
            >
              <X size={18} />
            </button>
          </div>
        </div>
      )}

      {/* =====================================
          REAL DRAWING STATISTICS
      ===================================== */}

      <div className="mxd-metrics">
        <div className="mxd-metric">
          <div className="mxd-metric-label">
            <PenTool size={15} />
            Annotations
          </div>

          <strong>{totalStrokes}</strong>

          <small>Completed strokes</small>
        </div>

        <div className="mxd-metric">
          <div className="mxd-metric-label">
            <CircleDot size={15} />
            Spatial points
          </div>

          <strong>{totalPoints.toLocaleString()}</strong>

          <small>Captured coordinates</small>
        </div>

        <div className="mxd-metric">
          <div className="mxd-metric-label">
            <Ruler size={15} />
            Total length
          </div>

          <strong>{Number(totalLength).toFixed(2)}</strong>

          <small>Model units</small>
        </div>

        <div className="mxd-metric">
          <div className="mxd-metric-label">
            <Eraser size={15} />
            Erased strokes
          </div>

          <strong>{erasedStrokes}</strong>

          <small>Session erase count</small>
        </div>
      </div>

      {/* =====================================
          ANNOTATION CAPACITY
      ===================================== */}

      <div className="mxd-capacity">
        <div>
          <span>Annotation capacity</span>

          <strong>
            {strokes.length}
            {" / "}
            {config.maxStrokes}
          </strong>
        </div>

        <div className="mxd-capacity-track">
          <span
            style={{
              width: `${Math.min(
                100,
                (strokes.length / Math.max(1, config.maxStrokes)) * 100,
              )}%`,
            }}
          />
        </div>
      </div>

      {/* =====================================
          ANNOTATION LIBRARY
      ===================================== */}

      <DrawingAccordion
        icon={Layers}
        title="Annotation Library"
        count={strokes.length}
        expanded={libraryOpen}
        onToggle={() => setLibraryOpen(!libraryOpen)}
      >
        <div className="mxd-library">
          {strokes.length ? (
            <>
              <div className="mxd-library-toolbar">
                <span>{strokes.length} saved annotations</span>

                <button
                  type="button"
                  disabled={
                    !selectedStrokeId || typeof onSelectStroke !== "function"
                  }
                  onClick={() => onSelectStroke?.(null)}
                >
                  Deselect
                </button>
              </div>

              <div className="mxd-annotation-list">
                {strokes.map((stroke, index) => (
                  <AnnotationItem
                    key={stroke.id}
                    stroke={stroke}
                    index={index}
                    selected={selectedStrokeId === stroke.id}
                    onSelect={onSelectStroke}
                    onDelete={
                      !isDrawing && typeof deleteStroke === "function"
                        ? handleDelete
                        : undefined
                    }
                  />
                ))}
              </div>
            </>
          ) : (
            <div className="mxd-empty-state">
              <div className="mxd-empty-icon">
                <PenTool size={28} />

                <Sparkles size={15} />
              </div>

              <strong>Your canvas is empty</strong>

              <p>Draw your first spatial annotation using your index finger.</p>
            </div>
          )}
        </div>
      </DrawingAccordion>

      {/* =====================================
          DRAWING ENGINE SETTINGS
      ===================================== */}

      <DrawingAccordion
        icon={Settings2}
        title="Advanced Drawing Settings"
        expanded={settingsOpen}
        onToggle={() => setSettingsOpen(!settingsOpen)}
      >
        <div className="mxd-settings">
          <DrawingToggle
            icon={Box}
            title="Surface drawing"
            description="Project fingertip strokes onto model surfaces"
            checked={config.surfaceDrawing}
            disabled={!canEdit}
            onChange={(value) => updateSetting("surfaceDrawing", value)}
          />

          <DrawingToggle
            icon={Layers}
            title="Free-space drawing"
            description="Allow drawing on a camera-facing plane"
            checked={config.drawOnEmptySpace}
            disabled={!canEdit}
            onChange={(value) => updateSetting("drawOnEmptySpace", value)}
          />

          {!config.surfaceDrawing && !config.drawOnEmptySpace && (
            <div className="mxd-tool-notice">
              <AlertCircle size={16} />
              Enable at least one drawing surface to use spatial tools.
            </div>
          )}

          <DrawingSlider
            label="Stroke smoothing"
            value={config.smoothing}
            min={0}
            max={0.95}
            step={0.05}
            decimals={2}
            disabled={!canEdit}
            onChange={(value) => updateSetting("smoothing", value)}
          />

          <DrawingSlider
            label="Minimum point spacing"
            value={config.minPointDistance}
            min={0.001}
            max={0.1}
            step={0.001}
            decimals={3}
            suffix=" units"
            disabled={!canEdit}
            onChange={(value) => updateSetting("minPointDistance", value)}
          />

          <DrawingSlider
            label="Maximum annotations"
            value={config.maxStrokes}
            min={25}
            max={200}
            step={25}
            disabled={!canEdit}
            onChange={(value) => updateSetting("maxStrokes", value)}
          />

          <DrawingSlider
            label="Maximum points per stroke"
            value={config.maxPointsPerStroke}
            min={500}
            max={3000}
            step={500}
            disabled={!canEdit}
            onChange={(value) => updateSetting("maxPointsPerStroke", value)}
          />

          <button
            type="button"
            className="mxd-reset-button"
            disabled={!canEdit}
            onClick={restoreDefaults}
          >
            <RotateCcw size={15} />
            Restore drawing defaults
          </button>
        </div>
      </DrawingAccordion>

      {/* =====================================
          RENDERING AND VISIBILITY SETTINGS
      ===================================== */}

      <DrawingAccordion
        icon={Eye}
        title="Rendering & Visibility"
        expanded={displayOpen}
        onToggle={() => setDisplayOpen(!displayOpen)}
      >
        <div className="mxd-settings">
          <DrawingToggle
            icon={Eye}
            title="Show annotations"
            description="Display saved annotations in the 3D viewport"
            checked={display.visible}
            disabled={!canEditDisplay}
            onChange={(value) => updateDisplay("visible", value)}
          />

          <DrawingToggle
            icon={Sparkles}
            title="Stroke glow"
            description="Add a soft glow around pen strokes"
            checked={display.showGlow}
            disabled={!canEditDisplay}
            onChange={(value) => updateDisplay("showGlow", value)}
          />

          <DrawingToggle
            icon={CircleDot}
            title="Stroke endpoints"
            description="Display start and end markers"
            checked={display.showEndpoints}
            disabled={!canEditDisplay}
            onChange={(value) => updateDisplay("showEndpoints", value)}
          />

          <DrawingToggle
            icon={Target}
            title="Laser labels"
            description="Show the laser pointer status label"
            checked={display.showLabels}
            disabled={!canEditDisplay}
            onChange={(value) => updateDisplay("showLabels", value)}
          />

          <DrawingToggle
            icon={MousePointer2}
            title="Drawing cursor"
            description="Display animated fingertip feedback"
            checked={display.showCursor}
            disabled={!canEditDisplay}
            onChange={(value) => updateDisplay("showCursor", value)}
          />

          <DrawingToggle
            icon={Layers}
            title="Depth testing"
            description="Hide annotation geometry behind model surfaces"
            checked={display.depthTest}
            disabled={!canEditDisplay}
            onChange={(value) => updateDisplay("depthTest", value)}
          />

          <button
            type="button"
            className="mxd-reset-button"
            disabled={!canEditDisplay}
            onClick={() =>
              onDisplaySettingsChange?.({
                ...DEFAULT_DISPLAY_SETTINGS,
              })
            }
          >
            <RotateCcw size={15} />
            Restore rendering defaults
          </button>
        </div>
      </DrawingAccordion>

      {/* =====================================
          IMPORT AND EXPORT
      ===================================== */}

      <div className="mxd-transfer-card">
        <div className="mxd-section-heading">
          <Download size={17} />

          <h4>Annotation Transfer</h4>

          <span>JSON</span>
        </div>

        <p>
          Save and restore your spatial annotations independently of the
          original 3D model.
        </p>

        <input
          ref={fileInputRef}
          type="file"
          accept=".json,application/json"
          hidden
          onChange={handleImport}
        />

        <div className="mxd-transfer-grid">
          <button
            type="button"
            className="mxd-export-button"
            disabled={!strokes.length || typeof exportDrawing !== "function"}
            onClick={handleExport}
          >
            <Download size={20} />

            <span>
              <strong>Export</strong>

              <small>Save annotations</small>
            </span>
          </button>

          <button
            type="button"
            className="mxd-import-button"
            disabled={
              importing || isDrawing || typeof importDrawing !== "function"
            }
            onClick={() => fileInputRef.current?.click()}
          >
            <Upload size={20} className={importing ? "mxd-importing" : ""} />

            <span>
              <strong>{importing ? "Importing..." : "Import"}</strong>

              <small>Restore annotations</small>
            </span>
          </button>
        </div>

        <div className="mxd-transfer-note">
          <AlertCircle size={13} />
          Import replaces the current annotation collection. Undo restores the
          previous collection.
        </div>
      </div>

      {/* =====================================
          ACTION NOTIFICATION
      ===================================== */}

      {notification && (
        <div
          role="status"
          className={["mxd-notification", notification.type].join(" ")}
        >
          {notification.type === "success" ? (
            <Check size={19} />
          ) : (
            <AlertCircle size={19} />
          )}

          <span>{notification.message}</span>

          <button
            type="button"
            aria-label="Dismiss notification"
            onClick={() => setNotification(null)}
          >
            <X size={16} />
          </button>
        </div>
      )}

      {/* =====================================
          GESTURE INTERACTION GUIDE
      ===================================== */}

      <DrawingAccordion
        icon={Hand}
        title="Air Drawing Gesture Guide"
        expanded={guideOpen}
        onToggle={() => setGuideOpen(!guideOpen)}
      >
        <div className="mxd-guide">
          {GESTURE_GUIDE.map((item, index) => {
            const Icon = item.icon;

            return (
              <div className="mxd-guide-step" key={item.title}>
                <span className="mxd-guide-number">
                  {String(index + 1).padStart(2, "0")}
                </span>

                <div className="mxd-guide-icon">
                  <Icon size={22} />
                </div>

                <div className="mxd-guide-info">
                  <strong>{item.title}</strong>

                  <p>{item.description}</p>
                </div>
              </div>
            );
          })}

          <div className="mxd-guide-tip">
            <Zap size={18} />

            <div>
              <strong>Precision drawing tip</strong>

              <p>
                Use a smaller brush and higher smoothing for detailed
                annotations. Keep your hand within the webcam tracking area.
              </p>
            </div>
          </div>
        </div>
      </DrawingAccordion>

      {/* =====================================
          FOOTER
      ===================================== */}

      <footer className="mxd-footer">
        <span>
          <ShieldCheck size={13} />
          Local annotation processing
        </span>

        <span>MORPHIX CREATIVE ENGINE</span>
      </footer>
    </section>
  );
}

export { DEFAULT_DISPLAY_SETTINGS };
