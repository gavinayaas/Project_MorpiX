import { useState, useRef, useId } from "react";

import {
  Sun,
  Moon,
  Sunset,
  Camera,
  Film,
  Zap,
  Box,
  Focus,
  Sparkles,
  Lightbulb,
  Power,
  ChevronDown,
  RotateCcw,
  Undo2,
  Redo2,
  Download,
  Upload,
  Settings2,
  Globe,
  Palette,
  Layers,
  Activity,
  Eye,
  Move3D,
  SlidersHorizontal,
  Check,
  Plus,
  Trash2,
  X,
  Save,
  AlertCircle,
  CheckCircle2,
  Monitor,
  Aperture,
  Orbit,
} from "lucide-react";

import {
  LIGHTING_PRESETS,
  LIGHT_TYPES,
  ENVIRONMENT_PRESETS,
  SHADOW_QUALITY_OPTIONS,
  TONE_MAPPING_OPTIONS,
  BACKGROUND_COLORS,
} from "./useStudioLighting";

import "./studioLighting.css";

/* =========================================
   MORPHIX — PREMIUM LIGHTING CONTROLLER
========================================= */

const PRESET_ICONS = {
  studio: Lightbulb,
  film: Film,
  sunset: Sunset,
  moon: Moon,
  sun: Sun,
  camera: Camera,
  zap: Zap,
  box: Box,
  focus: Focus,
  sparkles: Sparkles,
};

const AXES = [
  { name: "X", color: "#ef4444" },
  { name: "Y", color: "#10b981" },
  { name: "Z", color: "#3b82f6" },
];

const PERFORMANCE_PROFILES = [
  {
    id: "performance",
    name: "Performance",
    description: "Lightweight rendering",
    icon: Zap,
  },
  {
    id: "balanced",
    name: "Balanced",
    description: "Everyday workspace",
    icon: Activity,
  },
  {
    id: "quality",
    name: "Quality",
    description: "Detailed presentation",
    icon: Camera,
  },
  {
    id: "ultra",
    name: "Ultra",
    description: "Maximum shadow resolution",
    icon: Sparkles,
  },
];

/* =========================================
   REUSABLE ACCORDION
========================================= */

function Accordion({
  title,
  icon: Icon,
  children,
  defaultOpen = false,
  badge,
}) {
  const [expanded, setExpanded] = useState(defaultOpen);

  const id = useId();

  return (
    <section className={`mxl-accordion ${expanded ? "expanded" : ""}`}>
      <button
        type="button"
        className="mxl-accordion-trigger"
        aria-expanded={expanded}
        aria-controls={id}
        onClick={() => setExpanded((value) => !value)}
      >
        <span className="mxl-accordion-title">
          {Icon && <Icon size={17} />}

          <strong>{title}</strong>

          {badge !== undefined && <span className="mxl-count">{badge}</span>}
        </span>

        <ChevronDown size={16} className="mxl-chevron" />
      </button>

      <div
        id={id}
        className="mxl-accordion-content"
        inert={!expanded ? true : undefined}
      >
        <div className="mxl-accordion-inner">
          <div className="mxl-accordion-body">{children}</div>
        </div>
      </div>
    </section>
  );
}

/* =========================================
   PREMIUM TOGGLE
========================================= */

function Toggle({
  label,
  description,
  icon: Icon,
  checked,
  onChange,
  disabled = false,
}) {
  return (
    <div className="mxl-toggle-row">
      {Icon && (
        <span className="mxl-toggle-icon">
          <Icon size={16} />
        </span>
      )}

      <div className="mxl-toggle-info">
        <strong>{label}</strong>

        {description && <small>{description}</small>}
      </div>

      <button
        type="button"
        role="switch"
        aria-label={label}
        aria-checked={Boolean(checked)}
        disabled={disabled}
        className={`mxl-switch ${checked ? "checked" : ""}`}
        onClick={() => onChange(!checked)}
      >
        <span />
      </button>
    </div>
  );
}

/* =========================================
   ANIMATED RANGE SLIDER
========================================= */

function Slider({
  label,
  value,
  min = 0,
  max = 5,
  step = 0.1,
  unit = "",
  decimals = 2,
  disabled = false,
  onChange,
}) {
  const id = useId();

  const number = Number(value) || 0;

  const progress = Math.max(
    0,
    Math.min(100, ((number - min) / (max - min)) * 100),
  );

  return (
    <div className="mxl-slider">
      <label htmlFor={id}>
        <span>{label}</span>

        <strong>
          {number.toFixed(decimals)}
          {unit}
        </strong>
      </label>

      <input
        id={id}
        type="range"
        min={min}
        max={max}
        step={step}
        value={number}
        disabled={disabled}
        style={{
          "--lighting-progress": `${progress}%`,
        }}
        onChange={(event) => onChange(Number(event.target.value))}
      />

      <div className="mxl-slider-limits">
        <span>
          {min}
          {unit}
        </span>
        <span>
          {max}
          {unit}
        </span>
      </div>
    </div>
  );
}

