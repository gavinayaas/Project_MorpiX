import { useState, useEffect, useRef, useId } from "react";

import {
  Users,
  UserPlus,
  Plus,
  Globe,
  Wifi,
  WifiOff,
  Radio,
  Copy,
  Link2,
  Check,
  X,
  Crown,
  Send,
  MessageSquare,
  Activity,
  Settings2,
  ChevronDown,
  Camera,
  Move3D,
  MousePointer2,
  Pencil,
  Sun,
  Box,
  RefreshCw,
  LogOut,
  ShieldCheck,
  Zap,
  Clock,
  ArrowUpRight,
  ArrowDownLeft,
  Loader2,
  AlertCircle,
  Trash2,
  Layers,
  Network,
  Hash,
  Power,
} from "lucide-react";

import "./collaboration.css";

/* =========================================
   MORPHIX — COLLABORATION CONTROL CENTER
========================================= */

const STATUS_CONFIG = {
  idle: {
    label: "Offline",
    color: "#94a3b8",
    icon: WifiOff,
  },
  connecting: {
    label: "Connecting",
    color: "#f59e0b",
    icon: Loader2,
  },
  joining: {
    label: "Joining room",
    color: "#f59e0b",
    icon: Loader2,
  },
  connected: {
    label: "Connected",
    color: "#10b981",
    icon: Wifi,
  },
  reconnecting: {
    label: "Reconnecting",
    color: "#f59e0b",
    icon: RefreshCw,
  },
  disconnected: {
    label: "Disconnected",
    color: "#94a3b8",
    icon: WifiOff,
  },
  error: {
    label: "Connection error",
    color: "#ef4444",
    icon: AlertCircle,
  },
};

const SYNC_OPTIONS = [
  {
    key: "syncCamera",
    title: "Camera synchronization",
    description: "Share camera position and viewing angle.",
    icon: Camera,
  },
  {
    key: "syncTransforms",
    title: "Model transformations",
    description: "Synchronize movement, rotation and scaling.",
    icon: Move3D,
  },
  {
    key: "syncSelection",
    title: "Component selection",
    description: "Share selected model components.",
    icon: MousePointer2,
  },
  {
    key: "syncAnnotations",
    title: "Shared annotations",
    description: "Synchronize drawings and spatial notes.",
    icon: Pencil,
  },
  {
    key: "syncLighting",
    title: "Studio lighting",
    description: "Share lighting and environment settings.",
    icon: Sun,
  },
  {
    key: "syncModel",
    title: "Shared models",
    description: "Synchronize the active 3D asset.",
    icon: Box,
  },
  {
    key: "showRemoteCursors",
    title: "Live participant cursors",
    description: "Display other designers' pointers.",
    icon: MousePointer2,
  },
];

const ACTIVITY_ICONS = {
  join: UserPlus,
  leave: LogOut,
  connection: Wifi,
  error: AlertCircle,
  transform: Move3D,
  annotation: Pencil,
  model: Box,
  lighting: Sun,
  message: MessageSquare,
};

const ACTIVITY_COLORS = {
  join: "#10b981",
  leave: "#94a3b8",
  connection: "#3b82f6",
  error: "#ef4444",
  transform: "#ff6508",
  annotation: "#8b5cf6",
  model: "#06b6d4",
  lighting: "#f59e0b",
  message: "#ec4899",
};

/* =========================================
   UTILITY FUNCTIONS
========================================= */

function getInitials(name = "Designer") {
  return (
    String(name)
      .trim()
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0].toUpperCase())
      .join("") || "D"
  );
}

function formatTime(timestamp) {
  if (!timestamp) return "--";

  const date = new Date(timestamp);

  if (Number.isNaN(date.getTime())) {
    return "--";
  }

  return date.toLocaleTimeString([], {
    hour: "2-digit",
    minute: "2-digit",
  });
}

function formatDuration(milliseconds) {
  const seconds = Math.max(0, Math.floor(milliseconds / 1000));

  const hours = Math.floor(seconds / 3600);

  const minutes = Math.floor((seconds % 3600) / 60);

  const remaining = seconds % 60;

  return [hours, minutes, remaining]
    .map((value) => String(value).padStart(2, "0"))
    .join(":");
}

function formatBytes(value = 0) {
  if (value < 1024) {
    return `${value} B`;
  }

  if (value < 1024 * 1024) {
    return `${(value / 1024).toFixed(1)} KB`;
  }

  return `${(value / (1024 * 1024)).toFixed(2)} MB`;
}

function formatCount(value = 0) {
  return Number(value || 0).toLocaleString();
}

/* =========================================
   PARTICIPANT AVATAR
========================================= */

