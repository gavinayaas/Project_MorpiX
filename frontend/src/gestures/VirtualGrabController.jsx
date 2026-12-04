import { useState, useId } from "react";

import {
  Hand,
  Move3D,
  Box,
  Crosshair,
  Lock,
  Unlock,
  Magnet,
  Settings2,
  RotateCcw,
  CheckCircle2,
  Activity,
  Timer,
  Ruler,
  ChevronDown,
  MousePointer2,
  Layers,
  Zap,
  X,
  ArrowUp,
  ShieldCheck,
  Target,
  Grip,
  Move,
} from "lucide-react";

import { DEFAULT_GRAB_SETTINGS } from "./useVirtualGrab";

import "./virtualGrab.css";

/* =========================================
   MORPHIX — SPATIAL MANIPULATION STUDIO
========================================= */

const STATUS_CONFIG = {
  idle: {
    label: "Ready to grab",
    description: "Pinch and hold to select a component.",
    color: "#94a3b8",
    icon: Hand,
  },

  grabbing: {
    label: "Object grabbed",
    description: "Move your hand to reposition the object.",
    color: "#ff6508",
    icon: Grip,
  },

  moving: {
    label: "Object in motion",
    description: "Spatial manipulation is active.",
    color: "#ff6508",
    icon: Move3D,
  },

  dropped: {
    label: "Object placed",
    description: "The component position has been updated.",
    color: "#10b981",
    icon: CheckCircle2,
  },

  cancelled: {
    label: "Movement cancelled",
    description: "The original position has been restored.",
    color: "#f59e0b",
    icon: RotateCcw,
  },

  "no-target": {
    label: "No component selected",
    description: "Point toward a visible model component.",
    color: "#ef4444",
    icon: Target,
  },
};

const AXES = [
  {
    key: "X",
    setting: "lockX",
    color: "#ef4444",
    description: "Horizontal axis",
  },

  {
    key: "Y",
    setting: "lockY",
    color: "#10b981",
    description: "Vertical axis",
  },

  {
    key: "Z",
    setting: "lockZ",
    color: "#3b82f6",
    description: "Depth axis",
  },
];

const GESTURE_STEPS = [
  {
    number: "01",
    icon: MousePointer2,
    title: "Target",
    description: "Position your hand over a model component.",
  },

  {
    number: "02",
    icon: Hand,
    title: "Grab",
    description: "Pinch your thumb and index finger for 700 ms.",
  },

  {
    number: "03",
    icon: Move3D,
    title: "Move",
    description: "Move your hand while maintaining the pinch.",
  },

  {
    number: "04",
    icon: CheckCircle2,
    title: "Drop",
    description: "Release the pinch to place the component.",
  },
];

/* =========================================
   REUSABLE SLIDER
========================================= */

function GrabSlider({
  label,
  value,
  min,
  max,
  step,
  suffix = "",
  decimals = 2,
  onChange,
}) {
  const id = useId();

  const progress = ((value - min) / (max - min)) * 100;

  return (
    <div className="mxg-slider">
      <label htmlFor={id}>
        <span>{label}</span>

        <strong>
          {Number(value).toFixed(decimals)}
          {suffix}
        </strong>
      </label>

      <input
        id={id}
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        style={{
          "--grab-progress": `${progress}%`,
        }}
        onChange={(event) => onChange(Number(event.target.value))}
      />
    </div>
  );
}

/* =========================================
   REUSABLE TOGGLE
========================================= */