/* =========================================
   COLOR PICKER
========================================= */

function ColorPicker({ label, value, onChange, disabled = false }) {
  return (
    <label className="mxl-color-picker">
      <span>{label}</span>

      <div className="mxl-color-value">
        <strong>{value?.toUpperCase()}</strong>

        <input
          type="color"
          aria-label={label}
          value={value || "#ffffff"}
          disabled={disabled}
          onChange={(event) => onChange(event.target.value)}
        />
      </div>
    </label>
  );
}

/* =========================================
   XYZ LIGHT POSITION
========================================= */

function PositionControls({ position, onChange, disabled }) {
  return (
    <div className="mxl-position-controls">
      <div className="mxl-subheading">
        <Move3D size={15} />
        <strong>Light Position</strong>
      </div>

      <div className="mxl-axis-grid">
        {AXES.map((axis, index) => (
          <label
            key={axis.name}
            className="mxl-axis-field"
            style={{
              "--axis-color": axis.color,
            }}
          >
            <span>{axis.name}</span>

            <input
              type="number"
              aria-label={`${axis.name} position`}
              min={-100}
              max={100}
              step={0.1}
              value={position?.[index] ?? 0}
              disabled={disabled}
              onChange={(event) => {
                if (event.target.value === "") return;

                const number = Number(event.target.value);

                if (Number.isFinite(number)) {
                  onChange(axis.name.toLowerCase(), number);
                }
              }}
            />
          </label>
        ))}
      </div>
    </div>
  );
}

/* =========================================
   INDIVIDUAL LIGHT CARD
========================================= */

function LightCard({ light, engine }) {
  const [expanded, setExpanded] = useState(false);

  const { settings } = engine;

  const id = light.id;

  const active = settings[`${id}Enabled`];

  const intensity = settings[`${id}Intensity`];

  const hasPosition = ["key", "fill", "rim", "point"].includes(id);

  const maxIntensity =
    id === "point" ? 100 : ["ambient", "hemisphere"].includes(id) ? 5 : 20;

  const disabled = !settings.enabled || !active;

  return (
    <article
      className={`mxl-light-card ${
        active ? "active" : ""
      } ${expanded ? "expanded" : ""}`}
      style={{
        "--light-color": light.color,
      }}
    >
      <div className="mxl-light-header">
        <button
          type="button"
          className="mxl-light-expand"
          aria-expanded={expanded}
          onClick={() => setExpanded((value) => !value)}
        >
          <span className="mxl-light-icon">
            <Lightbulb size={19} />
          </span>

          <span className="mxl-light-info">
            <strong>{light.name}</strong>

            <small>{light.description}</small>
          </span>

          <ChevronDown size={15} className="mxl-chevron" />
        </button>

        <button
          type="button"
          role="switch"
          aria-label={`Enable ${light.name}`}
          aria-checked={Boolean(active)}
          disabled={!settings.enabled}
          className={`mxl-switch ${active ? "checked" : ""}`}
          onClick={() => engine.toggleLight(id)}
        >
          <span />
        </button>
      </div>

      <div className="mxl-light-summary">
        <span>
          <i />
          {active ? "Enabled" : "Disabled"}
        </span>

        <strong>{Number(intensity).toFixed(2)}</strong>
      </div>

      {expanded && (
        <div className="mxl-light-body">
          <Slider
            label="Intensity"
            value={intensity}
            min={0}
            max={maxIntensity}
            step={0.05}
            disabled={disabled}
            onChange={(value) => engine.setLightIntensity(id, value)}
          />

          {id === "hemisphere" ? (
            <>
              <ColorPicker
                label="Sky Color"
                value={settings.hemisphereSkyColor}
                disabled={disabled}
                onChange={(value) =>
                  engine.updateSetting("hemisphereSkyColor", value)
                }
              />

              <ColorPicker
                label="Ground Color"
                value={settings.hemisphereGroundColor}
                disabled={disabled}
                onChange={(value) =>
                  engine.updateSetting("hemisphereGroundColor", value)
                }
              />
            </>
          ) : (
            <ColorPicker
              label="Light Color"
              value={settings[`${id}Color`]}
              disabled={disabled}
              onChange={(value) => engine.setLightColor(id, value)}
            />
          )}

          {hasPosition && (
            <PositionControls
              position={settings[`${id}Position`]}
              disabled={disabled}
              onChange={(axis, value) =>
                engine.updateLightAxis(id, axis, value)
              }
            />
          )}

          {id === "point" && (
            <>
              <Slider
                label="Light Distance"
                value={settings.pointDistance}
                min={0}
                max={100}
                step={1}
                decimals={0}
                disabled={disabled}
                onChange={(value) =>
                  engine.updateSetting("pointDistance", value)
                }
              />

              <Slider
                label="Light Decay"
                value={settings.pointDecay}
                min={0}
                max={2}
                step={0.1}
                disabled={disabled}
                onChange={(value) => engine.updateSetting("pointDecay", value)}
              />
            </>
          )}

          <button
            type="button"
            className="mxl-reset-light"
            disabled={!settings.enabled}
            onClick={() => engine.resetLight(id)}
          >
            <RotateCcw size={13} />
            Reset Light
          </button>
        </div>
      )}
    </article>
  );
}

