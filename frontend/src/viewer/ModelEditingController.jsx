import { useState, useEffect, useRef, useMemo, useId } from "react";

import {
  Box,
  Move3D,
  Rotate3D,
  Maximize2,
  Layers,
  Palette,
  Settings2,
  ChevronDown,
  ChevronRight,
  Eye,
  EyeOff,
  Copy,
  Trash2,
  Undo2,
  Redo2,
  RotateCcw,
  Lock,
  Unlock,
  Magnet,
  Upload,
  Image,
  Check,
  X,
  Search,
  Crosshair,
  ArrowDownToLine,
  Sparkles,
  History,
  Pencil,
  SlidersHorizontal,
  Power,
  AlertCircle,
  MousePointer2,
  Focus,
  Ruler,
  ShieldCheck,
  Loader2,
  Clock,
} from "lucide-react";

import { DEFAULT_EDITING_SETTINGS, MATERIAL_PRESETS } from "./useModelEditing";

import "./modelEditing.css";

/* =========================================
   MORPHIX — ADVANCED MODEL EDITING STUDIO
========================================= */

const TRANSFORM_TOOLS = [
  {
    id: "translate",
    label: "Move",
    description: "Position components",
    icon: Move3D,
    color: "#ff6508",
  },
  {
    id: "rotate",
    label: "Rotate",
    description: "Adjust orientation",
    icon: Rotate3D,
    color: "#8b5cf6",
  },
  {
    id: "scale",
    label: "Scale",
    description: "Resize components",
    icon: Maximize2,
    color: "#10b981",
  },
];

const AXES = [
  { id: "x", label: "X", color: "#ef4444" },
  { id: "y", label: "Y", color: "#10b981" },
  { id: "z", label: "Z", color: "#3b82f6" },
];

const STATUS_INFO = {
  idle: ["Ready", "#94a3b8"],
  selected: ["Component selected", "#ff6508"],
  transforming: ["Transforming", "#8b5cf6"],
  transformed: ["Transformation applied", "#10b981"],
  duplicated: ["Component duplicated", "#10b981"],
  deleted: ["Component deleted", "#ef4444"],
  renamed: ["Component renamed", "#10b981"],
  isolated: ["Isolation active", "#8b5cf6"],
  hidden: ["Component hidden", "#64748b"],
  visible: ["Component visible", "#10b981"],
  "material-updated": ["Material updated", "#10b981"],
  "texture-applied": ["Texture applied", "#10b981"],
  "visibility-restored": ["Visibility restored", "#10b981"],
  "all-visible": ["All components visible", "#10b981"],
  undone: ["Action undone", "#f59e0b"],
  redone: ["Action restored", "#10b981"],
  cancelled: ["Action cancelled", "#94a3b8"],
  reset: ["Transformation reset", "#10b981"],
};

const MATERIAL_COLORS = [
  "#ff6508",
  "#ffb675",
  "#ef4444",
  "#ec4899",
  "#8b5cf6",
  "#3b82f6",
  "#06b6d4",
  "#10b981",
  "#f8fafc",
  "#202124",
];

function formatNumber(value, digits = 3) {
  return Number.isFinite(value)
    ? Number(value.toFixed(digits)).toString()
    : "0";
}

/* =========================================
   REUSABLE ACCORDION
========================================= */

function Accordion({
  title,
  icon: Icon,
  badge,
  defaultOpen = false,
  children,
}) {
  const [open, setOpen] = useState(defaultOpen);

  const id = useId();

  return (
    <section className={`mxe-accordion ${open ? "expanded" : ""}`}>
      <button
        type="button"
        className="mxe-accordion-trigger"
        aria-expanded={open}
        aria-controls={id}
        onClick={() => setOpen(!open)}
      >
        <span className="mxe-accordion-title">
          <Icon size={17} />

          <strong>{title}</strong>

          {badge !== undefined && <span className="mxe-count">{badge}</span>}
        </span>

        <ChevronDown size={16} className="mxe-chevron" />
      </button>

      <div
        id={id}
        className="mxe-accordion-content"
        inert={!open ? true : undefined}
      >
        <div className="mxe-accordion-inner">{children}</div>
      </div>
    </section>
  );
}

/* =========================================
   TOGGLE SWITCH
========================================= */

function Toggle({
  icon: Icon,
  label,
  description,
  checked,
  onChange,
  disabled = false,
}) {
  return (
    <div className="mxe-toggle-row">
      <div className="mxe-toggle-icon">
        <Icon size={17} />
      </div>

      <div className="mxe-toggle-info">
        <strong>{label}</strong>
        <small>{description}</small>
      </div>

      <button
        type="button"
        role="switch"
        aria-label={label}
        aria-checked={checked}
        disabled={disabled}
        className={`mxe-switch ${checked ? "checked" : ""}`}
        onClick={() => onChange(!checked)}
      >
        <span />
      </button>
    </div>
  );
}

/* =========================================
   PRECISION NUMBER INPUT
========================================= */