function ParticipantAvatar({
  participant,
  size = 40,
  online = true,
  host = false,
}) {
  const [imageFailed, setImageFailed] = useState(false);

  useEffect(() => {
    setImageFailed(false);
  }, [participant?.avatar]);

  return (
    <div
      className={`mxc-avatar ${online ? "online" : ""}`}
      style={{
        "--avatar-color": participant?.color || "#ff6508",
        "--avatar-size": `${size}px`,
      }}
      title={participant?.name || "Designer"}
    >
      {participant?.avatar && !imageFailed ? (
        <img
          src={participant.avatar}
          alt=""
          referrerPolicy="no-referrer"
          onError={() => setImageFailed(true)}
        />
      ) : (
        <span>{getInitials(participant?.name)}</span>
      )}

      {online && <i className="mxc-avatar-status" />}

      {host && (
        <div className="mxc-avatar-crown">
          <Crown size={10} />
        </div>
      )}
    </div>
  );
}

/* =========================================
   ANIMATED ACCORDION
========================================= */

function Accordion({
  title,
  icon: Icon,
  count,
  defaultOpen = false,
  children,
}) {
  const [expanded, setExpanded] = useState(defaultOpen);

  const contentId = useId();

  return (
    <section className={`mxc-accordion ${expanded ? "expanded" : ""}`}>
      <button
        type="button"
        className="mxc-accordion-trigger"
        aria-expanded={expanded}
        aria-controls={contentId}
        onClick={() => setExpanded((previous) => !previous)}
      >
        <span className="mxc-accordion-title">
          <Icon size={16} />

          <strong>{title}</strong>

          {count !== undefined && (
            <span className="mxc-count-badge">{count}</span>
          )}
        </span>

        <ChevronDown size={16} className="mxc-chevron" />
      </button>

      <div
        id={contentId}
        className="mxc-accordion-content"
        inert={!expanded ? true : undefined}
      >
        <div className="mxc-accordion-inner">
          <div className="mxc-accordion-body">{children}</div>
        </div>
      </div>
    </section>
  );
}

/* =========================================
   TOGGLE COMPONENT
========================================= */

function Toggle({
  icon: Icon,
  title,
  description,
  checked,
  disabled = false,
  onChange,
}) {
  return (
    <div className="mxc-toggle-row">
      <div className="mxc-toggle-icon">
        <Icon size={16} />
      </div>

      <div className="mxc-toggle-info">
        <strong>{title}</strong>
        <small>{description}</small>
      </div>

      <button
        type="button"
        role="switch"
        aria-label={title}
        aria-checked={Boolean(checked)}
        disabled={disabled}
        className={`mxc-switch ${checked ? "checked" : ""}`}
        onClick={() => onChange?.(!checked)}
      >
        <span />
      </button>
    </div>
  );
}

/* =========================================
   METRIC CARD
========================================= */

function Metric({ icon: Icon, label, value, description, color = "#ff6508" }) {
  return (
    <div className="mxc-metric" style={{ "--metric-color": color }}>
      <div className="mxc-metric-label">
        <Icon size={15} />
        <span>{label}</span>
      </div>

      <strong>{value}</strong>

      {description && <small>{description}</small>}
    </div>
  );
}

/* =========================================
   NETWORK VISUALIZATION
========================================= */