/* =========================================
   CINEMATIC LIGHTING PREVIEW
========================================= */

function LightingPreview({ settings, statistics, activePreset }) {
  const previewStyle = {
    "--preview-key": settings.keyEnabled ? settings.keyColor : "#111827",

    "--preview-fill": settings.fillEnabled ? settings.fillColor : "#111827",

    "--preview-rim": settings.rimEnabled ? settings.rimColor : "#111827",

    "--preview-exposure": Math.max(0.4, Math.min(2, settings.exposure)),

    "--preview-key-strength": settings.keyEnabled
      ? Math.min(1, settings.keyIntensity / 5)
      : 0,

    "--preview-fill-strength": settings.fillEnabled
      ? Math.min(1, settings.fillIntensity / 5)
      : 0,

    "--preview-rim-strength": settings.rimEnabled
      ? Math.min(1, settings.rimIntensity / 5)
      : 0,

    "--orbit-duration": `${12 / settings.animationSpeed}s`,
  };

  return (
    <div
      className={`mxl-preview ${settings.enabled ? "enabled" : ""} ${
        settings.animatedLighting ? "animated" : ""
      }`}
      style={previewStyle}
    >
      <div className="mxl-preview-grid" />
      <div className="mxl-preview-glow" />

      <div className="mxl-preview-header">
        <span className="mxl-preview-tag">
          <Aperture size={12} />
          LIGHTING SIMULATION
        </span>

        <span className="mxl-preview-tag">
          <i className={`mxl-live-dot ${settings.enabled ? "active" : ""}`} />

          {settings.enabled ? "ENABLED" : "STANDBY"}
        </span>
      </div>

      <div className="mxl-spatial-stage" aria-hidden="true">
        <div className="mxl-floor-grid" />

        <div className="mxl-orbit orbit-one" />
        <div className="mxl-orbit orbit-two" />
        <div className="mxl-orbit orbit-three" />

        <div className="mxl-light-beam key" />
        <div className="mxl-light-beam fill" />
        <div className="mxl-light-beam rim" />

        <div className="mxl-light-source key">
          <Sun size={15} />
        </div>

        <div className="mxl-light-source fill">
          <Sun size={15} />
        </div>

        <div className="mxl-light-source rim">
          <Sun size={15} />
        </div>

        <div className="mxl-preview-sphere">
          <div className="mxl-sphere-highlight" />
        </div>

        <div className="mxl-sphere-shadow" />
      </div>

      <div className="mxl-preview-caption">
        <strong>{activePreset?.name || "Custom Lighting"}</strong>

        <small>Illustrative lighting preview</small>
      </div>

      <div className="mxl-preview-metrics">
        <div>
          <Lightbulb size={14} />

          <strong>{statistics.activeLights}</strong>

          <small>Lights</small>
        </div>

        <div>
          <Globe size={14} />

          <strong>{statistics.environmentActive ? "ON" : "OFF"}</strong>

          <small>HDRI</small>
        </div>

        <div>
          <Layers size={14} />

          <strong>
            {statistics.shadowsActive ? settings.shadowQuality : "OFF"}
          </strong>

          <small>Shadows</small>
        </div>

        <div>
          <Aperture size={14} />

          <strong>{settings.exposure.toFixed(2)}</strong>

          <small>Exposure</small>
        </div>
      </div>
    </div>
  );
}

/* =========================================
   LIGHTING PRESET CARDS
========================================= */

function PresetCard({ preset, selected, onClick }) {
  const Icon = PRESET_ICONS[preset.icon] || Lightbulb;

  return (
    <button
      type="button"
      aria-pressed={selected}
      className={`mxl-preset-card ${selected ? "selected" : ""}`}
      style={{
        "--preset-first": preset.colors[0],

        "--preset-second": preset.colors[1],

        "--preset-third": preset.colors[2],
      }}
      onClick={onClick}
    >
      <div className="mxl-preset-visual">
        <div className="mxl-preset-glow" />

        <div className="mxl-preset-sphere" />

        <span className="mxl-preset-icon">
          <Icon size={14} />
        </span>

        {selected && (
          <span className="mxl-preset-check">
            <Check size={12} />
          </span>
        )}
      </div>

      <div className="mxl-preset-info">
        <strong>{preset.name}</strong>

        <small>{preset.description}</small>
      </div>

      <div className="mxl-preset-colors">
        {preset.colors.map((color, index) => (
          <span
            key={`${color}-${index}`}
            style={{
              backgroundColor: color,
            }}
          />
        ))}
      </div>
    </button>
  );
}