function NumberField({ value, axis, step = 0.1, disabled, onCommit }) {
  const [draft, setDraft] = useState(formatNumber(value));

  const [editing, setEditing] = useState(false);

  const cancelledRef = useRef(false);

  useEffect(() => {
    if (!editing) {
      setDraft(formatNumber(value));
    }
  }, [value, editing]);

  function commit() {
    setEditing(false);

    if (cancelledRef.current) {
      cancelledRef.current = false;
      setDraft(formatNumber(value));
      return;
    }

    if (!draft.trim()) {
      setDraft(formatNumber(value));
      return;
    }

    const number = Number(draft);

    if (!Number.isFinite(number)) {
      setDraft(formatNumber(value));
      return;
    }

    if (number !== value) {
      onCommit(number);
    }

    setDraft(formatNumber(number));
  }

  return (
    <div
      className={`mxe-axis-field ${disabled ? "locked" : ""}`}
      style={{
        "--axis-color": axis.color,
      }}
    >
      <span className="mxe-axis-label">{axis.label}</span>

      <input
        type="number"
        aria-label={`${axis.label} coordinate`}
        value={draft}
        step={step}
        disabled={disabled}
        onFocus={() => setEditing(true)}
        onChange={(event) => setDraft(event.target.value)}
        onBlur={commit}
        onKeyDown={(event) => {
          if (event.key === "Enter") {
            event.currentTarget.blur();
          }

          if (event.key === "Escape") {
            cancelledRef.current = true;
            event.currentTarget.blur();
          }
        }}
      />

      {disabled && <Lock size={12} />}
    </div>
  );
}

/* =========================================
   MATERIAL RANGE CONTROL

   Commit on release instead of creating
   a history entry for every slider movement.
========================================= */

function MaterialSlider({
  label,
  value,
  min = 0,
  max = 1,
  step = 0.01,
  suffix = "%",
  disabled,
  onCommit,
}) {
  const [draft, setDraft] = useState(value);

  const activeRef = useRef(false);
  const draftRef = useRef(value);

  useEffect(() => {
    if (!activeRef.current) {
      draftRef.current = value;
      setDraft(value);
    }
  }, [value]);

  function commit() {
    activeRef.current = false;

    if (draftRef.current !== value) {
      onCommit(draftRef.current);
    }
  }

  const progress = ((draft - min) / (max - min)) * 100;

  return (
    <div className="mxe-slider">
      <label>
        <span>{label}</span>

        <strong>
          {suffix === "%"
            ? `${Math.round(draft * 100)}%`
            : `${formatNumber(draft, 2)}${suffix}`}
        </strong>
      </label>

      <input
        type="range"
        aria-label={label}
        min={min}
        max={max}
        step={step}
        value={draft}
        disabled={disabled}
        style={{
          "--editing-progress": `${progress}%`,
        }}
        onPointerDown={(event) => {
          activeRef.current = true;

          event.currentTarget.setPointerCapture?.(event.pointerId);
        }}
        onChange={(event) => {
          const next = Number(event.target.value);

          activeRef.current = true;
          draftRef.current = next;
          setDraft(next);
        }}
        onPointerUp={commit}
        onPointerCancel={() => {
          activeRef.current = false;
          draftRef.current = value;
          setDraft(value);
        }}
        onKeyUp={commit}
        onBlur={() => {
          if (activeRef.current) commit();
        }}
      />
    </div>
  );
}

/* =========================================
   ANIMATED TRANSFORMATION PREVIEW
========================================= */

function TransformPreview({ mode, selected, enabled, transforming }) {
  return (
    <div
      className={[
        "mxe-preview",
        enabled ? "enabled" : "",
        transforming ? "transforming" : "",
        `mode-${mode}`,
      ].join(" ")}
    >
      <div className="mxe-preview-grid" />
      <div className="mxe-preview-glow" />

      <div className="mxe-preview-header">
        <span className="mxe-preview-tag">
          <Box size={12} />
          TRANSFORM PREVIEW
        </span>

        <span className="mxe-preview-tag">
          <i className={`mxe-live-dot ${enabled ? "active" : ""}`} />

          {enabled ? "READY" : "STANDBY"}
        </span>
      </div>

      <div className="mxe-spatial-stage">
        <div className="mxe-orbit-ring ring-one" />
        <div className="mxe-orbit-ring ring-two" />
        <div className="mxe-orbit-ring ring-three" />

        <div className="mxe-spatial-cube">
          {["front", "back", "left", "right", "top", "bottom"].map((face) => (
            <div key={face} className={`mxe-cube-face ${face}`} />
          ))}
        </div>

        <div className="mxe-spatial-axis axis-x">
          <span>X</span>
        </div>

        <div className="mxe-spatial-axis axis-y">
          <span>Y</span>
        </div>

        <div className="mxe-spatial-axis axis-z">
          <span>Z</span>
        </div>

        <div className="mxe-ground-grid" />
      </div>

      <div className="mxe-preview-caption">
        <strong>{selected?.name || "Select a component"}</strong>

        <small>
          {mode === "translate"
            ? "Translation workspace"
            : mode === "rotate"
              ? "Rotation workspace"
              : "Scaling workspace"}
        </small>
      </div>

      <div className="mxe-preview-coordinates">
        {AXES.map((axis, index) => {
          const values =
            mode === "rotate"
              ? selected?.rotation
              : mode === "scale"
                ? selected?.scale
                : selected?.position;

          return (
            <div
              key={axis.id}
              style={{
                "--axis-color": axis.color,
              }}
            >
              <span>{axis.label}</span>

              <strong>
                {formatNumber(values?.[index] ?? 0)}

                {mode === "rotate" ? "°" : ""}
              </strong>
            </div>
          );
        })}
      </div>
    </div>
  );
}

/* =========================================
   MAIN MODEL EDITING CONTROLLER
========================================= */