function GrabToggle({
  icon: Icon,
  title,
  description,
  checked,
  onChange,
  disabled = false,
}) {
  return (
    <div className="mxg-toggle-row">
      <div className="mxg-toggle-icon">
        <Icon size={18} />
      </div>

      <div className="mxg-toggle-info">
        <strong>{title}</strong>

        <small>{description}</small>
      </div>

      <button
        type="button"
        role="switch"
        aria-label={title}
        aria-checked={checked}
        disabled={disabled}
        className={["mxg-switch", checked ? "checked" : ""].join(" ")}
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

function GrabAccordion({ icon: Icon, title, expanded, onToggle, children }) {
  return (
    <div className={["mxg-accordion", expanded ? "expanded" : ""].join(" ")}>
      <button
        type="button"
        className="mxg-accordion-trigger"
        aria-expanded={expanded}
        onClick={onToggle}
      >
        <span>
          <Icon size={17} />
          {title}
        </span>

        <ChevronDown size={17} className="mxg-chevron" />
      </button>

      <div
        className="mxg-accordion-content"
        inert={!expanded ? true : undefined}
      >
        <div className="mxg-accordion-inner">{children}</div>
      </div>
    </div>
  );
}

/* =========================================
   SPATIAL STATUS VISUALIZATION
========================================= */

function SpatialVisualizer({
  active,
  enabled,
  status,
  distance,
  position,
  settings,
}) {
  const moving = status === "moving";

  const dropped = status === "dropped";

  return (
    <div
      className={[
        "mxg-spatial-visualizer",
        enabled ? "enabled" : "",
        active ? "active" : "",
        moving ? "moving" : "",
        dropped ? "dropped" : "",
      ].join(" ")}
    >
      <div className="mxg-spatial-grid" />

      <div className="mxg-spatial-glow" />

      <div className="mxg-visualizer-header">
        <span className="mxg-live-label">
          <span
            className={["mxg-live-dot", active ? "active" : ""].join(" ")}
          />
          SPATIAL ENGINE
        </span>

        <span className="mxg-visualizer-mode">
          <Move3D size={13} />
          3D TRANSLATION
        </span>
      </div>

      <div className="mxg-spatial-stage">
        <div className="mxg-orbit orbit-one" />

        <div className="mxg-orbit orbit-two" />

        <div className="mxg-orbit orbit-three" />

        <div className="mxg-spatial-crosshair">
          <span />
          <span />
        </div>

        <div className="mxg-cube-container">
          <div className="mxg-cube">
            <div className="mxg-cube-face front" />

            <div className="mxg-cube-face back" />

            <div className="mxg-cube-face left" />

            <div className="mxg-cube-face right" />

            <div className="mxg-cube-face top" />

            <div className="mxg-cube-face bottom" />
          </div>
        </div>

        <div className="mxg-spatial-axis axis-x">
          <span>X</span>
        </div>

        <div className="mxg-spatial-axis axis-y">
          <span>Y</span>
        </div>

        <div className="mxg-spatial-axis axis-z">
          <span>Z</span>
        </div>

        {active && (
          <div className="mxg-tracking-indicator">
            <Crosshair size={18} />
          </div>
        )}
      </div>

      <div className="mxg-spatial-readout">
        {AXES.map((axis, index) => (
          <div
            key={axis.key}
            className="mxg-spatial-value"
            style={{
              "--axis-color": axis.color,
            }}
          >
            <span>
              {axis.key}

              {settings[axis.setting] && <Lock size={10} />}
            </span>

            <strong>{Number(position[index] || 0).toFixed(2)}</strong>
          </div>
        ))}
      </div>

      <div className="mxg-spatial-message">
        <h4>
          {!enabled
            ? "Spatial engine on standby"
            : active
              ? "Component under control"
              : dropped
                ? "Placement completed"
                : "Ready for manipulation"}
        </h4>

        <p>
          {active
            ? `Displacement: ${distance.toFixed(3)} model units`
            : "Virtual grab and spatial translation"}
        </p>
      </div>
    </div>
  );
}

/* =========================================
   MAIN VIRTUAL GRAB CONTROLLER
========================================= */

export default function VirtualGrabController({
  enabled = false,
  onToggle,

  grabState = {},

  settings = DEFAULT_GRAB_SETTINGS,
  onSettingsChange,

  onDrop,
  onCancel,
  onResetStatistics,
}) {
  const [settingsOpen, setSettingsOpen] = useState(false);

  const [guideOpen, setGuideOpen] = useState(false);

  const config = {
    ...DEFAULT_GRAB_SETTINGS,
    ...settings,
  };

  const {
    active = false,
    status = "idle",
    objectName = "",
    objectId = null,
    position = [0, 0, 0],
    distance = 0,
    duration = 0,
    totalGrabs = 0,
    totalDrops = 0,
  } = grabState;

  const statusInfo = STATUS_CONFIG[status] || STATUS_CONFIG.idle;

  const StatusIcon = statusInfo.icon;

  const lockedAxes = AXES.filter((axis) => config[axis.setting]).length;

  const allAxesLocked = lockedAxes === 3;

  const canChangeSettings = typeof onSettingsChange === "function";

  function updateSetting(key, value) {
    onSettingsChange?.({
      ...config,
      [key]: value,
    });
  }

  function restoreDefaults() {
    onSettingsChange?.({
      ...DEFAULT_GRAB_SETTINGS,
    });
  }

  function toggleAllAxes() {
    const lock = !allAxesLocked;

    onSettingsChange?.({
      ...config,

      lockX: lock,
      lockY: lock,
      lockZ: lock,
    });
  }

  return (
    <section
      className={[
        "mx-grab-panel",
        enabled ? "enabled" : "",
        active ? "grabbing" : "",
      ].join(" ")}
    >
      {/* =====================================
          HEADER
      ===================================== */}

      <header className="mxg-header">
        <div className="mxg-heading">
          <div className="mxg-header-icon">
            <Hand size={25} />

            <span className="mxg-icon-orbit" />
          </div>

          <div>
            <span className="mxg-eyebrow">SPATIAL INTERACTION</span>

            <h3>Virtual Grab</h3>

            <p>Touchless object manipulation</p>
          </div>
        </div>

        <div className="mxg-header-actions">
          <button
            type="button"
            className={["mxg-icon-button", settingsOpen ? "active" : ""].join(
              " ",
            )}
            aria-label="Virtual grab settings"
            aria-expanded={settingsOpen}
            onClick={() => setSettingsOpen(!settingsOpen)}
          >
            <Settings2 size={18} />
          </button>

          {typeof onToggle === "function" && (
            <button
              type="button"
              className={["mxg-power-button", enabled ? "active" : ""].join(
                " ",
              )}
              aria-pressed={enabled}
              onClick={() => onToggle(!enabled)}
            >
              <Hand size={15} />

              {enabled ? "ON" : "OFF"}
            </button>
          )}
        </div>
      </header>

      {/* =====================================
          LIVE STATUS
      ===================================== */}

      <div className="mxg-status-bar">
        <div
          className="mxg-status"
          role="status"
          style={{
            "--status-color": enabled ? statusInfo.color : "#94a3b8",
          }}
        >
          <span className="mxg-status-dot" />

          {enabled ? statusInfo.label : "Standby"}
        </div>

        <span className="mxg-engine-label">
          <Zap size={13} />
          Spatial Control
        </span>
      </div>

      {/* =====================================
          HOLOGRAPHIC SPATIAL VISUALIZER
      ===================================== */}

      <SpatialVisualizer
        active={active}
        enabled={enabled}
        status={status}
        distance={distance}
        position={position}
        settings={config}
      />

      {/* =====================================
          SELECTED COMPONENT
      ===================================== */}

      <div className={["mxg-selected-card", active ? "active" : ""].join(" ")}>
        <div className="mxg-selected-icon">
          <Box size={23} />
        </div>

        <div className="mxg-selected-info">
          <span>{active ? "GRABBED COMPONENT" : "LAST TARGET"}</span>

          <h4>{objectName || "No component selected"}</h4>

          <p>
            {objectId
              ? `ID: ${objectId.slice(0, 12)}`
              : "Select a component using your hand"}
          </p>
        </div>

        <div
          className={["mxg-object-indicator", active ? "active" : ""].join(" ")}
        >
          <StatusIcon size={19} />
        </div>
      </div>

      <div className="mxg-status-description">
        <Activity size={15} />

        <span>
          {enabled ? statusInfo.description : "Enable virtual grab to begin."}
        </span>
      </div>

      {/* =====================================
          LIVE POSITION COORDINATES
      ===================================== */}

      <div className="mxg-coordinate-card">
        <div className="mxg-section-heading">
          <Crosshair size={17} />

          <h4>Object Position</h4>

          <span>LOCAL XYZ</span>
        </div>

        <div className="mxg-coordinate-grid">
          {AXES.map((axis, index) => (
            <div
              key={axis.key}
              className={[
                "mxg-coordinate",
                config[axis.setting] ? "locked" : "",
              ].join(" ")}
              style={{
                "--axis-color": axis.color,
              }}
            >
              <div className="mxg-coordinate-label">
                <span>{axis.key}</span>

                {config[axis.setting] ? (
                  <Lock size={12} />
                ) : (
                  <Unlock size={12} />
                )}
              </div>

              <strong>{Number(position[index] || 0).toFixed(3)}</strong>

              <small>{axis.description}</small>
            </div>
          ))}
        </div>

        <div className="mxg-coordinate-footer">
          <span>Coordinates in model units</span>

          <span>{active ? "LIVE UPDATE" : "LAST POSITION"}</span>
        </div>
      </div>

      {/* =====================================
          MOVEMENT METRICS
      ===================================== */}

      <div className="mxg-metrics">
        <div className="mxg-metric">
          <div className="mxg-metric-label">
            <Ruler size={15} />
            Displacement
          </div>

          <strong>{distance.toFixed(3)}</strong>

          <small>Model units</small>
        </div>

        <div className="mxg-metric">
          <div className="mxg-metric-label">
            <Timer size={15} />
            Grab duration
          </div>

          <strong>
            {duration.toFixed(1)}

            <small> s</small>
          </strong>

          <small>Current or last grab</small>
        </div>

        <div className="mxg-metric">
          <div className="mxg-metric-label">
            <Hand size={15} />
            Total grabs
          </div>

          <strong>{totalGrabs}</strong>

          <small>Session activity</small>
        </div>

        <div className="mxg-metric">
          <div className="mxg-metric-label">
            <CheckCircle2 size={15} />
            Objects placed
          </div>

          <strong>{totalDrops}</strong>

          <small>Completed placements</small>
        </div>
      </div>

      {/* =====================================
          AXIS CONSTRAINTS
      ===================================== */}

      <div className="mxg-axis-card">
        <div className="mxg-section-heading">
          <Lock size={17} />

          <h4>Axis Constraints</h4>

          <span>{lockedAxes}/3 LOCKED</span>
        </div>

        <p className="mxg-section-description">
          Restrict movement along specific world-space axes.
        </p>

        <div className="mxg-axis-grid">
          {AXES.map((axis) => {
            const locked = config[axis.setting];

            return (
              <button
                type="button"
                key={axis.key}
                disabled={!canChangeSettings}
                aria-pressed={locked}
                aria-label={`${locked ? "Unlock" : "Lock"} ${axis.key} axis`}
                className={["mxg-axis-button", locked ? "locked" : ""].join(
                  " ",
                )}
                style={{
                  "--axis-color": axis.color,
                }}
                onClick={() => updateSetting(axis.setting, !locked)}
              >
                <span className="mxg-axis-letter">{axis.key}</span>

                {locked ? <Lock size={17} /> : <Unlock size={17} />}

                <small>{locked ? "Locked" : "Free"}</small>
              </button>
            );
          })}
        </div>

        <button
          type="button"
          className="mxg-lock-all"
          disabled={!canChangeSettings}
          onClick={toggleAllAxes}
        >
          {allAxesLocked ? <Unlock size={14} /> : <Lock size={14} />}

          {allAxesLocked ? "Unlock all axes" : "Lock all axes"}
        </button>

        {allAxesLocked && (
          <div className="mxg-constraint-notice">
            <Lock size={14} />
            All movement axes are locked.
          </div>
        )}
      </div>

      {/* =====================================
          SNAP AND GROUND CONSTRAINTS
      ===================================== */}

      <div className="mxg-precision-card">
        <div className="mxg-section-heading">
          <Target size={17} />

          <h4>Precision Control</h4>
        </div>

        <GrabToggle
          icon={Magnet}
          title="Grid snapping"
          description="Align objects to fixed world-space increments"
          checked={config.snapEnabled}
          disabled={!canChangeSettings}
          onChange={(value) => updateSetting("snapEnabled", value)}
        />

        {config.snapEnabled && canChangeSettings && (
          <div className="mxg-snap-settings">
            <GrabSlider
              label="Snap interval"
              value={config.snapSize}
              min={0.01}
              max={1}
              step={0.01}
              suffix=" units"
              onChange={(value) => updateSetting("snapSize", value)}
            />

            <div className="mxg-snap-presets">
              {[0.05, 0.1, 0.25, 0.5, 1].map((size) => (
                <button
                  type="button"
                  key={size}
                  className={config.snapSize === size ? "selected" : ""}
                  onClick={() => updateSetting("snapSize", size)}
                >
                  {size}
                </button>
              ))}
            </div>
          </div>
        )}

        <GrabToggle
          icon={ArrowUp}
          title="Ground protection"
          description="Keep the component above the ground plane"
          checked={config.keepAboveGround}
          disabled={!canChangeSettings}
          onChange={(value) => updateSetting("keepAboveGround", value)}
        />

        {config.keepAboveGround && canChangeSettings && (
          <GrabSlider
            label="Ground height"
            value={config.groundHeight}
            min={-5}
            max={5}
            step={0.1}
            suffix=" units"
            onChange={(value) => updateSetting("groundHeight", value)}
          />
        )}

        {config.keepAboveGround && config.lockY && (
          <div className="mxg-constraint-notice">
            <Lock size={14} />
            Ground correction is disabled while the Y axis is locked.
          </div>
        )}
      </div>

      {/* =====================================
          MANUAL GRAB ACTIONS
      ===================================== */}

      <div className="mxg-action-grid">
        <button
          type="button"
          className="mxg-drop-button"
          disabled={!active || typeof onDrop !== "function"}
          onClick={() => onDrop?.()}
        >
          <CheckCircle2 size={18} />

          <span>
            <strong>Place Object</strong>

            <small>Confirm current position</small>
          </span>
        </button>

        <button
          type="button"
          className="mxg-cancel-button"
          disabled={!active || typeof onCancel !== "function"}
          onClick={() => onCancel?.()}
        >
          <X size={18} />

          <span>
            <strong>Cancel Grab</strong>

            <small>Restore original position</small>
          </span>
        </button>
      </div>

      {/* =====================================
          ADVANCED SETTINGS
      ===================================== */}

      <GrabAccordion
        icon={Settings2}
        title="Advanced Manipulation Settings"
        expanded={settingsOpen}
        onToggle={() => setSettingsOpen(!settingsOpen)}
      >
        <div className="mxg-settings">
          {canChangeSettings ? (
            <>
              <GrabSlider
                label="Movement sensitivity"
                value={config.sensitivity}
                min={0.2}
                max={3}
                step={0.1}
                suffix="x"
                decimals={1}
                onChange={(value) => updateSetting("sensitivity", value)}
              />

              <GrabSlider
                label="Movement responsiveness"
                value={config.smoothing}
                min={0.05}
                max={1}
                step={0.05}
                onChange={(value) => updateSetting("smoothing", value)}
              />

              <GrabSlider
                label="Maximum movement distance"
                value={config.maxDistance}
                min={0.5}
                max={25}
                step={0.5}
                suffix=" units"
                decimals={1}
                onChange={(value) => updateSetting("maxDistance", value)}
              />

              <div className="mxg-preset-heading">
                <Layers size={15} />

                <strong>Manipulation presets</strong>
              </div>

              <div className="mxg-preset-grid">
                <button
                  type="button"
                  onClick={() =>
                    onSettingsChange({
                      ...config,
                      sensitivity: 0.5,
                      smoothing: 0.2,
                      maxDistance: 3,
                      snapEnabled: true,
                      snapSize: 0.05,
                    })
                  }
                >
                  <Crosshair size={21} />

                  <strong>Precision</strong>

                  <small>Fine adjustments</small>
                </button>

                <button
                  type="button"
                  onClick={() =>
                    onSettingsChange({
                      ...config,
                      sensitivity: 1,
                      smoothing: 0.35,
                      maxDistance: 10,
                      snapEnabled: false,
                    })
                  }
                >
                  <Move size={21} />

                  <strong>Balanced</strong>

                  <small>Everyday movement</small>
                </button>

                <button
                  type="button"
                  onClick={() =>
                    onSettingsChange({
                      ...config,
                      sensitivity: 2,
                      smoothing: 0.7,
                      maxDistance: 20,
                      snapEnabled: false,
                    })
                  }
                >
                  <Zap size={21} />

                  <strong>Rapid</strong>

                  <small>Faster positioning</small>
                </button>
              </div>

              <button
                type="button"
                className="mxg-reset-button"
                onClick={restoreDefaults}
              >
                <RotateCcw size={15} />
                Restore default settings
              </button>
            </>
          ) : (
            <div className="mxg-constraint-notice">
              <Settings2 size={15} />
              Settings require a connected manipulation engine.
            </div>
          )}

          <button
            type="button"
            className="mxg-reset-button secondary"
            disabled={typeof onResetStatistics !== "function"}
            onClick={() => onResetStatistics?.()}
          >
            <Activity size={15} />
            Reset session statistics
          </button>
        </div>
      </GrabAccordion>

      {/* =====================================
          INTERACTIVE GESTURE GUIDE
      ===================================== */}

      <GrabAccordion
        icon={Hand}
        title="Gesture Interaction Guide"
        expanded={guideOpen}
        onToggle={() => setGuideOpen(!guideOpen)}
      >
        <div className="mxg-guide">
          {GESTURE_STEPS.map((step) => {
            const Icon = step.icon;

            return (
              <div className="mxg-guide-step" key={step.number}>
                <div className="mxg-guide-number">{step.number}</div>

                <div className="mxg-guide-icon">
                  <Icon size={23} />
                </div>

                <div className="mxg-guide-info">
                  <strong>{step.title}</strong>

                  <p>{step.description}</p>
                </div>
              </div>
            );
          })}

          <div className="mxg-guide-tip">
            <ShieldCheck size={18} />

            <div>
              <strong>Accidental movement protection</strong>

              <p>
                Close your hand into a fist to cancel an active grab. Tracking
                loss also restores the original position.
              </p>
            </div>
          </div>
        </div>
      </GrabAccordion>

      {/* =====================================
          FOOTER
      ===================================== */}

      <footer className="mxg-footer">
        <span>
          <ShieldCheck size={13} />
          Local 3D manipulation
        </span>

        <span>MORPHIX SPATIAL ENGINE</span>
      </footer>
    </section>
  );
}