/* =========================================
   MAIN LIGHTING CONTROLLER
========================================= */

export default function StudioLightingController({
  engine,
  environmentStatus = "idle",
  environmentError = null,
}) {
  const [presetName, setPresetName] = useState("");

  const [showAllPresets, setShowAllPresets] = useState(false);

  const [notification, setNotification] = useState(null);

  const [deleteConfirm, setDeleteConfirm] = useState(null);

  const fileInputRef = useRef(null);

  if (!engine) {
    return null;
  }

  const {
    settings,
    statistics,
    activePreset,
    customPresets,
    canUndo,
    canRedo,
    undoCount,
    redoCount,
    error,
  } = engine;

  const disabled = !settings.enabled;

  const visiblePresets = showAllPresets
    ? LIGHTING_PRESETS
    : LIGHTING_PRESETS.slice(0, 6);

  const update = (key, value) => {
    engine.updateSetting(key, value);
  };

  const notify = (message, type = "success") => {
    setNotification({
      message,
      type,
    });
  };

  const applyPreset = (preset) => {
    const success = engine.applyPreset(preset.id);

    if (success) {
      notify(`${preset.name} applied`);
    }
  };

  const handleSavePreset = (event) => {
    event.preventDefault();

    const result = engine.saveCustomPreset(presetName);

    if (result) {
      setPresetName("");

      notify(`Preset "${result.name}" saved`);
    }
  };

  const handleImport = async (event) => {
    const file = event.target.files?.[0];

    if (!file) return;

    const success = await engine.importLighting(file);

    if (success) {
      notify("Lighting configuration imported");
    }

    event.target.value = "";
  };

  const handleExport = () => {
    if (engine.exportLighting()) {
      notify("Lighting configuration exported");
    }
  };

  const handleReset = () => {
    if (engine.resetLighting()) {
      notify("Default lighting restored");
    }
  };

  return (
    <div className={`mx-lighting-panel ${settings.enabled ? "enabled" : ""}`}>
      {/* =================================
          HEADER
      ================================= */}

      <header className="mxl-header">
        <div className="mxl-heading">
          <div className="mxl-header-icon">
            <span className="mxl-icon-orbit" />

            <Sun size={27} />
          </div>

          <div>
            <span className="mxl-eyebrow">MORPHIX RENDER ENGINE</span>

            <h3>Lighting Studio</h3>

            <p>Professional scene illumination</p>
          </div>
        </div>

        <button
          type="button"
          aria-pressed={settings.enabled}
          className={`mxl-power ${settings.enabled ? "active" : ""}`}
          onClick={() => engine.setEnabled(!settings.enabled)}
        >
          <Power size={15} />

          {settings.enabled ? "ON" : "OFF"}
        </button>
      </header>

      {/* =================================
          ENGINE STATUS
      ================================= */}

      <div className="mxl-status-bar">
        <span className={`mxl-status ${settings.enabled ? "active" : ""}`}>
          <i />

          {settings.enabled ? "Lighting Enabled" : "Studio Standby"}
        </span>

        <span className="mxl-engine-label">
          <Activity size={12} />
          THREE.JS ENGINE
        </span>
      </div>

      <LightingPreview
        settings={settings}
        statistics={statistics}
        activePreset={activePreset}
      />

      {/* =================================
          CINEMATIC PRESETS
      ================================= */}

      <section className="mxl-section">
        <div className="mxl-section-heading">
          <Sparkles size={17} />

          <h4>Cinematic Presets</h4>

          <span>{LIGHTING_PRESETS.length} STYLES</span>
        </div>

        <div className="mxl-preset-grid">
          {visiblePresets.map((preset) => (
            <PresetCard
              key={preset.id}
              preset={preset}
              selected={settings.preset === preset.id}
              onClick={() => applyPreset(preset)}
            />
          ))}
        </div>

        <button
          type="button"
          className="mxl-show-presets"
          aria-expanded={showAllPresets}
          onClick={() => setShowAllPresets((value) => !value)}
        >
          {showAllPresets ? "Show Less" : "Explore All Presets"}

          <ChevronDown size={15} className={showAllPresets ? "rotated" : ""} />
        </button>
      </section>

      {/* =================================
          INDIVIDUAL LIGHTS
      ================================= */}

      <Accordion
        title="Light Sources"
        icon={Lightbulb}
        badge={statistics.activeLights}
        defaultOpen
      >
        <div className="mxl-light-list">
          {LIGHT_TYPES.map((light) => (
            <LightCard key={light.id} light={light} engine={engine} />
          ))}
        </div>

        <Toggle
          label="Light Position Helpers"
          description="Display light locations in the viewport"
          icon={Eye}
          checked={settings.showLightHelpers}
          disabled={disabled}
          onChange={(value) => update("showLightHelpers", value)}
        />
      </Accordion>

      {/* =================================
          ENVIRONMENT LIGHTING
      ================================= */}

      <Accordion title="Environment Lighting" icon={Globe}>
        <Toggle
          label="HDRI Environment"
          description="Environmental illumination and reflections"
          icon={Globe}
          checked={settings.environmentEnabled}
          disabled={disabled}
          onChange={(value) => update("environmentEnabled", value)}
        />

        <div className="mxl-environment-grid">
          {ENVIRONMENT_PRESETS.map((preset) => (
            <button
              key={preset.id}
              type="button"
              disabled={disabled || !settings.environmentEnabled}
              aria-pressed={settings.environmentPreset === preset.id}
              className={`mxl-environment-card ${
                settings.environmentPreset === preset.id ? "selected" : ""
              }`}
              onClick={() => engine.setEnvironment(preset.id)}
            >
              <div className={`mxl-environment-art env-${preset.id}`}>
                <Globe size={21} />

                {settings.environmentPreset === preset.id && (
                  <span className="mxl-env-check">
                    <Check size={11} />
                  </span>
                )}
              </div>

              <strong>{preset.name}</strong>
            </button>
          ))}
        </div>

        <Slider
          label="Environment Intensity"
          value={settings.environmentIntensity}
          min={0}
          max={5}
          step={0.05}
          disabled={disabled || !settings.environmentEnabled}
          onChange={(value) => update("environmentIntensity", value)}
        />

        <Slider
          label="Environment Rotation"
          value={settings.environmentRotation}
          min={-360}
          max={360}
          step={5}
          decimals={0}
          unit="°"
          disabled={disabled || !settings.environmentEnabled}
          onChange={(value) => update("environmentRotation", value)}
        />

        <Toggle
          label="Environment Background"
          description="Display the HDRI as the scene background"
          icon={Monitor}
          checked={settings.environmentBackground}
          disabled={disabled || !settings.environmentEnabled}
          onChange={(value) => update("environmentBackground", value)}
        />

        <Slider
          label="Background Blur"
          value={settings.environmentBlur}
          min={0}
          max={1}
          step={0.05}
          disabled={
            disabled ||
            !settings.environmentEnabled ||
            !settings.environmentBackground
          }
          onChange={(value) => update("environmentBlur", value)}
        />

        {environmentStatus === "loading" && (
          <div className="mxl-notice">
            <span className="mxl-spinner" />
            Loading environment...
          </div>
        )}

        {environmentStatus === "ready" && (
          <div className="mxl-notice success">
            <CheckCircle2 size={15} />
            Environment loaded
          </div>
        )}

        {environmentError && (
          <div className="mxl-notice error">
            <AlertCircle size={15} />

            <span>{environmentError}</span>
          </div>
        )}

        <div className="mxl-notice">
          <Globe size={15} />

          <span>
            HDRI assets may require an internet connection. Environment
            thumbnails are illustrative.
          </span>
        </div>
      </Accordion>

      {/* =================================
          SHADOW CONFIGURATION
      ================================= */}

      <Accordion title="Shadow Studio" icon={Layers}>
        <Toggle
          label="Real-Time Shadows"
          description="Enable shadows from the primary light"
          icon={Layers}
          checked={settings.shadowsEnabled}
          disabled={disabled}
          onChange={(value) => update("shadowsEnabled", value)}
        />

        <div className="mxl-subheading">
          <Monitor size={15} />
          <strong>Shadow Resolution</strong>
        </div>

        <div className="mxl-quality-grid">
          {SHADOW_QUALITY_OPTIONS.map((option) => (
            <button
              key={option.value}
              type="button"
              disabled={disabled || !settings.shadowsEnabled}
              aria-pressed={settings.shadowQuality === option.value}
              className={`mxl-quality-card ${
                settings.shadowQuality === option.value ? "selected" : ""
              }`}
              onClick={() => update("shadowQuality", option.value)}
            >
              <strong>{option.value}</strong>

              <span>{option.label}</span>

              <small>{option.description}</small>
            </button>
          ))}
        </div>

        <Slider
          label="Shadow Bias"
          value={settings.shadowBias}
          min={-0.01}
          max={0.01}
          step={0.0001}
          decimals={4}
          disabled={disabled || !settings.shadowsEnabled}
          onChange={(value) => update("shadowBias", value)}
        />

        <Slider
          label="Normal Bias"
          value={settings.shadowNormalBias}
          min={0}
          max={0.5}
          step={0.005}
          decimals={3}
          disabled={disabled || !settings.shadowsEnabled}
          onChange={(value) => update("shadowNormalBias", value)}
        />

        <Slider
          label="Shadow Radius"
          value={settings.shadowRadius}
          min={0}
          max={10}
          step={0.1}
          disabled={disabled || !settings.shadowsEnabled}
          onChange={(value) => update("shadowRadius", value)}
        />

        <div className="mxl-notice">
          <AlertCircle size={15} />

          <span>
            Shadow softness depends on the renderer's shadow filtering mode.
            Higher resolutions consume more graphics memory.
          </span>
        </div>
      </Accordion>

      {/* =================================
          STUDIO FLOOR
      ================================= */}

      <Accordion title="Studio Ground" icon={Box}>
        <Toggle
          label="Studio Floor"
          description="Display a shadow-catching ground surface"
          icon={Box}
          checked={settings.groundEnabled}
          disabled={disabled}
          onChange={(value) => update("groundEnabled", value)}
        />

        <ColorPicker
          label="Floor Color"
          value={settings.groundColor}
          disabled={disabled || !settings.groundEnabled}
          onChange={(value) => update("groundColor", value)}
        />

        <Slider
          label="Floor Opacity"
          value={settings.groundOpacity}
          min={0}
          max={1}
          step={0.05}
          disabled={disabled || !settings.groundEnabled}
          onChange={(value) => update("groundOpacity", value)}
        />

        <Slider
          label="Floor Size"
          value={settings.groundSize}
          min={1}
          max={100}
          step={1}
          decimals={0}
          disabled={disabled || !settings.groundEnabled}
          onChange={(value) => update("groundSize", value)}
        />

        <Slider
          label="Floor Height"
          value={settings.groundHeight}
          min={-100}
          max={100}
          step={0.01}
          disabled={disabled || !settings.groundEnabled}
          onChange={(value) => update("groundHeight", value)}
        />
      </Accordion>

      {/* =================================
          BACKGROUND STUDIO
      ================================= */}

      <Accordion title="Background Studio" icon={Palette}>
        <div className="mxl-background-preview">
          <div
            className="mxl-background-sample"
            style={{
              background:
                settings.backgroundMode === "gradient"
                  ? `linear-gradient(
                      145deg,
                      ${settings.backgroundGradientStart},
                      ${settings.backgroundGradientEnd}
                    )`
                  : settings.backgroundMode === "transparent"
                    ? "transparent"
                    : settings.backgroundColor,
            }}
          />
        </div>

        <div className="mxl-segmented">
          {["solid", "gradient", "transparent"].map((mode) => (
            <button
              key={mode}
              type="button"
              aria-pressed={settings.backgroundMode === mode}
              className={settings.backgroundMode === mode ? "selected" : ""}
              onClick={() => engine.setBackground(mode)}
            >
              {mode.charAt(0).toUpperCase() + mode.slice(1)}
            </button>
          ))}
        </div>

        {settings.backgroundMode === "solid" && (
          <>
            <div className="mxl-color-grid">
              {BACKGROUND_COLORS.map((color) => (
                <button
                  key={color}
                  type="button"
                  aria-label={`Background ${color}`}
                  aria-pressed={settings.backgroundColor === color}
                  className={`mxl-color-swatch ${
                    settings.backgroundColor === color ? "selected" : ""
                  }`}
                  style={{
                    "--swatch-color": color,
                  }}
                  onClick={() => engine.setBackground("solid", color)}
                >
                  {settings.backgroundColor === color && <Check size={16} />}
                </button>
              ))}
            </div>

            <ColorPicker
              label="Custom Background"
              value={settings.backgroundColor}
              onChange={(value) => engine.setBackground("solid", value)}
            />
          </>
        )}

        {settings.backgroundMode === "gradient" && (
          <>
            <ColorPicker
              label="Gradient Start"
              value={settings.backgroundGradientStart}
              onChange={(value) =>
                engine.setGradient(value, settings.backgroundGradientEnd)
              }
            />

            <ColorPicker
              label="Gradient End"
              value={settings.backgroundGradientEnd}
              onChange={(value) =>
                engine.setGradient(settings.backgroundGradientStart, value)
              }
            />
          </>
        )}

        {settings.backgroundMode === "transparent" && (
          <div className="mxl-notice">
            <Layers size={15} />

            <span>
              The WebGL background will be transparent. The surrounding
              workspace may remain visible.
            </span>
          </div>
        )}

        {settings.environmentEnabled && settings.environmentBackground && (
          <div className="mxl-notice">
            <Globe size={15} />

            <span>The HDRI currently overrides the selected background.</span>
          </div>
        )}
      </Accordion>

      {/* =================================
          EXPOSURE AND TONE MAPPING
      ================================= */}

      <Accordion title="Camera Exposure" icon={Aperture}>
        <div className="mxl-exposure-display">
          <Aperture size={32} />

          <strong>{settings.exposure.toFixed(2)}</strong>

          <small>RENDERER EXPOSURE</small>
        </div>

        <Slider
          label="Exposure"
          value={settings.exposure}
          min={0.1}
          max={5}
          step={0.05}
          onChange={engine.setExposure}
        />

        <div className="mxl-subheading">
          <SlidersHorizontal size={15} />
          <strong>Tone Mapping</strong>
        </div>

        <div className="mxl-tone-options">
          {TONE_MAPPING_OPTIONS.map((option) => (
            <button
              key={option.id}
              type="button"
              aria-pressed={settings.toneMapping === option.id}
              className={`mxl-tone-option ${
                settings.toneMapping === option.id ? "selected" : ""
              }`}
              onClick={() => engine.setToneMapping(option.id)}
            >
              <span className="mxl-radio-dot" />

              <strong>{option.name}</strong>

              {settings.toneMapping === option.id && <Check size={14} />}
            </button>
          ))}
        </div>
      </Accordion>

      {/* =================================
          ANIMATED LIGHTING
      ================================= */}

      <Accordion title="Dynamic Lighting" icon={Orbit}>
        <div
          className={`mxl-motion-preview ${
            settings.enabled && settings.animatedLighting ? "active" : ""
          }`}
        >
          <div className="mxl-motion-ring ring-one">
            <span />
          </div>

          <div className="mxl-motion-ring ring-two">
            <span />
          </div>

          <div className="mxl-motion-ring ring-three">
            <span />
          </div>

          <div className="mxl-motion-core">
            <Sun size={29} />
          </div>
        </div>

        <Toggle
          label="Animated Lighting"
          description="Orbit lights around the model"
          icon={Orbit}
          checked={settings.animatedLighting}
          disabled={disabled}
          onChange={(value) => update("animatedLighting", value)}
        />

        <Slider
          label="Animation Speed"
          value={settings.animationSpeed}
          min={0.05}
          max={3}
          step={0.05}
          disabled={disabled || !settings.animatedLighting}
          onChange={(value) => update("animationSpeed", value)}
        />

        <Slider
          label="Orbit Radius"
          value={settings.animationRadius}
          min={1}
          max={30}
          step={0.5}
          disabled={disabled || !settings.animatedLighting}
          onChange={(value) => update("animationRadius", value)}
        />
      </Accordion>

      {/* =================================
          PERFORMANCE PROFILES
      ================================= */}

      <Accordion title="Render Performance" icon={Zap}>
        <div className="mxl-performance-grid">
          {PERFORMANCE_PROFILES.map((profile) => {
            const Icon = profile.icon;

            return (
              <button
                key={profile.id}
                type="button"
                className="mxl-performance-card"
                onClick={() => {
                  const success = engine.applyPerformanceProfile(profile.id);

                  if (success) {
                    notify(`${profile.name} profile applied`);
                  }
                }}
              >
                <span>
                  <Icon size={22} />
                </span>

                <strong>{profile.name}</strong>

                <small>{profile.description}</small>
              </button>
            );
          })}
        </div>

        <div className="mxl-notice">
          <Zap size={15} />

          <span>
            Balanced mode is recommended for regular editing. Performance mode
            disables HDRI and shadows.
          </span>
        </div>
      </Accordion>

      {/* =================================
          CUSTOM PRESETS
      ================================= */}

      <Accordion
        title="My Lighting Presets"
        icon={Save}
        badge={customPresets.length}
      >
        <form className="mxl-save-preset" onSubmit={handleSavePreset}>
          <input
            type="text"
            aria-label="Preset name"
            placeholder="Name your lighting preset"
            value={presetName}
            maxLength={60}
            onChange={(event) => setPresetName(event.target.value)}
          />

          <button type="submit" disabled={!presetName.trim()}>
            <Plus size={17} />
            Save
          </button>
        </form>

        {!customPresets.length ? (
          <div className="mxl-empty">
            <Save size={30} />

            <strong>No custom presets</strong>

            <small>Save your current lighting setup to reuse it later.</small>
          </div>
        ) : (
          <div className="mxl-custom-list">
            {customPresets.map((preset) => (
              <div key={preset.id} className="mxl-custom-preset">
                <span className="mxl-custom-icon">
                  <Lightbulb size={19} />
                </span>

                <div className="mxl-custom-info">
                  <strong>{preset.name}</strong>

                  <small>
                    {preset.createdAt
                      ? new Date(preset.createdAt).toLocaleDateString()
                      : "Saved preset"}
                  </small>
                </div>

                <button
                  type="button"
                  className="mxl-apply-custom"
                  onClick={() => {
                    if (engine.applyCustomPreset(preset.id)) {
                      notify(`${preset.name} applied`);
                    }
                  }}
                >
                  Apply
                </button>

                <button
                  type="button"
                  aria-label={`Delete ${preset.name}`}
                  className="mxl-delete-custom"
                  onClick={() => setDeleteConfirm(preset.id)}
                >
                  <Trash2 size={15} />
                </button>
              </div>
            ))}
          </div>
        )}

        {deleteConfirm && (
          <div className="mxl-confirmation">
            <AlertCircle size={19} />

            <div>
              <strong>Delete saved preset?</strong>

              <p>This removes the saved configuration from this browser.</p>

              <div className="mxl-confirm-actions">
                <button type="button" onClick={() => setDeleteConfirm(null)}>
                  Cancel
                </button>

                <button
                  type="button"
                  className="danger"
                  onClick={() => {
                    if (engine.deleteCustomPreset(deleteConfirm)) {
                      notify("Preset deleted");
                    }

                    setDeleteConfirm(null);
                  }}
                >
                  Delete
                </button>
              </div>
            </div>
          </div>
        )}
      </Accordion>

      {/* =================================
          LIGHTING HISTORY
      ================================= */}

      <Accordion title="Lighting History" icon={Activity}>
        <div className="mxl-history-metrics">
          <div>
            <Undo2 size={17} />
            <strong>{undoCount}</strong>
            <small>Undo Steps</small>
          </div>

          <div>
            <Redo2 size={17} />
            <strong>{redoCount}</strong>
            <small>Redo Steps</small>
          </div>
        </div>

        <div className="mxl-history-actions">
          <button
            type="button"
            disabled={!canUndo}
            onClick={() => {
              if (engine.undo()) {
                notify("Lighting change undone");
              }
            }}
          >
            <Undo2 size={17} />
            Undo
          </button>

          <button
            type="button"
            disabled={!canRedo}
            onClick={() => {
              if (engine.redo()) {
                notify("Lighting change restored");
              }
            }}
          >
            <Redo2 size={17} />
            Redo
          </button>

          <button type="button" onClick={handleReset}>
            <RotateCcw size={17} />
            Reset
          </button>
        </div>

        <button
          type="button"
          className="mxl-clear-history"
          disabled={!canUndo && !canRedo}
          onClick={() => {
            engine.clearHistory();

            notify("Lighting history cleared");
          }}
        >
          <Trash2 size={14} />
          Clear History
        </button>
      </Accordion>

      {/* =================================
          IMPORT AND EXPORT
      ================================= */}

      <Accordion title="Configuration" icon={Settings2}>
        <input
          ref={fileInputRef}
          type="file"
          accept=".json,application/json"
          hidden
          onChange={handleImport}
        />

        <div className="mxl-config-grid">
          <button
            type="button"
            className="mxl-config-card"
            onClick={handleExport}
          >
            <span>
              <Download size={23} />
            </span>

            <strong>Export Lighting</strong>

            <small>Save configuration as JSON</small>
          </button>

          <button
            type="button"
            className="mxl-config-card"
            onClick={() => fileInputRef.current?.click()}
          >
            <span>
              <Upload size={23} />
            </span>

            <strong>Import Lighting</strong>

            <small>Load saved configuration</small>
          </button>
        </div>

        <button type="button" className="mxl-reset-all" onClick={handleReset}>
          <RotateCcw size={15} />
          Restore Default Lighting
        </button>
      </Accordion>

      {/* =================================
          NOTIFICATIONS
      ================================= */}

      {error && (
        <div className="mxl-notification error" role="alert">
          <AlertCircle size={18} />

          <span>{error}</span>

          <button
            type="button"
            aria-label="Dismiss error"
            onClick={engine.clearError}
          >
            <X size={15} />
          </button>
        </div>
      )}

      {notification && !error && (
        <div className={`mxl-notification ${notification.type}`} role="status">
          <CheckCircle2 size={18} />

          <span>{notification.message}</span>

          <button
            type="button"
            aria-label="Dismiss notification"
            onClick={() => setNotification(null)}
          >
            <X size={15} />
          </button>
        </div>
      )}

      {/* =================================
          FOOTER
      ================================= */}

      <footer className="mxl-footer">
        <span>
          <Activity size={12} />
          Three.js Rendering
        </span>

        <span>MORPHIX LIGHT ENGINE</span>
      </footer>
    </div>
  );
}