export default function ModelEditingController({
  enabled = false,
  onToggle,
  editing = {},
  settings = DEFAULT_EDITING_SETTINGS,
  onSettingsChange,
}) {
  const config = {
    ...DEFAULT_EDITING_SETTINGS,
    ...settings,
  };

  const {
    status = "idle",
    selectedId = null,
    selectedInfo = null,
    components = [],
    history = [],
    historyIndex = -1,
    isolated = false,
    loadingTexture = false,
    error = null,
    canUndo = false,
    canRedo = false,
    isTransforming = false,
  } = editing;

  const [search, setSearch] = useState("");

  const [collapsed, setCollapsed] = useState(new Set());

  const [renaming, setRenaming] = useState(false);

  const [componentName, setComponentName] = useState("");

  const [confirmDelete, setConfirmDelete] = useState(false);

  const [confirmClear, setConfirmClear] = useState(false);

  const [activePreset, setActivePreset] = useState(null);

  const [notification, setNotification] = useState(null);

  const fileRef = useRef(null);

  const notificationTimerRef = useRef(null);

  const hasSelection = Boolean(selectedInfo);

  const locked = !enabled || !hasSelection || isTransforming;

  const material = selectedInfo?.material;

  const materialLocked = locked || !material;

  const [statusLabel, statusColor] = STATUS_INFO[status] || STATUS_INFO.idle;

  useEffect(() => {
    setRenaming(false);
    setConfirmDelete(false);
    setActivePreset(null);

    setComponentName(selectedInfo?.name || "");
  }, [selectedId]);

  useEffect(() => {
    return () => {
      clearTimeout(notificationTimerRef.current);
    };
  }, []);

  function updateSettings(key, value) {
    onSettingsChange?.({
      ...config,
      [key]: value,
    });
  }

  function notify(message, type = "success") {
    clearTimeout(notificationTimerRef.current);

    setNotification({ message, type });

    notificationTimerRef.current = setTimeout(() => {
      setNotification(null);
    }, 3500);
  }

  function perform(
    action,
    message,
    failure = "Unable to apply this operation.",
  ) {
    if (typeof action !== "function") {
      notify("Editing engine is not connected.", "error");

      return false;
    }

    try {
      const result = action();

      if (result === false || result == null) {
        notify(failure, "error");
        return false;
      }

      if (message) notify(message);

      return true;
    } catch (err) {
      notify(err.message || failure, "error");

      return false;
    }
  }

  function toggleCollapsed(id) {
    setCollapsed((previous) => {
      const next = new Set(previous);

      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }

      return next;
    });
  }

  /* =======================================
     SEARCHABLE COMPONENT HIERARCHY
  ======================================= */

  const filteredComponents = useMemo(() => {
    const query = search.trim().toLowerCase();

    if (query) {
      return components.filter((component) =>
        `${component.name} ${component.type}`.toLowerCase().includes(query),
      );
    }

    const componentMap = new Map(
      components.map((component) => [component.id, component]),
    );

    return components.filter((component) => {
      let parentId = component.parentId;

      const visited = new Set();

      while (parentId && !visited.has(parentId)) {
        if (collapsed.has(parentId)) {
          return false;
        }

        visited.add(parentId);

        parentId = componentMap.get(parentId)?.parentId;
      }

      return true;
    });
  }, [components, search, collapsed]);

  function saveName() {
    if (!componentName.trim()) {
      notify("Enter a component name.", "error");

      return;
    }

    if (componentName.trim() === selectedInfo?.name) {
      setRenaming(false);
      return;
    }

    const success = perform(
      () => editing.renameObject?.(componentName),
      "Component renamed.",
    );

    if (success) setRenaming(false);
  }

  async function handleTextureUpload(event) {
    const file = event.target.files?.[0];

    event.target.value = "";

    if (!file || materialLocked) return;

    try {
      const success = await editing.uploadTexture?.(file);

      if (success) {
        notify("Texture applied successfully.");
      } else {
        notify("Texture could not be applied.", "error");
      }
    } catch (err) {
      notify(err.message || "Texture upload failed.", "error");
    }
  }

  function applyMaterialPreset(preset) {
    const success = perform(
      () => editing.applyMaterialPreset?.(preset.id),
      `${preset.name} applied.`,
    );

    if (success) {
      setActivePreset(preset.id);
    }
  }

  function updateMaterial(properties) {
    setActivePreset(null);

    perform(() => editing.updateMaterial?.(properties), null);
  }

  /* =======================================
     MAIN INTERFACE
  ======================================= */

  return (
    <section
      className={[
        "mx-editing-panel",
        enabled ? "enabled" : "",
        isTransforming ? "transforming" : "",
      ].join(" ")}
    >
      {/* HEADER */}

      <header className="mxe-header">
        <div className="mxe-heading">
          <div className="mxe-header-icon">
            <Box size={26} strokeWidth={1.8} />

            <span className="mxe-icon-orbit" />
          </div>

          <div>
            <span className="mxe-eyebrow">MORPHIX CREATIVE ENGINE</span>

            <h3>Model Editing</h3>

            <p>Precision 3D manipulation studio</p>
          </div>
        </div>

        <button
          type="button"
          aria-pressed={enabled}
          disabled={!onToggle}
          className={`mxe-power ${enabled ? "active" : ""}`}
          onClick={() => onToggle?.(!enabled)}
        >
          <Power size={15} />

          {enabled ? "ON" : "OFF"}
        </button>
      </header>

      {/* STATUS */}

      <div className="mxe-status-bar">
        <span
          className="mxe-status"
          style={{
            "--status-color": enabled ? statusColor : "#94a3b8",
          }}
        >
          <i />

          {enabled ? statusLabel : "Editor disabled"}
        </span>

        <span className="mxe-engine-label">
          <Sparkles size={13} />
          Precision Engine
        </span>
      </div>

      <TransformPreview
        mode={config.transformMode}
        selected={selectedInfo}
        enabled={enabled}
        transforming={isTransforming}
      />

      {/* TRANSFORM TOOLS */}

      <section className="mxe-section">
        <div className="mxe-section-heading">
          <Move3D size={17} />
          <h4>Transform Tools</h4>
          <span>WORKSPACE</span>
        </div>

        <div className="mxe-transform-tools">
          {TRANSFORM_TOOLS.map((tool) => {
            const Icon = tool.icon;

            const active = config.transformMode === tool.id;

            return (
              <button
                key={tool.id}
                type="button"
                disabled={!enabled || isTransforming}
                aria-pressed={active}
                className={`mxe-transform-tool ${active ? "selected" : ""}`}
                style={{
                  "--tool-color": tool.color,
                }}
                onClick={() => updateSettings("transformMode", tool.id)}
              >
                <span className="mxe-tool-icon">
                  <Icon size={22} />
                </span>

                <strong>{tool.label}</strong>

                <small>{tool.description}</small>

                {active && (
                  <span className="mxe-tool-check">
                    <Check size={12} />
                  </span>
                )}
              </button>
            );
          })}
        </div>

        <div className="mxe-space-control">
          <span>Transform gizmo space</span>

          <div className="mxe-segmented">
            {["local", "world"].map((space) => (
              <button
                key={space}
                type="button"
                disabled={!enabled || isTransforming}
                className={config.transformSpace === space ? "selected" : ""}
                onClick={() => updateSettings("transformSpace", space)}
              >
                {space === "local" ? "Local" : "World"}
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* COMPONENT HIERARCHY */}

      <Accordion
        title="Component Hierarchy"
        icon={Layers}
        badge={components.length}
        defaultOpen
      >
        <div className="mxe-hierarchy">
          <div className="mxe-search">
            <Search size={16} />

            <input
              type="search"
              placeholder="Search components..."
              aria-label="Search components"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
            />

            {search && (
              <button
                type="button"
                aria-label="Clear search"
                onClick={() => setSearch("")}
              >
                <X size={14} />
              </button>
            )}
          </div>

          <div className="mxe-hierarchy-list">
            {filteredComponents.length === 0 ? (
              <div className="mxe-empty">
                <Layers size={30} />

                <strong>
                  {search
                    ? "No matching components"
                    : "No components available"}
                </strong>

                <small>
                  {search
                    ? "Try another search."
                    : "Load a model to begin editing."}
                </small>
              </div>
            ) : (
              filteredComponents.map((component) => (
                <div
                  key={component.id}
                  className={[
                    "mxe-hierarchy-item",
                    selectedId === component.id ? "selected" : "",
                    !component.visible ? "hidden" : "",
                  ].join(" ")}
                  style={{
                    "--tree-depth": Math.min(component.depth || 0, 8),
                  }}
                >
                  <button
                    type="button"
                    className="mxe-tree-expand"
                    aria-label="Expand or collapse component"
                    disabled={!component.childCount}
                    onClick={() => toggleCollapsed(component.id)}
                  >
                    {component.childCount > 0 &&
                      (collapsed.has(component.id) ? (
                        <ChevronRight size={13} />
                      ) : (
                        <ChevronDown size={13} />
                      ))}
                  </button>

                  <button
                    type="button"
                    disabled={!enabled || isTransforming}
                    className="mxe-component-select"
                    onClick={() => editing.selectObject?.(component.id)}
                  >
                    {component.isMesh ? (
                      <Box size={16} />
                    ) : (
                      <Layers size={16} />
                    )}

                    <span>
                      <strong>{component.name}</strong>
                      <small>{component.type}</small>
                    </span>
                  </button>

                  <button
                    type="button"
                    className="mxe-visibility-button"
                    aria-label={
                      component.visible ? "Hide component" : "Show component"
                    }
                    disabled={!enabled || isolated || isTransforming}
                    onClick={() => editing.toggleVisibility?.(component.id)}
                  >
                    {component.visible ? (
                      <Eye size={15} />
                    ) : (
                      <EyeOff size={15} />
                    )}
                  </button>
                </div>
              ))
            )}
          </div>

          <div className="mxe-hierarchy-footer">
            <span>{filteredComponents.length} components</span>

            <button
              type="button"
              disabled={!enabled || isTransforming}
              onClick={() => editing.showAllObjects?.()}
            >
              <Eye size={13} />
              Show all
            </button>
          </div>
        </div>
      </Accordion>

      {/* SELECTED COMPONENT */}

      {selectedInfo ? (
        <section className="mxe-selection-card">
          <div className="mxe-selection-header">
            <div className="mxe-selection-icon">
              <Box size={24} />
            </div>

            <div className="mxe-selection-info">
              <span>SELECTED COMPONENT</span>

              {renaming ? (
                <div className="mxe-rename-input">
                  <input
                    autoFocus
                    value={componentName}
                    maxLength={100}
                    onChange={(event) => setComponentName(event.target.value)}
                    onKeyDown={(event) => {
                      if (event.key === "Enter") {
                        saveName();
                      }

                      if (event.key === "Escape") {
                        setRenaming(false);
                      }
                    }}
                  />

                  <button
                    type="button"
                    aria-label="Save component name"
                    onClick={saveName}
                  >
                    <Check size={15} />
                  </button>

                  <button
                    type="button"
                    aria-label="Cancel rename"
                    onClick={() => setRenaming(false)}
                  >
                    <X size={15} />
                  </button>
                </div>
              ) : (
                <strong>{selectedInfo.name}</strong>
              )}

              <small>{selectedInfo.type}</small>
            </div>

            <button
              type="button"
              aria-label="Rename component"
              className="mxe-icon-button"
              disabled={locked}
              onClick={() => {
                setComponentName(selectedInfo.name);
                setRenaming(true);
              }}
            >
              <Pencil size={15} />
            </button>
          </div>

          <div className="mxe-selection-metrics">
            <div>
              <span>Vertices</span>

              <strong>{(selectedInfo.vertices || 0).toLocaleString()}</strong>
            </div>

            <div>
              <span>Triangles</span>

              <strong>{(selectedInfo.triangles || 0).toLocaleString()}</strong>
            </div>

            <div>
              <span>Materials</span>

              <strong>{selectedInfo.materialCount || 0}</strong>
            </div>
          </div>

          <div className="mxe-dimensions">
            <div className="mxe-dimensions-title">
              <Ruler size={15} />
              World bounding dimensions
            </div>

            <div className="mxe-dimension-grid">
              {[
                ["Width", "width"],
                ["Height", "height"],
                ["Depth", "depth"],
              ].map(([label, key]) => (
                <div key={key}>
                  <span>{label}</span>

                  <strong>
                    {formatNumber(selectedInfo.dimensions?.[key])}
                  </strong>
                </div>
              ))}
            </div>

            <small>Model units</small>
          </div>
        </section>
      ) : (
        <div className="mxe-selection-empty">
          <div className="mxe-empty-icon">
            <MousePointer2 size={27} />
            <Sparkles size={15} />
          </div>

          <strong>No component selected</strong>

          <p>
            Select an object in the viewport or component hierarchy to unlock
            editing.
          </p>
        </div>
      )}

      {/* PRECISION TRANSFORMATIONS */}

      <Accordion
        title="Precision Transform"
        icon={SlidersHorizontal}
        defaultOpen
      >
        <div className="mxe-precision">
          <div className="mxe-local-notice">
            Numeric values use parent-local coordinates.
          </div>

          {[
            {
              key: "position",
              title: "Position",
              icon: Move3D,
              step: 0.1,
              fallback: [0, 0, 0],
              unit: "Model units",
            },
            {
              key: "rotation",
              title: "Rotation",
              icon: Rotate3D,
              step: 1,
              fallback: [0, 0, 0],
              unit: "Degrees",
            },
            {
              key: "scale",
              title: "Scale",
              icon: Maximize2,
              step: 0.05,
              fallback: [1, 1, 1],
              unit: "Multiplier",
            },
          ].map((group) => {
            const Icon = group.icon;

            return (
              <div className="mxe-transform-group" key={group.key}>
                <div className="mxe-transform-label">
                  <Icon size={16} />

                  <strong>{group.title}</strong>

                  <small>{group.unit}</small>
                </div>

                <div className="mxe-axis-grid">
                  {AXES.map((axis, index) => (
                    <NumberField
                      key={`${selectedId}-${group.key}-${axis.id}`}
                      axis={axis}
                      step={group.step}
                      value={
                        selectedInfo?.[group.key]?.[index] ??
                        group.fallback[index]
                      }
                      disabled={locked || config[`lock${axis.label}`]}
                      onCommit={(value) =>
                        editing.updateAxis?.(group.key, axis.id, value)
                      }
                    />
                  ))}
                </div>
              </div>
            );
          })}

          <Toggle
            icon={Maximize2}
            label="Uniform scaling"
            description="Preserve component proportions"
            checked={config.uniformScale}
            disabled={!enabled || isTransforming}
            onChange={(value) => updateSettings("uniformScale", value)}
          />

          <div className="mxe-quick-transforms">
            <button
              type="button"
              disabled={locked}
              onClick={() =>
                perform(
                  editing.centerObject,
                  "Component centered.",
                  "No position change was applied.",
                )
              }
            >
              <Crosshair size={17} />
              Center
            </button>

            <button
              type="button"
              disabled={locked}
              onClick={() =>
                perform(
                  () => editing.placeOnGround?.(0),
                  "Component placed on ground.",
                  "No position change was applied.",
                )
              }
            >
              <ArrowDownToLine size={17} />
              Ground
            </button>

            <button
              type="button"
              disabled={locked}
              onClick={() =>
                perform(editing.resetTransform, "Transformation reset.")
              }
            >
              <RotateCcw size={17} />
              Reset
            </button>
          </div>
        </div>
      </Accordion>

      {/* AXIS CONSTRAINTS */}

      <Accordion title="Axis Constraints & Snapping" icon={Magnet}>
        <div className="mxe-constraints">
          <div className="mxe-constraint-heading">
            <Lock size={15} />
            Lock transformation axes
          </div>

          <div className="mxe-axis-locks">
            {AXES.map((axis) => {
              const key = `lock${axis.label}`;

              return (
                <button
                  key={axis.id}
                  type="button"
                  disabled={!enabled || isTransforming}
                  aria-pressed={config[key]}
                  className={config[key] ? "locked" : ""}
                  style={{
                    "--axis-color": axis.color,
                  }}
                  onClick={() => updateSettings(key, !config[key])}
                >
                  <strong>{axis.label}</strong>

                  {config[key] ? <Lock size={16} /> : <Unlock size={16} />}

                  <small>{config[key] ? "Locked" : "Free"}</small>
                </button>
              );
            })}
          </div>

          <Toggle
            icon={Magnet}
            label="Precision snapping"
            description="Align transforms to fixed increments"
            checked={config.snapEnabled}
            disabled={!enabled || isTransforming}
            onChange={(value) => updateSettings("snapEnabled", value)}
          />

          {config.snapEnabled && (
            <div className="mxe-snap-settings">
              {[
                {
                  key: "translationSnap",
                  label: "Translation",
                  values: [0.01, 0.05, 0.1, 0.5, 1],
                  suffix: "",
                },
                {
                  key: "rotationSnap",
                  label: "Rotation",
                  values: [5, 15, 30, 45, 90],
                  suffix: "°",
                },
                {
                  key: "scaleSnap",
                  label: "Scaling",
                  values: [0.01, 0.05, 0.1, 0.25, 0.5],
                  suffix: "",
                },
              ].map((item) => (
                <div key={item.key} className="mxe-snap-group">
                  <label>{item.label}</label>

                  <div className="mxe-snap-presets">
                    {item.values.map((value) => (
                      <button
                        key={value}
                        type="button"
                        disabled={!enabled || isTransforming}
                        className={config[item.key] === value ? "selected" : ""}
                        onClick={() => updateSettings(item.key, value)}
                      >
                        {value}
                        {item.suffix}
                      </button>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </Accordion>

      {/* MATERIAL STUDIO */}

      <Accordion title="Material Studio" icon={Palette} defaultOpen>
        <div className="mxe-material-studio">
          <div className="mxe-material-preview">
            <div className="mxe-material-grid" />

            <div
              className="mxe-material-sphere"
              style={{
                "--material-color": material?.color || "#ff6508",

                "--material-shine": 1 - (material?.roughness ?? 0.5),
              }}
            />

            <div className="mxe-material-shadow" />

            <span className="mxe-material-preview-label">
              <Sparkles size={12} />
              STYLIZED MATERIAL PREVIEW
            </span>
          </div>

          {!material && (
            <div className="mxe-notice">
              <AlertCircle size={15} />
              Select a component containing an editable material.
            </div>
          )}

          <div className="mxe-material-heading">
            <Palette size={16} />
            <strong>Material presets</strong>
          </div>

          <div className="mxe-material-presets">
            {MATERIAL_PRESETS.map((preset) => (
              <button
                key={preset.id}
                type="button"
                disabled={materialLocked}
                className={`mxe-material-preset ${
                  activePreset === preset.id ? "selected" : ""
                }`}
                onClick={() => applyMaterialPreset(preset)}
              >
                <span
                  className="mxe-preset-sphere"
                  style={{
                    "--preset-color": preset.color,
                    "--preset-shine": 1 - preset.roughness,
                  }}
                />

                <strong>{preset.name}</strong>

                <small>{Math.round(preset.metalness * 100)}% metallic</small>

                {activePreset === preset.id && (
                  <span className="mxe-preset-check">
                    <Check size={12} />
                  </span>
                )}
              </button>
            ))}
          </div>

          {/* COLOR PALETTE */}

          <div className="mxe-material-heading">
            <Palette size={16} />
            <strong>Surface color</strong>
          </div>

          <div className="mxe-color-grid">
            {MATERIAL_COLORS.map((color) => (
              <button
                key={color}
                type="button"
                aria-label={`Apply color ${color}`}
                disabled={materialLocked || !material?.color}
                className={`mxe-color-swatch ${
                  material?.color?.toLowerCase() === color.toLowerCase()
                    ? "selected"
                    : ""
                }`}
                style={{
                  "--swatch-color": color,
                }}
                onClick={() => {
                  setActivePreset(null);

                  editing.setMaterialColor?.(color);
                }}
              >
                {material?.color?.toLowerCase() === color.toLowerCase() && (
                  <Check size={15} />
                )}
              </button>
            ))}
          </div>

          <div className="mxe-custom-color">
            <span>
              <Palette size={15} />
              Custom color
            </span>

            <div>
              <strong>{material?.color || "—"}</strong>

              <input
                type="color"
                aria-label="Custom material color"
                value={material?.color || "#ff6508"}
                disabled={materialLocked || !material?.color}
                onChange={(event) => {
                  setActivePreset(null);

                  editing.setMaterialColor?.(event.target.value);
                }}
              />
            </div>
          </div>

          {/* PBR CONTROLS */}

          <div className="mxe-material-heading">
            <SlidersHorizontal size={16} />
            <strong>Surface properties</strong>
          </div>

          <MaterialSlider
            key={`${selectedId}-metalness`}
            label="Metalness"
            value={material?.metalness ?? 0}
            disabled={materialLocked || material?.metalness == null}
            onCommit={(value) =>
              updateMaterial({
                metalness: value,
              })
            }
          />

          <MaterialSlider
            key={`${selectedId}-roughness`}
            label="Roughness"
            value={material?.roughness ?? 0.5}
            disabled={materialLocked || material?.roughness == null}
            onCommit={(value) =>
              updateMaterial({
                roughness: value,
              })
            }
          />

          <MaterialSlider
            key={`${selectedId}-opacity`}
            label="Opacity"
            value={material?.opacity ?? 1}
            disabled={materialLocked}
            onCommit={(value) =>
              updateMaterial({
                opacity: value,
              })
            }
          />

          <MaterialSlider
            key={`${selectedId}-emission`}
            label="Emissive intensity"
            value={material?.emissiveIntensity ?? 0}
            min={0}
            max={5}
            step={0.1}
            suffix="×"
            disabled={materialLocked || material?.emissiveIntensity == null}
            onCommit={(value) =>
              updateMaterial({
                emissiveIntensity: value,
              })
            }
          />

          {material?.emissive && (
            <div className="mxe-custom-color">
              <span>
                <Sparkles size={15} />
                Emissive color
              </span>

              <input
                type="color"
                aria-label="Emissive color"
                value={material.emissive}
                disabled={materialLocked}
                onChange={(event) =>
                  updateMaterial({
                    emissive: event.target.value,
                  })
                }
              />
            </div>
          )}

          <Toggle
            icon={Box}
            label="Wireframe material"
            description="Display mesh edges"
            checked={material?.wireframe ?? false}
            disabled={materialLocked}
            onChange={(value) =>
              updateMaterial({
                wireframe: value,
              })
            }
          />

          <div className="mxe-notice">
            <AlertCircle size={15} />
            Properties apply to compatible materials in the selected component.
            The preview sphere is illustrative; the viewport shows the actual
            result.
          </div>
        </div>
      </Accordion>

      {/* TEXTURE MANAGEMENT */}

      <Accordion title="Texture Management" icon={Image}>
        <div className="mxe-texture-studio">
          <input
            ref={fileRef}
            type="file"
            accept="image/png,image/jpeg,image/webp"
            hidden
            onChange={handleTextureUpload}
          />

          <div
            className={`mxe-texture-zone ${
              material?.hasTexture ? "has-texture" : ""
            }`}
          >
            <div className="mxe-texture-icon">
              {loadingTexture ? (
                <Loader2 size={28} className="mxe-spinner" />
              ) : material?.hasTexture ? (
                <Image size={28} />
              ) : (
                <Upload size={28} />
              )}
            </div>

            <strong>
              {loadingTexture
                ? "Processing texture..."
                : material?.hasTexture
                  ? "Texture assigned"
                  : "Upload custom texture"}
            </strong>

            <p>PNG, JPEG or WebP · Maximum 15 MB</p>

            <button
              type="button"
              className="mxe-primary-button"
              disabled={materialLocked || loadingTexture}
              onClick={() => fileRef.current?.click()}
            >
              <Upload size={15} />

              {material?.hasTexture ? "Replace texture" : "Choose texture"}
            </button>
          </div>

          {material?.hasTexture && (
            <button
              type="button"
              className="mxe-remove-texture"
              disabled={materialLocked || loadingTexture}
              onClick={() => perform(editing.removeTexture, "Texture removed.")}
            >
              <Trash2 size={15} />
              Remove texture
            </button>
          )}

          <div className="mxe-notice">
            <ShieldCheck size={15} />
            Textures are processed locally and use the model's existing UV
            coordinates.
          </div>
        </div>
      </Accordion>

      {/* COMPONENT OPERATIONS */}

      <Accordion title="Component Operations" icon={Box} defaultOpen>
        <div className="mxe-operations">
          <div className="mxe-operation-grid">
            <button
              type="button"
              className="mxe-operation-card"
              disabled={locked || isolated}
              onClick={() =>
                perform(editing.duplicateObject, "Component duplicated.")
              }
            >
              <span className="mxe-operation-icon">
                <Copy size={22} />
              </span>

              <strong>Duplicate</strong>

              <small>Create a component copy</small>
            </button>

            <button
              type="button"
              className="mxe-operation-card"
              disabled={locked || isolated}
              onClick={() => editing.toggleVisibility?.()}
            >
              <span className="mxe-operation-icon">
                {selectedInfo?.visible ? (
                  <EyeOff size={22} />
                ) : (
                  <Eye size={22} />
                )}
              </span>

              <strong>{selectedInfo?.visible ? "Hide" : "Show"}</strong>

              <small>Toggle component visibility</small>
            </button>

            <button
              type="button"
              className={`mxe-operation-card ${isolated ? "selected" : ""}`}
              disabled={
                !enabled || isTransforming || (!hasSelection && !isolated)
              }
              onClick={() =>
                isolated
                  ? perform(editing.restoreVisibility, "Isolation ended.")
                  : perform(editing.isolateObject, "Component isolated.")
              }
            >
              <span className="mxe-operation-icon">
                <Focus size={22} />
              </span>

              <strong>{isolated ? "Exit isolation" : "Isolate"}</strong>

              <small>Focus on selected geometry</small>
            </button>

            <button
              type="button"
              className="mxe-operation-card danger"
              disabled={locked || isolated}
              onClick={() => setConfirmDelete(true)}
            >
              <span className="mxe-operation-icon">
                <Trash2 size={22} />
              </span>

              <strong>Delete</strong>

              <small>Remove selected component</small>
            </button>
          </div>

          {confirmDelete && (
            <div className="mxe-confirmation">
              <AlertCircle size={21} />

              <div>
                <strong>Delete component?</strong>

                <p>
                  Remove {selectedInfo?.name} from the model. This can be undone
                  using editing history.
                </p>

                <div className="mxe-confirm-actions">
                  <button type="button" onClick={() => setConfirmDelete(false)}>
                    Cancel
                  </button>

                  <button
                    type="button"
                    className="danger"
                    disabled={locked || isolated}
                    onClick={() => {
                      perform(editing.deleteObject, "Component deleted.");

                      setConfirmDelete(false);
                    }}
                  >
                    Delete component
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      </Accordion>

      {/* EDITING HISTORY */}

      <Accordion
        title="Editing History"
        icon={History}
        badge={history.length}
        defaultOpen
      >
        <div className="mxe-history">
          <div className="mxe-history-actions">
            <button
              type="button"
              disabled={!enabled || !canUndo || isTransforming}
              onClick={() => perform(editing.undo, "Previous action restored.")}
            >
              <Undo2 size={20} />
              Undo
            </button>

            <button
              type="button"
              disabled={!enabled || !canRedo || isTransforming}
              onClick={() => perform(editing.redo, "Action reapplied.")}
            >
              <Redo2 size={20} />
              Redo
            </button>

            <button
              type="button"
              className="danger"
              disabled={!enabled || !history.length || isTransforming}
              onClick={() => setConfirmClear(true)}
            >
              <Trash2 size={20} />
              Clear
            </button>
          </div>

          <div className="mxe-history-summary">
            <div>
              <span>Applied actions</span>
              <strong>{historyIndex + 1}</strong>
            </div>

            <div>
              <span>Redo available</span>

              <strong>{Math.max(0, history.length - historyIndex - 1)}</strong>
            </div>
          </div>

          <div className="mxe-history-list">
            {!history.length ? (
              <div className="mxe-empty">
                <History size={29} />

                <strong>No editing history</strong>

                <small>Model changes will appear here.</small>
              </div>
            ) : (
              [...history]
                .map((action, index) => ({
                  ...action,
                  index,
                }))
                .reverse()
                .map((action) => {
                  const applied = action.index <= historyIndex;

                  const current = action.index === historyIndex;

                  return (
                    <div
                      key={action.id}
                      className={[
                        "mxe-history-item",
                        applied ? "applied" : "undone",
                        current ? "current" : "",
                      ].join(" ")}
                    >
                      <span className="mxe-history-dot">
                        {applied ? <Check size={12} /> : <Undo2 size={12} />}
                      </span>

                      <div className="mxe-history-info">
                        <strong>{action.label}</strong>

                        <small>
                          <Clock size={11} />

                          {new Date(action.timestamp).toLocaleTimeString([], {
                            hour: "2-digit",
                            minute: "2-digit",
                          })}
                        </small>
                      </div>

                      <span className="mxe-history-type">
                        {current ? "Current" : applied ? "Applied" : "Undone"}
                      </span>
                    </div>
                  );
                })
            )}
          </div>

          {confirmClear && (
            <div className="mxe-confirmation">
              <AlertCircle size={20} />

              <div>
                <strong>Clear editing history?</strong>

                <p>
                  Current model changes will remain, but previous undo and redo
                  actions will no longer be available.
                </p>

                <div className="mxe-confirm-actions">
                  <button type="button" onClick={() => setConfirmClear(false)}>
                    Cancel
                  </button>

                  <button
                    type="button"
                    className="danger"
                    onClick={() => {
                      perform(editing.clearHistory, "Editing history cleared.");

                      setConfirmClear(false);
                    }}
                  >
                    Clear history
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      </Accordion>

      {/* EDITOR SETTINGS */}

      <Accordion title="Editor Settings" icon={Settings2}>
        <div className="mxe-settings">
          <div className="mxe-setting-label">
            <History size={16} />

            <div>
              <strong>History capacity</strong>

              <small>Maximum retained editing actions</small>
            </div>
          </div>

          <div className="mxe-snap-presets">
            {[20, 50, 100, 150, 200].map((limit) => (
              <button
                key={limit}
                type="button"
                disabled={!enabled}
                className={config.historyLimit === limit ? "selected" : ""}
                onClick={() => updateSettings("historyLimit", limit)}
              >
                {limit}
              </button>
            ))}
          </div>

          <button
            type="button"
            className="mxe-reset-settings"
            disabled={!enabled || isTransforming}
            onClick={() => {
              onSettingsChange?.({
                ...DEFAULT_EDITING_SETTINGS,
              });

              notify("Editor settings restored.");
            }}
          >
            <RotateCcw size={16} />
            Restore default settings
          </button>
        </div>
      </Accordion>

      {/* ENGINE ERROR */}

      {error && (
        <div className="mxe-notification error" role="alert">
          <AlertCircle size={18} />

          <span>{error}</span>

          <button
            type="button"
            aria-label="Dismiss error"
            onClick={() => editing.clearError?.()}
          >
            <X size={15} />
          </button>
        </div>
      )}

      {/* ACTION NOTIFICATION */}

      {notification && (
        <div
          role="status"
          className={`mxe-notification ${
            notification.type === "error" ? "error" : ""
          }`}
        >
          {notification.type === "error" ? (
            <AlertCircle size={18} />
          ) : (
            <Check size={18} />
          )}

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

      {/* FOOTER */}

      <footer className="mxe-footer">
        <span>
          <ShieldCheck size={13} />
          Local editing engine
        </span>

        <span>MORPHIX EDITOR</span>
      </footer>
    </section>
  );
}