function NetworkPreview({
  connected,
  connecting,
  localUser,
  participants,
  latency,
  room,
}) {
  const remoteUsers = participants
    .filter((participant) => participant.id !== localUser?.id)
    .slice(0, 6);

  return (
    <div
      className={[
        "mxc-network-preview",
        connected ? "connected" : "",
        connecting ? "connecting" : "",
      ].join(" ")}
    >
      <div className="mxc-network-grid" />
      <div className="mxc-network-glow" />

      <div className="mxc-preview-header">
        <span className="mxc-preview-tag">
          <Network size={12} />
          CREW NETWORK
        </span>

        <span className={`mxc-live-indicator ${connected ? "active" : ""}`}>
          <i />
          {connected ? "LIVE" : connecting ? "CONNECTING" : "STANDBY"}
        </span>
      </div>

      <div className="mxc-network-stage">
        <div className="mxc-network-ring ring-one" />
        <div className="mxc-network-ring ring-two" />
        <div className="mxc-network-ring ring-three" />

        <svg
          className="mxc-network-connections"
          viewBox="0 0 300 240"
          aria-hidden="true"
        >
          <defs>
            <linearGradient id="mxc-connection-gradient">
              <stop offset="0%" stopColor="#ff6508" />
              <stop offset="100%" stopColor="#ffffff" stopOpacity=".15" />
            </linearGradient>
          </defs>

          {connected &&
            remoteUsers.map((participant, index) => {
              const angle =
                (index / remoteUsers.length) * Math.PI * 2 - Math.PI / 2;

              const x = 150 + Math.cos(angle) * 105;

              const y = 120 + Math.sin(angle) * 85;

              return (
                <g key={participant.id}>
                  <line
                    x1="150"
                    y1="120"
                    x2={x}
                    y2={y}
                    stroke={participant.color || "#ff6508"}
                    strokeWidth="1.3"
                    strokeDasharray="5 5"
                    opacity=".65"
                    className="mxc-network-line"
                  />

                  <circle
                    cx={x}
                    cy={y}
                    r="4"
                    fill={participant.color || "#ff6508"}
                  />
                </g>
              );
            })}
        </svg>

        <div className="mxc-network-core">
          <div className="mxc-core-inner">
            <Globe size={30} />
          </div>

          <div className="mxc-core-pulse" />
        </div>

        {connected &&
          remoteUsers.map((participant, index) => {
            const angle =
              (index / remoteUsers.length) * Math.PI * 2 - Math.PI / 2;

            return (
              <div
                key={participant.id}
                className="mxc-network-node"
                style={{
                  left: `${50 + Math.cos(angle) * 35}%`,
                  top: `${50 + Math.sin(angle) * 35.42}%`,
                  "--node-color": participant.color || "#ff6508",
                  "--node-delay": `${index * 100}ms`,
                }}
              >
                <ParticipantAvatar participant={participant} size={36} />

                <small>{participant.name}</small>
              </div>
            );
          })}

        {!connected && (
          <>
            <div className="mxc-standby-node node-one">
              <Users size={16} />
            </div>

            <div className="mxc-standby-node node-two">
              <Box size={16} />
            </div>

            <div className="mxc-standby-node node-three">
              <Layers size={16} />
            </div>
          </>
        )}
      </div>

      <div className="mxc-preview-caption">
        <strong>
          {connected
            ? room?.name || "MorphiX Crew"
            : connecting
              ? "Establishing connection"
              : "Create together"}
        </strong>

        <small>
          {connected
            ? "Real-time collaborative workspace"
            : connecting
              ? "Waiting for server confirmation"
              : "Connect designers in one shared 3D space"}
        </small>
      </div>

      <div className="mxc-preview-metrics">
        <div>
          <Users size={15} />

          <strong>{connected ? participants.length : 0}</strong>

          <small>Members</small>
        </div>

        <div>
          <Zap size={15} />

          <strong>{latency !== null ? `${latency} ms` : "--"}</strong>

          <small>Latency</small>
        </div>

        <div>
          <Radio size={15} />

          <strong>{connected ? "Live" : "Off"}</strong>

          <small>Network</small>
        </div>
      </div>
    </div>
  );
}

/* =========================================
   MAIN COLLABORATION CONTROLLER
========================================= */

