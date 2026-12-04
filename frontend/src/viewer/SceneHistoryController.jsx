import { useState, useEffect, useMemo, useRef, useId } from "react";

import {
  History,
  Clock,
  Save,
  GitBranch,
  GitCompare,
  Layers,
  Database,
  HardDrive,
  RotateCcw,
  Undo2,
  Redo2,
  Pin,
  PinOff,
  Trash2,
  Copy,
  Download,
  Upload,
  Search,
  ChevronDown,
  ChevronRight,
  CheckCircle2,
  AlertTriangle,
  Settings2,
  ShieldCheck,
  Activity,
  Timer,
  Zap,
  X,
  Plus,
  Pencil,
  Camera,
  Sun,
  Palette,
  Box,
  Eye,
  FileJson,
  RefreshCw,
  ArrowRight,
  Power,
  FolderOpen,
  Archive,
  Sparkles,
  CircleDot,
  SlidersHorizontal,
} from "lucide-react";

import { DEFAULT_HISTORY_SETTINGS, VERSION_TYPES } from "./useSceneHistory";

import "./sceneHistory.css";

/* =========================================
   MORPHIX — SCENE HISTORY STUDIO
========================================= */

const EMPTY_STATISTICS = {
  totalVersions: 0,
  automaticVersions: 0,
  manualVersions: 0,
  pinnedVersions: 0,
  importedVersions: 0,
  storageBytes: 0,
  capacity: 30,
  capacityPercentage: 0,
  undoSteps: 0,
  redoSteps: 0,
};

const TYPE_ICONS = {
  manual: Save,
  automatic: Timer,
  editing: Layers,
  restored: RotateCcw,
  imported: FileJson,
};

const STATUS_LABELS = {
  ready: "Ready",
  saved: "Checkpoint saved",
  "auto-saved": "Automatically saved",
  restoring: "Restoring scene",
  restored: "Version restored",
  "partially-restored": "Partially restored",
  undone: "Undo completed",
  redone: "Redo completed",
  "partial-undo": "Partial undo",
  "partial-redo": "Partial redo",
  renamed: "Version renamed",
  pinned: "Version pinned",
  unpinned: "Version unpinned",
  deleted: "Version deleted",
  duplicated: "Version duplicated",
  compared: "Comparison ready",
  exported: "Export requested",
  imported: "History imported",
  error: "Action failed",
};

/* =========================================
   FORMATTERS
========================================= */