export default function CollaborationController({
  enabled = false,
  onToggle,
  collaboration = {},
}) {
  const {
    localUser = {},
    room = null,
    participants = [],
    messages = [],
    activity = [],
    settings = {},
    statistics = {},
    status = "idle",
    error = null,
    latency = null,
    connectedAt = null,
    connectionQuality = "unknown",
    reconnectAttempts = 0,

    isConnected = false,
    isConnecting = false,
    isHost = false,

    createRoom,
    joinRoom,
    leaveRoom,
    reconnect,
    sendMessage,

    updateSetting,
    resetSettings,
    resetStatistics,

    copyRoomCode,
    copyInviteLink,

    clearActivity,
    clearError,
  } = collaboration;

  const [roomMode, setRoomMode] = useState("create");

  const [roomName, setRoomName] = useState("");

  const [roomCode, setRoomCode] = useState("");

  const [chatInput, setChatInput] = useState("");

  const [notification, setNotification] = useState(null);

  const [copied, setCopied] = useState(null);

  const [confirmLeave, setConfirmLeave] = useState(false);

  const [sessionDuration, setSessionDuration] = useState(0);

  const chatEndRef = useRef(null);

  const chatListRef = useRef(null);

  const notificationTimerRef = useRef(null);

  const copyTimerRef = useRef(null);

  const roomNameId = useId();

  const roomCodeId = useId();

  const updateIntervalId = useId();

  const reconnectLimitId = useId();

  const currentStatus = STATUS_CONFIG[status] || STATUS_CONFIG.idle;

  const StatusIcon = currentStatus.icon;

  const activeSyncCount = SYNC_OPTIONS.filter(
    (option) => settings[option.key],
  ).length;

  /* =====================================
     SESSION TIMER
  ===================================== */

  useEffect(() => {
    if (!connectedAt || !isConnected) {
      setSessionDuration(0);
      return;
    }

    const update = () => {
      setSessionDuration(Date.now() - connectedAt);
    };

    update();

    const timer = setInterval(update, 1000);

    return () => clearInterval(timer);
  }, [connectedAt, isConnected]);

  /* =====================================
     CHAT AUTO SCROLL
  ===================================== */

  useEffect(() => {
    const list = chatListRef.current;

    if (list) {
      list.scrollTop = list.scrollHeight;
    }
  }, [messages.length, isConnected]);

  /* =====================================
     CLEANUP
  ===================================== */

  useEffect(() => {
    return () => {
      clearTimeout(notificationTimerRef.current);

      clearTimeout(copyTimerRef.current);
    };
  }, []);

  useEffect(() => {
    if (!room) {
      setConfirmLeave(false);
      setCopied(null);
    }
  }, [room]);

  /* =====================================
     NOTIFICATIONS
  ===================================== */

  function notify(message, type = "success") {
    clearTimeout(notificationTimerRef.current);

    setNotification({
      message,
      type,
    });

    notificationTimerRef.current = setTimeout(() => {
      setNotification(null);
    }, 3500);
  }

  /* =====================================
     CREATE ROOM
  ===================================== */

  function handleCreateRoom(event) {
    event.preventDefault();

    if (!enabled || isConnecting || isConnected) {
      return;
    }

    const requestedCode = createRoom?.(roomName.trim() || "MorphiX Crew");

    if (requestedCode) {
      notify("Room requested. Waiting for server.", "info");
    }
  }

  /* =====================================
     JOIN ROOM
  ===================================== */

  function handleJoinRoom(event) {
    event.preventDefault();

    if (!enabled || isConnecting || isConnected) {
      return;
    }

    const code = roomCode.trim().toUpperCase();

    if (code.length < 4) {
      notify("Enter a valid room code.", "error");

      return;
    }

    if (joinRoom?.(code)) {
      notify("Joining collaboration room...", "info");
    }
  }

  /* =====================================
     COPY INVITATION
  ===================================== */

  async function handleCopy(type) {
    if (!isConnected) return;

    try {
      const success =
        type === "code" ? await copyRoomCode?.() : await copyInviteLink?.();

      if (!success) {
        notify("Unable to access clipboard.", "error");

        return;
      }

      clearTimeout(copyTimerRef.current);

      setCopied(type);

      notify(type === "code" ? "Room code copied." : "Invitation link copied.");

      copyTimerRef.current = setTimeout(() => {
        setCopied(null);
      }, 2000);
    } catch {
      notify("Clipboard operation failed.", "error");
    }
  }

  /* =====================================
     SEND CHAT MESSAGE
  ===================================== */

  function handleSendMessage(event) {
    event.preventDefault();

    const text = chatInput.trim();

    if (!text || !isConnected) return;

    const sent = sendMessage?.(text);

    if (sent) {
      setChatInput("");
    } else {
      notify("Message could not be sent.", "error");
    }
  }

  /* =====================================
     LEAVE ROOM
  ===================================== */

  function handleLeaveRoom() {
    leaveRoom?.();

    setConfirmLeave(false);
    setChatInput("");

    notify("You left the crew room.");
  }

  /* =====================================
     UPDATE SETTINGS
  ===================================== */

  function handleSetting(key, value) {
    updateSetting?.(key, value);
  }

  return (
    <section
      className={[
        "mx-collaboration-panel",
        enabled ? "enabled" : "",
        isConnected ? "connected" : "",
        isConnecting ? "connecting" : "",
      ].join(" ")}
    >
      {/* =================================
          HEADER
      ================================= */}

      <header className="mxc-header">
        <div className="mxc-heading">
          <div className="mxc-header-icon">
            <Users size={26} />

            <span className="mxc-icon-orbit" />
          </div>

          <div>
            <span className="mxc-eyebrow">MORPHIX CONNECT</span>

            <h3>Crew Workspace</h3>

            <p>Design together in real time</p>
          </div>
        </div>

        {onToggle && (
          <button
            type="button"
            className={`mxc-power ${enabled ? "active" : ""}`}
            aria-pressed={enabled}
            onClick={() => onToggle(!enabled)}
          >
            <Power size={14} />

            {enabled ? "ON" : "OFF"}
          </button>
        )}
      </header>

      {/* =================================
          CONNECTION STATUS
      ================================= */}

      <div className="mxc-status-bar">
        <div
          className="mxc-status"
          style={{
            "--status-color": currentStatus.color,
          }}
        >
          <StatusIcon
            size={14}
            className={isConnecting ? "mxc-spinning" : ""}
          />

          <span>{currentStatus.label}</span>
        </div>

        <span className="mxc-engine-label">
          <Radio size={12} />
          WEBSOCKET ENGINE
        </span>
      </div>

      {/* =================================
          NETWORK PREVIEW
      ================================= */}

      <NetworkPreview
        connected={isConnected}
        connecting={isConnecting}
        localUser={localUser}
        participants={participants}
        latency={latency}
        room={room}
      />

      {/* =================================
          LOCAL USER
      ================================= */}

      <div className="mxc-profile-card">
        <ParticipantAvatar
          participant={localUser}
          size={44}
          online={isConnected}
          host={isHost}
        />

        <div className="mxc-profile-info">
          <strong>{localUser.name || "Guest Designer"}</strong>

          <small>
            {isHost
              ? "Room host"
              : isConnected
                ? "Crew member"
                : "Local designer"}
          </small>
        </div>

        <span className="mxc-you-badge">YOU</span>
      </div>

      {/* =================================
          ERROR MESSAGE
      ================================= */}

      {error && (
        <div className="mxc-notification error" role="alert">
          <AlertCircle size={17} />

          <span>{error}</span>

          <button type="button" aria-label="Dismiss error" onClick={clearError}>
            <X size={15} />
          </button>
        </div>
      )}

      {/* =================================
          ROOM CREATION AND JOINING
      ================================= */}

      {!isConnected && !isConnecting && (
        <section className="mxc-room-setup">
          <div className="mxc-section-heading">
            <Users size={17} />

            <h4>Collaboration Room</h4>
          </div>

          <div className="mxc-room-tabs">
            <button
              type="button"
              className={roomMode === "create" ? "selected" : ""}
              onClick={() => setRoomMode("create")}
            >
              <Plus size={16} />
              Create room
            </button>

            <button
              type="button"
              className={roomMode === "join" ? "selected" : ""}
              onClick={() => setRoomMode("join")}
            >
              <UserPlus size={16} />
              Join room
            </button>
          </div>

          {roomMode === "create" ? (
            <form className="mxc-room-form" onSubmit={handleCreateRoom}>
              <label htmlFor={roomNameId}>Workspace name</label>

              <div className="mxc-input-wrap">
                <Layers size={16} />

                <input
                  id={roomNameId}
                  value={roomName}
                  maxLength={80}
                  disabled={!enabled}
                  placeholder="MorphiX Design Crew"
                  onChange={(event) => setRoomName(event.target.value)}
                />
              </div>

              <p>
                Create a shared workspace and invite other designers using your
                room code.
              </p>

              <button
                type="submit"
                className="mxc-primary-button"
                disabled={!enabled || typeof createRoom !== "function"}
              >
                <Plus size={17} />
                Create workspace
                <ArrowUpRight size={15} />
              </button>
            </form>
          ) : (
            <form className="mxc-room-form" onSubmit={handleJoinRoom}>
              <label htmlFor={roomCodeId}>Invitation code</label>

              <div className="mxc-input-wrap">
                <Hash size={16} />

                <input
                  id={roomCodeId}
                  className="mxc-room-code-input"
                  value={roomCode}
                  maxLength={32}
                  autoComplete="off"
                  spellCheck={false}
                  disabled={!enabled}
                  placeholder="ENTER ROOM CODE"
                  onChange={(event) =>
                    setRoomCode(
                      event.target.value
                        .toUpperCase()
                        .replace(/[^A-Z0-9-]/g, ""),
                    )
                  }
                />
              </div>

              <p>Enter the invitation code shared by your crew member.</p>

              <button
                type="submit"
                className="mxc-primary-button"
                disabled={
                  !enabled ||
                  roomCode.length < 4 ||
                  typeof joinRoom !== "function"
                }
              >
                <UserPlus size={17} />
                Join workspace
                <ArrowUpRight size={15} />
              </button>
            </form>
          )}

          {room && (
            <button
              type="button"
              className="mxc-reconnect-button"
              disabled={!enabled}
              onClick={reconnect}
            >
              <RefreshCw size={15} />
              Reconnect to {room.id}
            </button>
          )}
        </section>
      )}

      {/* =================================
          CONNECTING STATE
      ================================= */}

      {isConnecting && (
        <div className="mxc-connecting-card">
          <div className="mxc-connection-loader">
            <div />
            <div />
            <Globe size={25} />
          </div>

          <strong>
            {status === "reconnecting"
              ? "Restoring connection"
              : "Connecting to crew"}
          </strong>

          <p>
            {status === "reconnecting"
              ? `Reconnect attempt ${reconnectAttempts}`
              : "Waiting for the collaboration server."}
          </p>

          <button
            type="button"
            className="mxc-secondary-button"
            onClick={leaveRoom}
          >
            <X size={14} />
            Cancel connection
          </button>
        </div>
      )}

      {/* =================================
          ACTIVE ROOM DETAILS
      ================================= */}

      {isConnected && room && (
        <>
          <section className="mxc-active-room">
            <div className="mxc-room-heading">
              <div className="mxc-room-icon">
                <Globe size={22} />
              </div>

              <div>
                <span>ACTIVE WORKSPACE</span>

                <h4>{room.name}</h4>
              </div>

              <span className="mxc-room-live">
                <i />
                LIVE
              </span>
            </div>

            <div className="mxc-invite-code">
              <div>
                <small>INVITATION CODE</small>
                <strong>{room.id}</strong>
              </div>

              <button
                type="button"
                aria-label="Copy room code"
                className={copied === "code" ? "copied" : ""}
                onClick={() => handleCopy("code")}
              >
                {copied === "code" ? <Check size={17} /> : <Copy size={17} />}
              </button>
            </div>

            <div className="mxc-invite-actions">
              <button type="button" onClick={() => handleCopy("link")}>
                {copied === "link" ? <Check size={15} /> : <Link2 size={15} />}

                {copied === "link" ? "Link copied" : "Copy invite link"}
              </button>

              <button
                type="button"
                onClick={() => setConfirmLeave(true)}
                className="danger"
              >
                <LogOut size={15} />
                Leave
              </button>
            </div>

            {confirmLeave && (
              <div className="mxc-leave-confirm">
                <AlertCircle size={18} />

                <div>
                  <strong>Leave this workspace?</strong>

                  <p>Your live collaboration connection will be closed.</p>

                  <div className="mxc-confirm-actions">
                    <button
                      type="button"
                      onClick={() => setConfirmLeave(false)}
                    >
                      Cancel
                    </button>

                    <button
                      type="button"
                      className="danger"
                      onClick={handleLeaveRoom}
                    >
                      Leave room
                    </button>
                  </div>
                </div>
              </div>
            )}
          </section>

          {/* =============================
              PARTICIPANTS
          ============================= */}

          <Accordion
            title="Crew Members"
            icon={Users}
            count={participants.length}
            defaultOpen
          >
            <div className="mxc-participant-summary">
              <div className="mxc-avatar-stack">
                {participants.slice(0, 5).map((participant) => (
                  <ParticipantAvatar
                    key={participant.id}
                    participant={participant}
                    size={34}
                    host={participant.id === room.hostId}
                  />
                ))}

                {participants.length > 5 && (
                  <span className="mxc-avatar-overflow">
                    +{participants.length - 5}
                  </span>
                )}
              </div>

              <div>
                <strong>{participants.length} connected</strong>

                <small>Active workspace members</small>
              </div>
            </div>

            <div className="mxc-participant-list">
              {participants.map((participant) => {
                const own = participant.id === localUser.id;

                const host = participant.id === room.hostId;

                return (
                  <div key={participant.id} className="mxc-participant-card">
                    <ParticipantAvatar
                      participant={participant}
                      size={39}
                      host={host}
                    />

                    <div className="mxc-participant-info">
                      <strong>
                        {participant.name}

                        {own && <span className="mxc-inline-you">YOU</span>}
                      </strong>

                      <small>{host ? "Workspace host" : "Designer"}</small>
                    </div>

                    {host && (
                      <span className="mxc-host-badge">
                        <Crown size={12} />
                        Host
                      </span>
                    )}

                    <span className="mxc-online-dot" />
                  </div>
                );
              })}

              {!participants.length && (
                <p className="mxc-muted-message">
                  Waiting for participant data.
                </p>
              )}
            </div>

            <button
              type="button"
              className="mxc-invite-member"
              onClick={() => handleCopy("link")}
            >
              <UserPlus size={16} />
              Invite crew members
            </button>
          </Accordion>

          {/* =============================
              LIVE CREW CHAT
          ============================= */}

          <Accordion
            title="Crew Chat"
            icon={MessageSquare}
            count={messages.length}
            defaultOpen
          >
            <div className="mxc-chat">
              <div
                className="mxc-chat-messages"
                ref={chatListRef}
                role="log"
                aria-live="polite"
              >
                {!messages.length && (
                  <div className="mxc-chat-empty">
                    <div>
                      <MessageSquare size={27} />
                    </div>

                    <strong>Start the conversation</strong>

                    <p>Discuss designs and share feedback with your crew.</p>
                  </div>
                )}

                {messages.map((message) => {
                  const own = message.own || message.senderId === localUser.id;

                  const participant = participants.find(
                    (item) => item.id === message.senderId,
                  ) || {
                    name: message.senderName,
                    color: "#8490a2",
                  };

                  return (
                    <div
                      key={message.id}
                      className={`mxc-chat-message ${own ? "own" : ""}`}
                    >
                      {!own && (
                        <ParticipantAvatar
                          participant={participant}
                          size={28}
                          online={false}
                        />
                      )}

                      <div className="mxc-message-body">
                        <div className="mxc-message-meta">
                          <strong>{own ? "You" : message.senderName}</strong>

                          <small>{formatTime(message.timestamp)}</small>
                        </div>

                        <div className="mxc-message-bubble">{message.text}</div>
                      </div>
                    </div>
                  );
                })}

                <div ref={chatEndRef} />
              </div>

              <form className="mxc-chat-form" onSubmit={handleSendMessage}>
                <textarea
                  value={chatInput}
                  rows={2}
                  maxLength={2000}
                  aria-label="Crew chat message"
                  placeholder="Message your crew..."
                  onChange={(event) => setChatInput(event.target.value)}
                  onKeyDown={(event) => {
                    if (
                      event.key === "Enter" &&
                      !event.shiftKey &&
                      !event.nativeEvent.isComposing
                    ) {
                      event.preventDefault();

                      handleSendMessage(event);
                    }
                  }}
                />

                <button
                  type="submit"
                  aria-label="Send message"
                  disabled={!chatInput.trim() || !isConnected}
                >
                  <Send size={18} />
                </button>
              </form>

              <div className="mxc-chat-footer">
                <small>Shift + Enter for new line</small>

                <small>{chatInput.length}/2000</small>
              </div>
            </div>
          </Accordion>
        </>
      )}

      {/* =================================
          LIVE SESSION ANALYTICS
      ================================= */}

      <section className="mxc-analytics">
        <div className="mxc-section-heading">
          <Activity size={17} />

          <h4>Session Analytics</h4>

          <span>{isConnected ? "LIVE DATA" : "OFFLINE"}</span>
        </div>

        <div className="mxc-metrics-grid">
          <Metric
            icon={Users}
            label="Participants"
            value={isConnected ? participants.length : 0}
            description="Connected members"
          />

          <Metric
            icon={Zap}
            label="Latency"
            value={latency !== null ? `${latency} ms` : "--"}
            description="Round-trip time"
            color="#10b981"
          />

          <Metric
            icon={RefreshCw}
            label="Remote updates"
            value={formatCount(statistics.remoteUpdates)}
            description="Update callbacks applied"
            color="#3b82f6"
          />

          <Metric
            icon={Clock}
            label="Session time"
            value={formatDuration(sessionDuration)}
            description="Connection duration"
            color="#8b5cf6"
          />
        </div>

        <div className="mxc-quality-card">
          <div className="mxc-quality-info">
            <Wifi size={17} />

            <div>
              <strong>Connection quality</strong>

              <small>{isConnected ? connectionQuality : "Not connected"}</small>
            </div>
          </div>

          <div
            className={`mxc-signal-bars ${
              isConnected ? connectionQuality : "unknown"
            }`}
            aria-hidden="true"
          >
            <span />
            <span />
            <span />
            <span />
            <span />
          </div>
        </div>
      </section>

      {/* =================================
          SYNCHRONIZATION SETTINGS
      ================================= */}

      <Accordion
        title="Scene Synchronization"
        icon={RefreshCw}
        count={`${activeSyncCount}/${SYNC_OPTIONS.length}`}
        defaultOpen
      >
        <div className="mxc-sync-overview">
          <div className="mxc-sync-icon">
            <RefreshCw size={24} />
          </div>

          <div>
            <strong>Shared scene controls</strong>

            <p>Choose which interactions are synchronized across your crew.</p>
          </div>
        </div>

        <div className="mxc-sync-progress">
          <div>
            <span>Enabled channels</span>

            <strong>
              {activeSyncCount} of {SYNC_OPTIONS.length}
            </strong>
          </div>

          <div className="mxc-progress-track">
            <span
              style={{
                width: `${(activeSyncCount / SYNC_OPTIONS.length) * 100}%`,
              }}
            />
          </div>
        </div>

        <div className="mxc-toggle-list">
          {SYNC_OPTIONS.map((option) => (
            <Toggle
              key={option.key}
              icon={option.icon}
              title={option.title}
              description={option.description}
              checked={settings[option.key]}
              disabled={!enabled}
              onChange={(value) => handleSetting(option.key, value)}
            />
          ))}
        </div>
      </Accordion>

      {/* =================================
          NETWORK STATISTICS
      ================================= */}

      <Accordion title="Network Statistics" icon={Network}>
        <div className="mxc-traffic-grid">
          <div className="mxc-traffic-card outgoing">
            <ArrowUpRight size={20} />

            <span>Outgoing</span>

            <strong>{formatBytes(statistics.bytesSent)}</strong>

            <small>
              {formatCount(statistics.sent)}
              {" packets"}
            </small>
          </div>

          <div className="mxc-traffic-card incoming">
            <ArrowDownLeft size={20} />

            <span>Incoming</span>

            <strong>{formatBytes(statistics.bytesReceived)}</strong>

            <small>
              {formatCount(statistics.received)}
              {" packets"}
            </small>
          </div>
        </div>

        <div className="mxc-network-detail">
          <span>Transport</span>
          <strong>WebSocket</strong>
        </div>

        <div className="mxc-network-detail">
          <span>Update interval</span>

          <strong>{settings.updateInterval ?? 80} ms</strong>
        </div>

        <div className="mxc-network-detail">
          <span>Reconnect attempts</span>

          <strong>{reconnectAttempts}</strong>
        </div>

        <button
          type="button"
          className="mxc-secondary-button"
          onClick={() => {
            resetStatistics?.();
            notify("Network counters reset.");
          }}
          disabled={typeof resetStatistics !== "function"}
        >
          <RefreshCw size={14} />
          Reset statistics
        </button>
      </Accordion>

      {/* =================================
          ACTIVITY TIMELINE
      ================================= */}

      <Accordion
        title="Activity Timeline"
        icon={Activity}
        count={activity.length}
      >
        <div className="mxc-activity-toolbar">
          <span>Recent session events</span>

          <button
            type="button"
            disabled={!activity.length}
            onClick={clearActivity}
          >
            <Trash2 size={13} />
            Clear
          </button>
        </div>

        {!activity.length ? (
          <div className="mxc-empty-state">
            <Activity size={28} />

            <strong>No recent activity</strong>

            <p>Collaboration events will appear here.</p>
          </div>
        ) : (
          <div className="mxc-activity-list">
            {activity.map((item) => {
              const Icon = ACTIVITY_ICONS[item.type] || Activity;

              return (
                <div
                  key={item.id}
                  className="mxc-activity-item"
                  style={{
                    "--activity-color": ACTIVITY_COLORS[item.type] || "#8490a2",
                  }}
                >
                  <div className="mxc-activity-icon">
                    <Icon size={15} />
                  </div>

                  <div className="mxc-activity-info">
                    <strong>{item.message}</strong>

                    <small>{formatTime(item.timestamp)}</small>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </Accordion>

      {/* =================================
          ADVANCED CONNECTION SETTINGS
      ================================= */}

      <Accordion title="Advanced Settings" icon={Settings2}>
        <Toggle
          icon={RefreshCw}
          title="Automatic reconnection"
          description="Retry interrupted connections."
          checked={settings.autoReconnect}
          disabled={!enabled}
          onChange={(value) => handleSetting("autoReconnect", value)}
        />

        <div className="mxc-slider">
          <label htmlFor={updateIntervalId}>
            <span>Synchronization interval</span>

            <strong>{settings.updateInterval ?? 80} ms</strong>
          </label>

          <input
            id={updateIntervalId}
            type="range"
            min={30}
            max={500}
            step={10}
            disabled={!enabled}
            value={settings.updateInterval ?? 80}
            style={{
              "--collab-progress": `${
                (((settings.updateInterval ?? 80) - 30) / 470) * 100
              }%`,
            }}
            onChange={(event) =>
              handleSetting("updateInterval", Number(event.target.value))
            }
          />

          <div className="mxc-slider-limits">
            <span>Responsive</span>
            <span>Low traffic</span>
          </div>
        </div>

        <div className="mxc-slider">
          <label htmlFor={reconnectLimitId}>
            <span>Maximum reconnect attempts</span>

            <strong>{settings.maxReconnectAttempts ?? 8}</strong>
          </label>

          <input
            id={reconnectLimitId}
            type="range"
            min={0}
            max={20}
            step={1}
            disabled={!enabled || !settings.autoReconnect}
            value={settings.maxReconnectAttempts ?? 8}
            style={{
              "--collab-progress": `${
                ((settings.maxReconnectAttempts ?? 8) / 20) * 100
              }%`,
            }}
            onChange={(event) =>
              handleSetting("maxReconnectAttempts", Number(event.target.value))
            }
          />

          <div className="mxc-slider-limits">
            <span>0 attempts</span>
            <span>20 attempts</span>
          </div>
        </div>

        <div className="mxc-performance-notice">
          <Zap size={18} />

          <div>
            <strong>Adaptive network controls</strong>

            <p>
              Increase the synchronization interval to reduce network traffic on
              slower connections.
            </p>
          </div>
        </div>

        <button
          type="button"
          className="mxc-reset-button"
          disabled={!enabled}
          onClick={() => {
            resetSettings?.();
            notify("Default settings restored.");
          }}
        >
          <RefreshCw size={14} />
          Restore default settings
        </button>
      </Accordion>

      {/* =================================
          COLLABORATION GUIDE
      ================================= */}

      <Accordion title="Quick Start Guide" icon={Layers}>
        <div className="mxc-guide">
          {[
            {
              icon: Plus,
              title: "Create a workspace",
              description: "Start a crew room from the collaboration panel.",
            },
            {
              icon: Link2,
              title: "Invite your crew",
              description: "Share the room code or invitation link.",
            },
            {
              icon: Box,
              title: "Open a shared model",
              description: "Use a server-accessible model URL.",
            },
            {
              icon: RefreshCw,
              title: "Synchronize interactions",
              description: "Enable the scene channels you want to share.",
            },
            {
              icon: MessageSquare,
              title: "Collaborate together",
              description: "Discuss changes through the crew chat.",
            },
          ].map((step, index) => (
            <div key={step.title} className="mxc-guide-step">
              <span className="mxc-guide-number">
                {String(index + 1).padStart(2, "0")}
              </span>

              <div className="mxc-guide-icon">
                <step.icon size={17} />
              </div>

              <div className="mxc-guide-info">
                <strong>{step.title}</strong>

                <p>{step.description}</p>
              </div>
            </div>
          ))}
        </div>

        <div className="mxc-security-notice">
          <ShieldCheck size={19} />

          <div>
            <strong>Workspace privacy</strong>

            <p>
              Share invitation links only with intended participants. Room
              access permissions must be enforced by the collaboration server.
            </p>
          </div>
        </div>
      </Accordion>

      {/* =================================
          NOTIFICATION
      ================================= */}

      {notification && (
        <div className={`mxc-notification ${notification.type}`} role="status">
          {notification.type === "error" ? (
            <AlertCircle size={17} />
          ) : notification.type === "info" ? (
            <Radio size={17} />
          ) : (
            <Check size={17} />
          )}

          <span>{notification.message}</span>

          <button
            type="button"
            aria-label="Dismiss notification"
            onClick={() => setNotification(null)}
          >
            <X size={14} />
          </button>
        </div>
      )}

      {/* =================================
          FOOTER
      ================================= */}

      <footer className="mxc-footer">
        <span>
          <Network size={12} />
          MORPHIX CONNECT
        </span>

        <span>
          <Radio size={12} />
          REAL-TIME ENGINE
        </span>
      </footer>
    </section>
  );
}