function formatDate(value) {
  if (!value) return "Not saved yet";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "Unknown date";
  }

  return date.toLocaleString([], {
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function formatRelativeTime(value) {
  if (!value) return "Never";

  const timestamp = new Date(value).getTime();

  if (!Number.isFinite(timestamp)) {
    return "Unknown";
  }

  const seconds = Math.max(0, Math.floor((Date.now() - timestamp) / 1000));

  if (seconds < 10) return "Just now";

  if (seconds < 60) return `${seconds}s ago`;

  if (seconds < 3600) {
    return `${Math.floor(seconds / 60)}m ago`;
  }

  if (seconds < 86400) {
    return `${Math.floor(seconds / 3600)}h ago`;
  }

  return `${Math.floor(seconds / 86400)}d ago`;
}

function formatBytes(bytes = 0) {
  if (bytes < 1024) {
    return `${bytes} B`;
  }

  if (bytes < 1024 * 1024) {
    return `${(bytes / 1024).toFixed(1)} KB`;
  }

  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function formatCountdown(seconds) {
  const safe = Math.max(0, seconds);

  const minutes = Math.floor(safe / 60);

  const remainder = safe % 60;

  return `${String(minutes).padStart(2, "0")}:${String(remainder).padStart(
    2,
    "0",
  )}`;
}

function getVersionType(type) {
  return VERSION_TYPES.find((item) => item.id === type) || VERSION_TYPES[0];
}

/* =========================================
   ANIMATED ACCORDION
========================================= */

function Accordion({
  title,
  icon: Icon,
  count,
  children,
  defaultOpen = false,
}) {
  const [open, setOpen] = useState(defaultOpen);

  const id = useId();

  return (
    <section className={`mxh-accordion ${open ? "expanded" : ""}`}>
      <button
        type="button"
        className="mxh-accordion-trigger"
        aria-expanded={open}
        aria-controls={id}
        onClick={() => setOpen(!open)}
      >
        <span className="mxh-accordion-title">
          <Icon size={17} />

          <strong>{title}</strong>

          {count !== undefined && <span className="mxh-count">{count}</span>}
        </span>

        <ChevronDown size={16} className="mxh-chevron" />
      </button>

      <div id={id} className="mxh-accordion-content" aria-hidden={!open}>
        <div className="mxh-accordion-inner">
          {open && <div className="mxh-accordion-body">{children}</div>}
        </div>
      </div>
    </section>
  );
}

/* =========================================
   TOGGLE CONTROL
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
    <div className="mxh-toggle-row">
      <div className="mxh-toggle-icon">{Icon && <Icon size={16} />}</div>

      <div className="mxh-toggle-info">
        <strong>{label}</strong>

        {description && <small>{description}</small>}
      </div>

      <button
        type="button"
        role="switch"
        aria-label={label}
        aria-checked={Boolean(checked)}
        disabled={disabled}
        className={`mxh-switch ${checked ? "checked" : ""}`}
        onClick={() => onChange?.(!checked)}
      >
        <span />
      </button>
    </div>
  );
}

/* =========================================
   RANGE CONTROL
========================================= */

function RangeControl({
  label,
  value,
  min,
  max,
  step = 1,
  suffix = "",
  onChange,
  disabled = false,
}) {
  const id = useId();

  const [draft, setDraft] = useState(value);

  useEffect(() => {
    setDraft(value);
  }, [value]);

  const percentage = ((draft - min) / (max - min)) * 100;

  function commit(next = draft) {
    if (next !== value) {
      onChange?.(next);
    }
  }

  return (
    <div className="mxh-range">
      <label htmlFor={id}>
        <span>{label}</span>

        <strong>
          {draft}
          {suffix}
        </strong>
      </label>

      <input
        id={id}
        type="range"
        min={min}
        max={max}
        step={step}
        value={draft}
        disabled={disabled}
        style={{
          "--history-progress": `${percentage}%`,
        }}
        onChange={(event) => setDraft(Number(event.target.value))}
        onPointerUp={(event) => commit(Number(event.currentTarget.value))}
        onKeyUp={(event) => commit(Number(event.currentTarget.value))}
        onBlur={(event) => commit(Number(event.currentTarget.value))}
      />

      <div className="mxh-range-limits">
        <span>
          {min}
          {suffix}
        </span>

        <span>
          {max}
          {suffix}
        </span>
      </div>
    </div>
  );
}

/* =========================================
   METRIC CARD
========================================= */

function Metric({ icon: Icon, label, value, description, color = "#ff6508" }) {
  return (
    <div
      className="mxh-metric"
      style={{
        "--metric-color": color,
      }}
    >
      <div className="mxh-metric-label">
        <Icon size={15} />

        <span>{label}</span>
      </div>

      <strong>{value}</strong>

      {description && <small>{description}</small>}
    </div>
  );
}

/* =========================================
   CINEMATIC VERSION VISUALIZATION
========================================= */

function HistoryPreview({
  enabled,
  versions,
  restoring,
  autoSave,
  countdown,
  activeVersion,
}) {
  const visibleVersions = versions.slice(0, 5);

  return (
    <div
      className={`mxh-preview ${
        enabled ? "active" : ""
      } ${restoring ? "restoring" : ""}`}
    >
      <div className="mxh-preview-grid" />

      <div className="mxh-preview-glow" />

      <div className="mxh-preview-header">
        <span className="mxh-preview-tag">
          <GitBranch size={13} />
          SCENE VERSION ENGINE
        </span>

        <span className={`mxh-preview-status ${enabled ? "active" : ""}`}>
          <i />

          {restoring ? "RESTORING" : enabled ? "ACTIVE" : "STANDBY"}
        </span>
      </div>

      <div className="mxh-version-stage" aria-hidden="true">
        <div className="mxh-orbit orbit-one" />

        <div className="mxh-orbit orbit-two" />

        <div className="mxh-orbit orbit-three" />

        <div className="mxh-history-core">
          <div className="mxh-core-pulse" />

          <div className="mxh-core-inner">
            <History size={35} />
          </div>
        </div>

        {visibleVersions.map((version, index) => {
          const angle =
            (index / visibleVersions.length) * Math.PI * 2 - Math.PI / 2;

          const type = getVersionType(version.type);

          const Icon = TYPE_ICONS[version.type] || Save;

          return (
            <div
              key={version.id}
              className="mxh-orbit-version"
              style={{
                left: `${50 + Math.cos(angle) * 36}%`,
                top: `${50 + Math.sin(angle) * 36}%`,
                "--version-color": type.color,
                "--version-delay": `${index * 100}ms`,
              }}
            >
              <Icon size={17} />

              {version.pinned && <Pin size={9} className="mxh-orbit-pin" />}
            </div>
          );
        })}

        {!visibleVersions.length && (
          <>
            <div className="mxh-empty-node node-one">
              <Save size={16} />
            </div>

            <div className="mxh-empty-node node-two">
              <Layers size={16} />
            </div>

            <div className="mxh-empty-node node-three">
              <Archive size={16} />
            </div>
          </>
        )}
      </div>

      <div className="mxh-preview-caption">
        <strong>
          {restoring
            ? "Restoring your workspace"
            : activeVersion?.name || "Every change matters"}
        </strong>

        <small>
          {versions.length
            ? `${versions.length} scene checkpoints available`
            : "Create your first scene checkpoint"}
        </small>
      </div>

      <div className="mxh-preview-metrics">
        <div>
          <Layers size={15} />

          <strong>{versions.length}</strong>

          <small>Versions</small>
        </div>

        <div>
          <Pin size={15} />

          <strong>{versions.filter((version) => version.pinned).length}</strong>

          <small>Pinned</small>
        </div>

        <div>
          <Timer size={15} />

          <strong>
            {enabled && autoSave && countdown !== null
              ? formatCountdown(countdown)
              : "—"}
          </strong>

          <small>Next save</small>
        </div>
      </div>
    </div>
  );
}

/* =========================================
   VERSION TIMELINE CARD
========================================= */

function VersionCard({
  version,
  active,
  expanded,
  disabled,
  onExpand,
  onRestore,
  onPin,
  onDuplicate,
  onCompare,
  onExport,
  onDelete,
  onRename,
  onDescriptionChange,
}) {
  const [editing, setEditing] = useState(false);

  const [name, setName] = useState(version.name);

  const [description, setDescription] = useState(version.description || "");

  const type = getVersionType(version.type);

  const Icon = TYPE_ICONS[version.type] || Save;

  useEffect(() => {
    if (!editing) {
      setName(version.name);

      setDescription(version.description || "");
    }
  }, [version.name, version.description, editing]);

  function saveDetails(event) {
    event.preventDefault();

    if (!name.trim()) return;

    const renamed = onRename?.(name.trim());

    if (renamed === false) return;

    onDescriptionChange?.(description);

    setEditing(false);
  }

  return (
    <article
      className={`mxh-version-card ${
        active ? "current" : ""
      } ${version.pinned ? "pinned" : ""} ${expanded ? "expanded" : ""}`}
      style={{
        "--version-color": type.color,
      }}
    >
      <div className="mxh-timeline-marker">
        <Icon size={15} />
      </div>

      <div className="mxh-version-content">
        <button
          type="button"
          className="mxh-version-heading"
          onClick={onExpand}
          aria-expanded={expanded}
        >
          <div className="mxh-version-title">
            <strong>{version.name}</strong>

            <div className="mxh-version-badges">
              <span className="mxh-type-badge">{type.name}</span>

              {active && (
                <span className="mxh-current-badge">
                  <CheckCircle2 size={10} />
                  Last applied/saved
                </span>
              )}

              {version.pinned && (
                <span className="mxh-pinned-badge">
                  <Pin size={10} />
                  Pinned
                </span>
              )}
            </div>
          </div>

          <ChevronRight size={16} className="mxh-version-chevron" />
        </button>

        <div className="mxh-version-meta">
          <span>
            <Clock size={11} />
            {formatRelativeTime(version.createdAt)}
          </span>

          <span>
            <Box size={11} />
            {version.snapshot?.objects?.length || 0} objects
          </span>
        </div>

        {expanded && (
          <div className="mxh-version-details">
            {editing ? (
              <form className="mxh-version-edit" onSubmit={saveDetails}>
                <label>
                  Version name
                  <input
                    value={name}
                    maxLength={100}
                    required
                    onChange={(event) => setName(event.target.value)}
                  />
                </label>

                <label>
                  Description
                  <textarea
                    value={description}
                    maxLength={1000}
                    rows={3}
                    onChange={(event) => setDescription(event.target.value)}
                  />
                </label>

                <div className="mxh-inline-actions">
                  <button
                    type="submit"
                    className="mxh-primary-button"
                    disabled={disabled || !name.trim()}
                  >
                    <CheckCircle2 size={14} />
                    Save changes
                  </button>

                  <button
                    type="button"
                    className="mxh-secondary-button"
                    onClick={() => setEditing(false)}
                  >
                    Cancel
                  </button>
                </div>
              </form>
            ) : (
              <>
                <p className="mxh-version-description">
                  {version.description || "No description added."}
                </p>

                <div className="mxh-version-detail-grid">
                  <div>
                    <small>Created by</small>

                    <strong>{version.author || "Designer"}</strong>
                  </div>

                  <div>
                    <small>Created at</small>

                    <strong>{formatDate(version.createdAt)}</strong>
                  </div>
                </div>

                <div className="mxh-snapshot-features">
                  {version.snapshot?.camera && (
                    <span>
                      <Camera size={12} />
                      Camera
                    </span>
                  )}

                  {version.snapshot?.lighting && (
                    <span>
                      <Sun size={12} />
                      Lighting
                    </span>
                  )}

                  {version.snapshot?.annotations !== null &&
                    version.snapshot?.annotations !== undefined && (
                      <span>
                        <Pencil size={12} />
                        Annotations
                      </span>
                    )}

                  {version.snapshot?.objects?.some(
                    (object) => object.materials?.length,
                  ) && (
                    <span>
                      <Palette size={12} />
                      Materials
                    </span>
                  )}
                </div>

                <button
                  type="button"
                  className="mxh-restore-button"
                  disabled={disabled}
                  onClick={onRestore}
                >
                  <RotateCcw size={15} />
                  Restore this version
                  <ArrowRight size={14} />
                </button>

                <div className="mxh-version-actions">
                  <button
                    type="button"
                    title="Edit version"
                    aria-label="Edit version"
                    disabled={disabled}
                    onClick={() => setEditing(true)}
                  >
                    <Pencil size={15} />
                  </button>

                  <button
                    type="button"
                    title={version.pinned ? "Unpin" : "Pin"}
                    aria-label={
                      version.pinned ? "Unpin version" : "Pin version"
                    }
                    className={version.pinned ? "selected" : ""}
                    disabled={disabled}
                    onClick={onPin}
                  >
                    {version.pinned ? <PinOff size={15} /> : <Pin size={15} />}
                  </button>

                  <button
                    type="button"
                    title="Duplicate version"
                    aria-label="Duplicate version"
                    disabled={disabled}
                    onClick={onDuplicate}
                  >
                    <Copy size={15} />
                  </button>

                  <button
                    type="button"
                    title="Compare with current scene"
                    aria-label="Compare with current scene"
                    disabled={disabled}
                    onClick={onCompare}
                  >
                    <GitCompare size={15} />
                  </button>

                  <button
                    type="button"
                    title="Export version"
                    aria-label="Export version"
                    disabled={disabled}
                    onClick={onExport}
                  >
                    <Download size={15} />
                  </button>

                  <button
                    type="button"
                    className="danger"
                    title={
                      version.pinned
                        ? "Unpin before deleting"
                        : "Delete version"
                    }
                    aria-label="Delete version"
                    disabled={disabled || version.pinned}
                    onClick={onDelete}
                  >
                    <Trash2 size={15} />
                  </button>
                </div>
              </>
            )}
          </div>
        )}
      </div>
    </article>
  );
}

/* =========================================
   COMPARISON DASHBOARD
========================================= */

function ComparisonDashboard({ comparison, onClose }) {
  const [showDetails, setShowDetails] = useState(false);

  if (!comparison) return null;

  const added = comparison.added || [];

  const removed = comparison.removed || [];

  const modified = comparison.modified || [];

  const total = Math.max(1, added.length + removed.length + modified.length);

  const moduleChanges = [
    {
      label: "Camera",
      icon: Camera,
      changed: comparison.cameraChanged,
    },
    {
      label: "Lighting",
      icon: Sun,
      changed: comparison.lightingChanged,
    },
    {
      label: "Annotations",
      icon: Pencil,
      changed: comparison.annotationsChanged,
    },
    {
      label: "Viewer settings",
      icon: Settings2,
      changed: comparison.viewerSettingsChanged,
    },
    {
      label: "Selection",
      icon: Eye,
      changed: comparison.selectionChanged,
    },
  ];

  return (
    <div className="mxh-comparison">
      <div className="mxh-comparison-heading">
        <div>
          <GitCompare size={19} />

          <strong>Version differences</strong>
        </div>

        <button
          type="button"
          className="mxh-icon-button"
          aria-label="Close comparison"
          onClick={onClose}
        >
          <X size={16} />
        </button>
      </div>

      <div className="mxh-comparison-versions">
        <div>
          <small>BASE VERSION</small>

          <strong>{comparison.first?.name}</strong>
        </div>

        <ArrowRight size={18} />

        <div>
          <small>TARGET VERSION</small>

          <strong>{comparison.second?.name}</strong>
        </div>
      </div>

      <div className="mxh-difference-total">
        <Activity size={20} />

        <div>
          <strong>{comparison.totalChanges || 0}</strong>

          <small>Detected differences</small>
        </div>
      </div>

      <div className="mxh-difference-grid">
        <div className="added">
          <Plus size={15} />

          <strong>{added.length}</strong>

          <small>Added</small>
        </div>

        <div className="removed">
          <Trash2 size={15} />

          <strong>{removed.length}</strong>

          <small>Removed</small>
        </div>

        <div className="modified">
          <Pencil size={15} />

          <strong>{modified.length}</strong>

          <small>Modified</small>
        </div>
      </div>

      <div
        className="mxh-difference-bar"
        aria-label="Distribution of object changes"
      >
        <span
          className="added"
          style={{
            width: `${(added.length / total) * 100}%`,
          }}
        />

        <span
          className="removed"
          style={{
            width: `${(removed.length / total) * 100}%`,
          }}
        />

        <span
          className="modified"
          style={{
            width: `${(modified.length / total) * 100}%`,
          }}
        />
      </div>

      <div className="mxh-comparison-stats">
        {[
          ["Transforms", comparison.transformChanges],
          ["Materials", comparison.materialChanges],
          ["Visibility", comparison.visibilityChanges],
          ["Hierarchy", comparison.hierarchyChanges],
          ["Unchanged", comparison.unchangedObjects],
        ].map(([label, value]) => (
          <div key={label}>
            <span>{label}</span>

            <strong>{value || 0}</strong>
          </div>
        ))}
      </div>

      <div className="mxh-module-changes">
        {moduleChanges.map(({ label, icon: Icon, changed }) => (
          <div key={label} className={changed ? "changed" : ""}>
            <Icon size={15} />

            <span>{label}</span>

            <small>{changed ? "Changed" : "Unchanged"}</small>
          </div>
        ))}
      </div>

      <button
        type="button"
        className="mxh-secondary-button"
        aria-expanded={showDetails}
        onClick={() => setShowDetails(!showDetails)}
      >
        <Layers size={15} />

        {showDetails
          ? "Hide component differences"
          : "View component differences"}

        <ChevronDown size={14} />
      </button>

      {showDetails && (
        <div className="mxh-component-differences">
          {[
            {
              type: "added",
              items: added,
              label: "Added",
            },
            {
              type: "removed",
              items: removed,
              label: "Removed",
            },
            {
              type: "modified",
              items: modified,
              label: "Modified",
            },
          ].map(({ type, items, label }) =>
            items.map((object) => (
              <div
                key={`${type}-${object.id}`}
                className={`mxh-component-change ${type}`}
              >
                <Box size={15} />

                <div>
                  <strong>{object.name || "Unnamed component"}</strong>

                  <small>{object.changes?.join(", ") || label}</small>
                </div>
              </div>
            )),
          )}

          {!added.length && !removed.length && !modified.length && (
            <div className="mxh-empty-state">
              <CheckCircle2 size={25} />

              <strong>No component differences</strong>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

/* =========================================
   CONFIRMATION PANEL
========================================= */

function Confirmation({
  title,
  description,
  danger = false,
  busy = false,
  confirmLabel = "Confirm",
  onConfirm,
  onCancel,
}) {
  return (
    <div className={`mxh-confirmation ${danger ? "danger" : ""}`} role="alert">
      <div className="mxh-confirmation-icon">
        <AlertTriangle size={20} />
      </div>

      <div className="mxh-confirmation-body">
        <strong>{title}</strong>

        <p>{description}</p>

        <div className="mxh-inline-actions">
          <button
            type="button"
            className={danger ? "mxh-danger-button" : "mxh-primary-button"}
            disabled={busy}
            onClick={onConfirm}
          >
            {busy ? (
              <RefreshCw size={14} className="mxh-spinning" />
            ) : (
              <CheckCircle2 size={14} />
            )}

            {busy ? "Processing..." : confirmLabel}
          </button>

          <button
            type="button"
            className="mxh-secondary-button"
            disabled={busy}
            onClick={onCancel}
          >
            Cancel
          </button>
        </div>
      </div>
    </div>
  );
}

/* =========================================
   MAIN SCENE HISTORY CONTROLLER
========================================= */

export default function SceneHistoryController({
  history = {},
  modelReady = false,
  onToggle,
}) {
  const settings = {
    ...DEFAULT_HISTORY_SETTINGS,
    ...history.settings,
  };

  const enabled = Boolean(history.enabled ?? settings.enabled);

  const versions = history.versions || [];

  const statistics = {
    ...EMPTY_STATISTICS,
    ...history.statistics,
  };

  const restoring = Boolean(history.restoring);

  const [search, setSearch] = useState("");

  const [filter, setFilter] = useState("all");

  const [sort, setSort] = useState("newest");

  const [expandedId, setExpandedId] = useState(null);

  const [showCreate, setShowCreate] = useState(false);

  const [versionName, setVersionName] = useState("");

  const [versionDescription, setVersionDescription] = useState("");

  const [firstVersion, setFirstVersion] = useState("");

  const [secondVersion, setSecondVersion] = useState("");

  const [notification, setNotification] = useState(null);

  const [confirmation, setConfirmation] = useState(null);

  const [busy, setBusy] = useState(false);

  const [now, setNow] = useState(Date.now());

  const importRef = useRef(null);

  const notificationTimer = useRef(null);

  const busyRef = useRef(false);

  const formId = useId();

  const unavailable = !enabled || restoring || busy;

  /* =======================================
     LIVE CLOCK
  ======================================= */

  useEffect(() => {
    if (!enabled) return;

    setNow(Date.now());

    const timer = setInterval(() => {
      setNow(Date.now());
    }, 1000);

    return () => clearInterval(timer);
  }, [enabled]);

  useEffect(() => {
    return () => {
      clearTimeout(notificationTimer.current);
    };
  }, []);

  const countdown = history.nextAutoSaveAt
    ? Math.max(0, Math.ceil((history.nextAutoSaveAt - now) / 1000))
    : null;

  const autoSaveProgress =
    countdown === null
      ? 0
      : Math.max(
          0,
          Math.min(100, 100 - (countdown / settings.autoSaveInterval) * 100),
        );

  /* =======================================
     FILTER / SORT
  ======================================= */

  const filteredVersions = useMemo(() => {
    const query = search.trim().toLowerCase();

    let items = versions.filter((version) => {
      const matchesFilter =
        filter === "all" ||
        (filter === "pinned" && version.pinned) ||
        version.type === filter;

      const text = [
        version.name,
        version.description,
        version.author,
        version.type,
      ]
        .join(" ")
        .toLowerCase();

      return matchesFilter && text.includes(query);
    });

    items = [...items].sort((first, second) => {
      if (sort === "name") {
        return String(first.name).localeCompare(String(second.name));
      }

      if (sort === "pinned") {
        return (
          Number(Boolean(second.pinned)) - Number(Boolean(first.pinned)) ||
          new Date(second.createdAt) - new Date(first.createdAt)
        );
      }

      return sort === "oldest"
        ? new Date(first.createdAt) - new Date(second.createdAt)
        : new Date(second.createdAt) - new Date(first.createdAt);
    });

    return items;
  }, [versions, search, filter, sort]);

  useEffect(() => {
    const ids = new Set(versions.map((version) => version.id));

    if (firstVersion && !ids.has(firstVersion)) {
      setFirstVersion("");
    }

    if (
      secondVersion &&
      secondVersion !== "current" &&
      !ids.has(secondVersion)
    ) {
      setSecondVersion("");
    }

    if (expandedId && !ids.has(expandedId)) {
      setExpandedId(null);
    }
  }, [versions, firstVersion, secondVersion, expandedId]);

  /* =======================================
     NOTIFICATIONS
  ======================================= */

  function notify(message, type = "success") {
    clearTimeout(notificationTimer.current);

    setNotification({
      message,
      type,
    });

    notificationTimer.current = setTimeout(() => {
      setNotification(null);
    }, 4500);
  }

  async function perform(action, message) {
    if (typeof action !== "function") {
      notify("This feature is not connected yet.", "error");

      return false;
    }

    if (busyRef.current) return false;

    busyRef.current = true;

    setBusy(true);

    try {
      const result = await action();

      if (
        result === false ||
        result === null ||
        result === undefined ||
        result?.success === false
      ) {
        notify(
          result?.error || "Action failed. Check the history status.",
          "error",
        );

        return false;
      }

      if (result?.partial) {
        notify("Partially restored. Review the warnings.", "warning");
      } else if (message) {
        notify(message);
      }

      return result;
    } catch (error) {
      notify(error.message || "Unexpected error.", "error");

      return false;
    } finally {
      busyRef.current = false;

      setBusy(false);
    }
  }

  function changeSettings(changes) {
    if (!history.updateSettings) {
      notify("History settings are not connected.", "error");

      return;
    }

    history.updateSettings(changes);
  }

  function toggleHistory() {
    if (onToggle) {
      onToggle(!enabled);
    } else {
      changeSettings({
        enabled: !enabled,
      });
    }
  }

  /* =======================================
     CREATE CHECKPOINT
  ======================================= */

  async function createCheckpoint(event) {
    event.preventDefault();

    if (!modelReady || unavailable) return;

    const result = await perform(
      history.saveVersion
        ? () =>
            history.saveVersion({
              name: versionName.trim() || `Checkpoint ${versions.length + 1}`,

              description: versionDescription.trim(),

              type: "manual",

              force: true,
            })
        : null,

      "Scene checkpoint created.",
    );

    if (result) {
      setVersionName("");

      setVersionDescription("");

      setShowCreate(false);

      setExpandedId(result.id);
    }
  }

  /* =======================================
     CONFIRM DESTRUCTIVE ACTIONS
  ======================================= */

  function requestRestore(version) {
    setConfirmation({
      title: "Restore scene version?",

      description:
        `Apply the saved properties from "${version.name}". ` +
        "Deleted geometry and unavailable textures may not be recoverable.",

      confirmLabel: "Restore version",

      action: history.restoreVersion
        ? () => history.restoreVersion(version.id)
        : null,

      message: "Scene version restored.",
    });
  }

  function requestDelete(version) {
    setConfirmation({
      title: "Delete checkpoint?",

      description: `"${version.name}" will be removed from the version history.`,

      danger: true,

      confirmLabel: "Delete version",

      action: history.deleteVersion
        ? () => history.deleteVersion(version.id)
        : null,

      message: "Checkpoint deleted.",
    });
  }

  async function confirmAction() {
    if (!confirmation) return;

    const result = await perform(confirmation.action, confirmation.message);

    if (result) {
      setConfirmation(null);
    }
  }

  /* =======================================
     COMPARE VERSIONS
  ======================================= */

  async function compareSelectedVersions() {
    if (!firstVersion || !secondVersion || firstVersion === secondVersion) {
      return;
    }

    if (secondVersion === "current") {
      await perform(
        history.compareWithCurrent
          ? () => history.compareWithCurrent(firstVersion)
          : null,

        "Scene comparison ready.",
      );
    } else {
      await perform(
        history.compareVersions
          ? () => history.compareVersions(firstVersion, secondVersion)
          : null,

        "Version comparison ready.",
      );
    }
  }

  /* =======================================
     IMPORT HISTORY
  ======================================= */

  async function importFile(event) {
    const file = event.target.files?.[0];

    event.target.value = "";

    if (!file) return;

    const result = await perform(
      history.importHistory ? () => history.importHistory(file) : null,
    );

    if (result) {
      notify(`${result.count || 0} scene versions imported.`);
    }
  }

  /* =======================================
     MAIN INTERFACE
  ======================================= */

  return (
    <section
      className={`mx-scene-history-panel ${
        enabled ? "enabled" : ""
      } ${restoring ? "restoring" : ""}`}
    >
      {/* HEADER */}

      <header className="mxh-header">
        <div className="mxh-heading">
          <div className="mxh-header-icon">
            <div className="mxh-icon-orbit" />

            <History size={24} />
          </div>

          <div>
            <span className="mxh-eyebrow">MORPHIX VERSION ENGINE</span>

            <h3>Scene History</h3>

            <p>Capture. Compare. Restore.</p>
          </div>
        </div>

        <button
          type="button"
          className={`mxh-power ${enabled ? "active" : ""}`}
          aria-pressed={enabled}
          disabled={busy || restoring}
          onClick={toggleHistory}
        >
          <Power size={14} />

          {enabled ? "ON" : "OFF"}
        </button>
      </header>

      {/* STATUS */}

      <div className="mxh-status-bar">
        <div className="mxh-status">
          {restoring ? (
            <RefreshCw size={14} className="mxh-spinning" />
          ) : (
            <CircleDot size={14} />
          )}

          <span>
            {!enabled
              ? "History disabled"
              : STATUS_LABELS[history.status] || history.status || "Ready"}
          </span>
        </div>

        <span className="mxh-engine-label">
          <Database size={12} />
          LOCAL VERSION STORAGE
        </span>
      </div>

      {/* CINEMATIC PREVIEW */}

      <HistoryPreview
        enabled={enabled}
        versions={versions}
        restoring={restoring}
        autoSave={settings.autoSave}
        countdown={countdown}
        activeVersion={history.activeVersion}
      />

      {/* QUICK ACTIONS */}

      <div className="mxh-quick-actions">
        <button
          type="button"
          className="mxh-primary-button"
          disabled={unavailable || !modelReady}
          onClick={() => setShowCreate(!showCreate)}
        >
          <Plus size={17} />
          New checkpoint
          <ChevronDown size={14} />
        </button>

        <button
          type="button"
          className="mxh-icon-button"
          title={`Undo (${history.undoCount || 0})`}
          aria-label="Undo scene change"
          disabled={unavailable || !modelReady || !history.canUndo}
          onClick={() => perform(history.undo, "Scene change undone.")}
        >
          <Undo2 size={18} />
        </button>

        <button
          type="button"
          className="mxh-icon-button"
          title={`Redo (${history.redoCount || 0})`}
          aria-label="Redo scene change"
          disabled={unavailable || !modelReady || !history.canRedo}
          onClick={() => perform(history.redo, "Scene change redone.")}
        >
          <Redo2 size={18} />
        </button>
      </div>

      {!modelReady && (
        <div className="mxh-information">
          <Box size={16} />

          <span>Load a 3D model to capture or restore scene checkpoints.</span>
        </div>
      )}

      {/* CREATE CHECKPOINT FORM */}

      {showCreate && (
        <form className="mxh-create-form" onSubmit={createCheckpoint}>
          <div className="mxh-section-heading">
            <Save size={17} />

            <h4>Create checkpoint</h4>

            <button
              type="button"
              className="mxh-icon-button"
              aria-label="Close checkpoint form"
              onClick={() => setShowCreate(false)}
            >
              <X size={15} />
            </button>
          </div>

          <label htmlFor={`${formId}-name`}>Version name</label>

          <input
            id={`${formId}-name`}
            value={versionName}
            maxLength={100}
            placeholder="e.g. Final product lighting"
            onChange={(event) => setVersionName(event.target.value)}
          />

          <label htmlFor={`${formId}-description`}>Description</label>

          <textarea
            id={`${formId}-description`}
            value={versionDescription}
            maxLength={1000}
            rows={3}
            placeholder="Describe your scene changes..."
            onChange={(event) => setVersionDescription(event.target.value)}
          />

          <div className="mxh-character-count">
            {versionDescription.length}/1000
          </div>

          <div className="mxh-capture-summary">
            <span>
              <CheckCircle2 size={12} />
              Transforms
            </span>

            {settings.includeCamera && (
              <span>
                <Camera size={12} />
                Camera
              </span>
            )}

            {settings.includeLighting && (
              <span>
                <Sun size={12} />
                Lighting
              </span>
            )}

            {settings.includeMaterials && (
              <span>
                <Palette size={12} />
                Materials
              </span>
            )}

            {settings.includeAnnotations && (
              <span>
                <Pencil size={12} />
                Annotations
              </span>
            )}
          </div>

          <button
            type="submit"
            className="mxh-primary-button"
            disabled={unavailable || !modelReady}
          >
            <Save size={16} />
            Save scene checkpoint
          </button>
        </form>
      )}

      {/* CONFIRMATION */}

      {confirmation && (
        <Confirmation
          {...confirmation}
          busy={busy || restoring}
          onConfirm={confirmAction}
          onCancel={() => setConfirmation(null)}
        />
      )}

      {/* SESSION RECOVERY */}

      {history.hasRecoverySession && (
        <div className="mxh-recovery-card">
          <div className="mxh-recovery-icon">
            <FolderOpen size={21} />
          </div>

          <div className="mxh-recovery-info">
            <span>SAVED SESSION</span>

            <strong>Recover latest checkpoint</strong>

            <small>{formatDate(versions[0]?.createdAt)}</small>
          </div>

          <button
            type="button"
            disabled={unavailable || !modelReady}
            onClick={() =>
              setConfirmation({
                title: "Recover saved session?",

                description:
                  "Apply the latest saved checkpoint to the loaded model. Recovery may be partial.",

                confirmLabel: "Recover",

                action: history.recoverLatestSession,

                message: "Saved session restored.",
              })
            }
          >
            <RotateCcw size={16} />
          </button>
        </div>
      )}

      {/* AUTOMATIC CHECKPOINTS */}

      <div className="mxh-autosave-card">
        <div className="mxh-autosave-header">
          <div className="mxh-autosave-icon">
            <Timer size={20} />
          </div>

          <div>
            <strong>Automatic checkpoints</strong>

            <small>Capture scene changes periodically</small>
          </div>

          <button
            type="button"
            role="switch"
            aria-label="Automatic checkpoints"
            aria-checked={settings.autoSave}
            disabled={unavailable}
            className={`mxh-switch ${settings.autoSave ? "checked" : ""}`}
            onClick={() =>
              changeSettings({
                autoSave: !settings.autoSave,
              })
            }
          >
            <span />
          </button>
        </div>

        {settings.autoSave && enabled && (
          <div className="mxh-autosave-content">
            <div className="mxh-countdown">
              <span>Next checkpoint attempt</span>

              <strong>
                {countdown === null ? "Waiting" : formatCountdown(countdown)}
              </strong>
            </div>

            <div
              className="mxh-progress-track"
              role="progressbar"
              aria-label="Automatic checkpoint countdown"
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={Math.round(autoSaveProgress)}
            >
              <span
                style={{
                  width: `${autoSaveProgress}%`,
                }}
              />
            </div>

            <div className="mxh-autosave-meta">
              <span>
                <Clock size={12} />
                Last: {formatRelativeTime(history.lastAutoSaveAt)}
              </span>

              <span>Every {settings.autoSaveInterval}s</span>
            </div>
          </div>
        )}
      </div>

      {/* VERSION ANALYTICS */}

      <Accordion title="Version analytics" icon={Activity} defaultOpen>
        <div className="mxh-metrics-grid">
          <Metric
            icon={Layers}
            label="Total versions"
            value={statistics.totalVersions}
            description="Saved checkpoints"
          />

          <Metric
            icon={Timer}
            label="Automatic"
            value={statistics.automaticVersions}
            description="Auto checkpoints"
            color="#10b981"
          />

          <Metric
            icon={Pin}
            label="Pinned"
            value={statistics.pinnedVersions}
            description="Protected versions"
            color="#f59e0b"
          />

          <Metric
            icon={HardDrive}
            label="Snapshot data"
            value={formatBytes(statistics.storageBytes)}
            description="Serialized history size"
            color="#6366f1"
          />

          <Metric
            icon={Undo2}
            label="Undo steps"
            value={history.undoCount || 0}
            color="#0ea5e9"
          />

          <Metric
            icon={Redo2}
            label="Redo steps"
            value={history.redoCount || 0}
            color="#8b5cf6"
          />
        </div>

        <div className="mxh-capacity-card">
          <div className="mxh-capacity-heading">
            <span>
              <Database size={15} />
              Version capacity
            </span>

            <strong>
              {versions.length}/{settings.maxVersions}
            </strong>
          </div>

          <div className="mxh-progress-track">
            <span
              className={statistics.capacityPercentage >= 90 ? "warning" : ""}
              style={{
                width: `${Math.min(100, statistics.capacityPercentage || 0)}%`,
              }}
            />
          </div>

          <small>
            Pinned checkpoints are protected from automatic capacity trimming.
          </small>
        </div>
      </Accordion>

      {/* VERSION TIMELINE */}

      <Accordion
        title="Version timeline"
        icon={GitBranch}
        count={versions.length}
        defaultOpen
      >
        <div className="mxh-search">
          <Search size={16} />

          <input
            aria-label="Search versions"
            placeholder="Search checkpoints..."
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

        <div className="mxh-filter-tabs">
          {[
            ["all", "All"],
            ["manual", "Manual"],
            ["automatic", "Auto"],
            ["pinned", "Pinned"],
            ["imported", "Imported"],
          ].map(([id, label]) => (
            <button
              type="button"
              key={id}
              className={filter === id ? "selected" : ""}
              onClick={() => setFilter(id)}
            >
              {label}
            </button>
          ))}
        </div>

        <div className="mxh-sort-row">
          <span>{filteredVersions.length} versions</span>

          <div>
            <SlidersHorizontal size={13} />

            <select
              aria-label="Sort versions"
              value={sort}
              onChange={(event) => setSort(event.target.value)}
            >
              <option value="newest">Newest first</option>

              <option value="oldest">Oldest first</option>

              <option value="name">Name</option>

              <option value="pinned">Pinned first</option>
            </select>
          </div>
        </div>

        <div className="mxh-timeline">
          {filteredVersions.map((version) => (
            <VersionCard
              key={version.id}
              version={version}
              active={history.activeVersionId === version.id}
              expanded={expandedId === version.id}
              disabled={unavailable}
              onExpand={() =>
                setExpandedId(expandedId === version.id ? null : version.id)
              }
              onRestore={() => {
                if (!modelReady) {
                  notify("Load the model before restoring.", "warning");

                  return;
                }

                requestRestore(version);
              }}
              onPin={() =>
                perform(
                  history.togglePin
                    ? () => history.togglePin(version.id)
                    : null,

                  version.pinned ? "Version unpinned." : "Version pinned.",
                )
              }
              onDuplicate={() =>
                perform(
                  history.duplicateVersion
                    ? () => history.duplicateVersion(version.id)
                    : null,

                  "Checkpoint duplicated.",
                )
              }
              onCompare={() => {
                if (!modelReady) {
                  notify("Load the model before comparing.", "warning");

                  return;
                }

                perform(
                  history.compareWithCurrent
                    ? () => history.compareWithCurrent(version.id)
                    : null,

                  "Scene comparison ready.",
                );
              }}
              onExport={() =>
                perform(
                  history.exportHistory
                    ? () => history.exportHistory(version.id)
                    : null,

                  "Version export requested.",
                )
              }
              onDelete={() => requestDelete(version)}
              onRename={(name) =>
                history.renameVersion?.(version.id, name) ?? false
              }
              onDescriptionChange={(description) =>
                history.updateDescription?.(version.id, description)
              }
            />
          ))}

          {!filteredVersions.length && (
            <div className="mxh-empty-state">
              <div className="mxh-empty-icon">
                <History size={30} />
              </div>

              <strong>
                {versions.length
                  ? "No matching versions"
                  : "Your timeline starts here"}
              </strong>

              <p>
                {versions.length
                  ? "Try another search or filter."
                  : "Save your first checkpoint to begin tracking scene changes."}
              </p>

              {!versions.length && (
                <button
                  type="button"
                  className="mxh-primary-button"
                  disabled={unavailable || !modelReady}
                  onClick={() => setShowCreate(true)}
                >
                  <Plus size={15} />
                  Create checkpoint
                </button>
              )}
            </div>
          )}
        </div>
      </Accordion>

      {/* VERSION COMPARISON */}

      <Accordion title="Version comparison" icon={GitCompare} defaultOpen>
        <div className="mxh-compare-form">
          <label htmlFor={`${formId}-base`}>Base version</label>

          <select
            id={`${formId}-base`}
            value={firstVersion}
            onChange={(event) => setFirstVersion(event.target.value)}
          >
            <option value="">Select base version</option>

            {versions.map((version) => (
              <option key={version.id} value={version.id}>
                {version.name}
              </option>
            ))}
          </select>

          <div className="mxh-compare-connector">
            <GitCompare size={19} />
          </div>

          <label htmlFor={`${formId}-target`}>Target version</label>

          <select
            id={`${formId}-target`}
            value={secondVersion}
            onChange={(event) => setSecondVersion(event.target.value)}
          >
            <option value="">Select target version</option>

            <option value="current" disabled={!modelReady}>
              Current scene
            </option>

            {versions.map((version) => (
              <option
                key={version.id}
                value={version.id}
                disabled={version.id === firstVersion}
              >
                {version.name}
              </option>
            ))}
          </select>

          <button
            type="button"
            className="mxh-primary-button"
            disabled={
              unavailable ||
              !firstVersion ||
              !secondVersion ||
              firstVersion === secondVersion ||
              (secondVersion === "current" && !modelReady)
            }
            onClick={compareSelectedVersions}
          >
            <GitCompare size={16} />
            Compare scene versions
          </button>
        </div>

        <ComparisonDashboard
          comparison={history.comparison}
          onClose={history.clearComparison}
        />
      </Accordion>

      {/* BACKUP / IMPORT / EXPORT */}

      <Accordion title="Backup & recovery" icon={Archive}>
        <div className="mxh-backup-status">
          <div className="mxh-backup-icon">
            <ShieldCheck size={23} />
          </div>

          <div>
            <strong>
              {!settings.persistLocally
                ? "Local persistence disabled"
                : history.storageAvailable === false
                  ? "Storage unavailable"
                  : "Local persistence enabled"}
            </strong>

            <small>Last checkpoint: {formatDate(history.lastSavedAt)}</small>
          </div>
        </div>

        <div className="mxh-backup-actions">
          <button
            type="button"
            className="mxh-backup-button"
            disabled={unavailable || !versions.length}
            onClick={() =>
              perform(history.exportHistory, "History export requested.")
            }
          >
            <Download size={23} />

            <strong>Export history</strong>

            <small>JSON backup</small>
          </button>

          <button
            type="button"
            className="mxh-backup-button"
            disabled={unavailable}
            onClick={() => importRef.current?.click()}
          >
            <Upload size={23} />

            <strong>Import history</strong>

            <small>Compatible JSON</small>
          </button>
        </div>

        <input
          ref={importRef}
          type="file"
          accept=".json,application/json"
          hidden
          onChange={importFile}
        />

        <div className="mxh-information">
          <FileJson size={17} />

          <span>
            History backups contain scene properties, not complete GLB models or
            texture files.
          </span>
        </div>
      </Accordion>

      {/* SNAPSHOT CONFIGURATION */}

      <Accordion title="Snapshot configuration" icon={Layers}>
        <Toggle
          icon={Camera}
          label="Camera state"
          description="Position, orientation and zoom"
          checked={settings.includeCamera}
          disabled={unavailable}
          onChange={(value) =>
            changeSettings({
              includeCamera: value,
            })
          }
        />

        <Toggle
          icon={Sun}
          label="Studio lighting"
          description="Lighting and environment settings"
          checked={settings.includeLighting}
          disabled={unavailable}
          onChange={(value) =>
            changeSettings({
              includeLighting: value,
            })
          }
        />

        <Toggle
          icon={Palette}
          label="Material properties"
          description="Colors, roughness and metalness"
          checked={settings.includeMaterials}
          disabled={unavailable}
          onChange={(value) =>
            changeSettings({
              includeMaterials: value,
            })
          }
        />

        <Toggle
          icon={Pencil}
          label="3D annotations"
          description="Air drawing and annotation strokes"
          checked={settings.includeAnnotations}
          disabled={unavailable}
          onChange={(value) =>
            changeSettings({
              includeAnnotations: value,
            })
          }
        />

        <div className="mxh-information">
          <CheckCircle2 size={16} />

          <span>
            Object transforms and visibility are always included in scene
            snapshots.
          </span>
        </div>
      </Accordion>

      {/* ADVANCED SETTINGS */}

      <Accordion title="Advanced history settings" icon={Settings2}>
        <Toggle
          icon={HardDrive}
          label="Local persistence"
          description="Store history in this browser"
          checked={settings.persistLocally}
          disabled={unavailable}
          onChange={(value) =>
            changeSettings({
              persistLocally: value,
            })
          }
        />

        <RangeControl
          label="Auto-save interval"
          min={15}
          max={600}
          step={15}
          suffix="s"
          value={settings.autoSaveInterval}
          disabled={unavailable || !settings.autoSave}
          onChange={(value) =>
            changeSettings({
              autoSaveInterval: value,
            })
          }
        />

        <RangeControl
          label="Maximum saved versions"
          min={5}
          max={100}
          step={5}
          value={settings.maxVersions}
          disabled={unavailable}
          onChange={(value) => {
            if (value < versions.length) {
              setConfirmation({
                title: "Reduce version capacity?",

                description:
                  "Older unpinned checkpoints may be permanently removed.",

                confirmLabel: "Apply capacity",

                danger: true,

                action: history.updateSettings
                  ? () =>
                      history.updateSettings({
                        maxVersions: value,
                      })
                  : null,

                message: "Version capacity updated.",
              });
            } else {
              changeSettings({
                maxVersions: value,
              });
            }
          }}
        />

        <RangeControl
          label="Maximum undo steps"
          min={5}
          max={100}
          step={5}
          value={settings.maxUndoSteps}
          disabled={unavailable}
          onChange={(value) =>
            changeSettings({
              maxUndoSteps: value,
            })
          }
        />

        <div className="mxh-performance-notice">
          <Zap size={18} />

          <div>
            <strong>Performance optimization</strong>

            <p>
              Larger models and annotation collections consume more memory. Use
              fewer checkpoints and longer save intervals when necessary.
            </p>
          </div>
        </div>

        <button
          type="button"
          className="mxh-secondary-button"
          disabled={unavailable}
          onClick={() =>
            setConfirmation({
              title: "Reset history settings?",

              description:
                "Restore the default settings. Existing history may be trimmed to the default capacity.",

              confirmLabel: "Reset settings",

              action: history.resetSettings,

              message: "Default settings restored.",
            })
          }
        >
          <RotateCcw size={15} />
          Restore default settings
        </button>
      </Accordion>

      {/* HISTORY MANAGEMENT */}

      <Accordion title="History management" icon={Trash2}>
        <div className="mxh-management-actions">
          <button
            type="button"
            disabled={unavailable || (!history.undoCount && !history.redoCount)}
            onClick={() =>
              setConfirmation({
                title: "Clear undo and redo history?",

                description: "Saved scene checkpoints will remain available.",

                confirmLabel: "Clear undo history",

                danger: true,

                action: history.clearUndoHistory,

                message: "Undo history cleared.",
              })
            }
          >
            <Undo2 size={17} />

            <span>
              <strong>Clear undo history</strong>

              <small>Remove temporary editing checkpoints</small>
            </span>

            <ChevronRight size={15} />
          </button>

          <button
            type="button"
            disabled={
              unavailable || !versions.some((version) => !version.pinned)
            }
            onClick={() =>
              setConfirmation({
                title: "Clear unpinned versions?",

                description:
                  "All unpinned checkpoints will be deleted. Pinned versions will be retained.",

                confirmLabel: "Clear versions",

                danger: true,

                action: history.clearVersions
                  ? () =>
                      history.clearVersions({
                        keepPinned: true,
                      })
                  : null,

                message: "Unpinned versions cleared.",
              })
            }
          >
            <Archive size={17} />

            <span>
              <strong>Clear unpinned versions</strong>

              <small>Preserve important checkpoints</small>
            </span>

            <ChevronRight size={15} />
          </button>

          <button
            type="button"
            className="danger"
            disabled={unavailable}
            onClick={() =>
              setConfirmation({
                title: "Remove local history backup?",

                description:
                  "The stored browser backup will be removed. In-memory versions remain and may be saved again while persistence is enabled.",

                confirmLabel: "Remove backup",

                danger: true,

                action: history.clearLocalStorage,

                message: "Local backup removed.",
              })
            }
          >
            <Database size={17} />

            <span>
              <strong>Remove local backup</strong>

              <small>Delete stored browser history</small>
            </span>

            <ChevronRight size={15} />
          </button>
        </div>
      </Accordion>

      {/* ERROR MESSAGES */}

      {history.error && (
        <div className="mxh-notification error" role="alert">
          <AlertTriangle size={17} />

          <span>{history.error}</span>

          <button
            type="button"
            aria-label="Dismiss error"
            onClick={history.clearError}
          >
            <X size={15} />
          </button>
        </div>
      )}

      {/* RESTORE WARNINGS */}

      {Boolean(history.warnings?.length) && (
        <div className="mxh-warning-panel" role="status">
          <div className="mxh-warning-heading">
            <AlertTriangle size={17} />

            <strong>Restoration warnings</strong>

            <button
              type="button"
              aria-label="Dismiss warnings"
              onClick={history.clearWarnings}
            >
              <X size={15} />
            </button>
          </div>

          <ul>
            {history.warnings.map((warning, index) => (
              <li key={`${index}-${warning}`}>{warning}</li>
            ))}
          </ul>
        </div>
      )}

      {/* NOTIFICATIONS */}

      {notification && (
        <div className={`mxh-notification ${notification.type}`} role="status">
          {notification.type === "success" ? (
            <CheckCircle2 size={17} />
          ) : (
            <AlertTriangle size={17} />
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

      {/* RESTORATION LOADING */}

      {restoring && (
        <div className="mxh-restoration-overlay" role="status">
          <div className="mxh-restoration-loader">
            <div />

            <div />

            <History size={32} />
          </div>

          <strong>Restoring scene</strong>

          <p>Applying saved component properties...</p>
        </div>
      )}

      {/* FOOTER */}

      <footer className="mxh-footer">
        <span>
          <ShieldCheck size={13} />
          LOCAL SNAPSHOTS
        </span>

        <span>
          <Sparkles size={13} />
          MORPHIX HISTORY ENGINE
        </span>
      </footer>
    </section>
  );
}
