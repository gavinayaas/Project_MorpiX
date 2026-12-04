import { useState, useEffect, useRef, useCallback, useMemo } from "react";

/* =========================================
   MORPHIX — REAL-TIME COLLABORATION ENGINE
========================================= */

export const COLLABORATION_EVENTS = {
  JOIN: "room:join",
  JOINED: "room:joined",
  LEAVE: "room:leave",
  PRESENCE: "room:presence",
  PARTICIPANT_JOINED: "participant:joined",
  PARTICIPANT_LEFT: "participant:left",
  ROOM_STATE: "room:state",
  CAMERA: "scene:camera",
  TRANSFORM: "scene:transform",
  SELECTION: "scene:selection",
  ANNOTATION: "scene:annotation",
  LIGHTING: "scene:lighting",
  MODEL: "scene:model",
  CURSOR: "participant:cursor",
  MESSAGE: "chat:message",
  PING: "connection:ping",
  PONG: "connection:pong",
  ERROR: "room:error",
};

export const DEFAULT_COLLABORATION_SETTINGS = {
  syncCamera: true,
  syncTransforms: true,
  syncSelection: true,
  syncAnnotations: true,
  syncLighting: true,
  syncModel: true,
  showRemoteCursors: true,
  showNotifications: true,
  autoReconnect: true,
  maxReconnectAttempts: 8,
  updateInterval: 80,
};

export const PARTICIPANT_COLORS = [
  "#ff6508",
  "#3b82f6",
  "#10b981",
  "#8b5cf6",
  "#ec4899",
  "#f59e0b",
  "#06b6d4",
  "#ef4444",
];

const MAX_MESSAGES = 200;
const MAX_ACTIVITY = 100;
const MAX_PACKET_SIZE = 512000;

const DEFAULT_SERVER_URL =
  import.meta.env.VITE_COLLABORATION_URL ||
  "ws://localhost:8000/ws/collaboration";

const EVENTS = COLLABORATION_EVENTS;

/* =========================================
   HELPERS
========================================= */

function createId() {
  return (
    globalThis.crypto?.randomUUID?.() ||
    `${Date.now()}-${Math.random().toString(36).slice(2)}`
  );
}

function normalizeRoomId(value) {
  return String(value || "")
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9-]/g, "")
    .slice(0, 32);
}

function createRoomCode() {
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

  const bytes = new Uint8Array(8);

  globalThis.crypto.getRandomValues(bytes);

  return Array.from(bytes)
    .map((byte) => alphabet[byte % alphabet.length])
    .join("");
}

function getParticipantColor(id) {
  const hash = String(id)
    .split("")
    .reduce((total, character) => total + character.charCodeAt(0), 0);

  return PARTICIPANT_COLORS[hash % PARTICIPANT_COLORS.length];
}

function createParticipant(user = {}) {
  const id = String(user.id || createId());

  return {
    id,
    name: String(user.name || "Guest Designer")
      .trim()
      .slice(0, 60),

    avatar: user.avatar || null,

    color: user.color || getParticipantColor(id),
  };
}

function safeParse(value) {
  if (typeof value !== "string" || value.length > MAX_PACKET_SIZE) {
    return null;
  }

  try {
    const parsed = JSON.parse(value);

    return parsed && typeof parsed === "object" ? parsed : null;
  } catch {
    return null;
  }
}

function isVector(value, length = 3) {
  return (
    Array.isArray(value) &&
    value.length === length &&
    value.every(Number.isFinite)
  );
}

function validateTransform(payload) {
  return (
    payload &&
    typeof payload.objectId === "string" &&
    isVector(payload.position) &&
    isVector(payload.rotation) &&
    isVector(payload.scale)
  );
}

function validateCamera(payload) {
  return (
    payload &&
    isVector(payload.position) &&
    isVector(payload.target) &&
    (payload.zoom === undefined ||
      (Number.isFinite(payload.zoom) && payload.zoom > 0))
  );
}

function validateCursor(payload) {
  return (
    payload &&
    Number.isFinite(payload.x) &&
    Number.isFinite(payload.y) &&
    payload.x >= 0 &&
    payload.x <= 1 &&
    payload.y >= 0 &&
    payload.y <= 1
  );
}

function getConnectionQuality(latency) {
  if (latency === null) return "unknown";
  if (latency < 80) return "excellent";
  if (latency < 180) return "good";
  if (latency < 350) return "fair";

  return "poor";
}

/* =========================================
   MAIN COLLABORATION HOOK
========================================= */

export function useCollaboration({
  user = {},
  serverUrl = DEFAULT_SERVER_URL,
  accessToken = null,
  enabled = true,
  settings: suppliedSettings = {},
  onRemoteCamera,
  onRemoteTransform,
  onRemoteSelection,
  onRemoteAnnotation,
  onRemoteLighting,
  onRemoteModel,
  onRoomState,
} = {}) {
  const [localUser] = useState(() => createParticipant(user));

  const [settings, setSettings] = useState({
    ...DEFAULT_COLLABORATION_SETTINGS,
    ...suppliedSettings,
  });

  const [status, setStatus] = useState("idle");

  const [room, setRoom] = useState(null);

  const [participants, setParticipants] = useState([]);

  const [remoteCursors, setRemoteCursors] = useState({});

  const [messages, setMessages] = useState([]);

  const [activity, setActivity] = useState([]);

  const [error, setError] = useState(null);

  const [latency, setLatency] = useState(null);

  const [reconnectAttempts, setReconnectAttempts] = useState(0);

  const [connectedAt, setConnectedAt] = useState(null);

  const [statistics, setStatistics] = useState({
    sent: 0,
    received: 0,
    bytesSent: 0,
    bytesReceived: 0,
    remoteUpdates: 0,
  });

  const socketRef = useRef(null);
  const roomRef = useRef(null);
  const joinedRef = useRef(false);
  const mountedRef = useRef(true);
  const intentionalCloseRef = useRef(false);

  const reconnectTimerRef = useRef(null);
  const heartbeatTimerRef = useRef(null);
  const joinTimerRef = useRef(null);

  const reconnectCountRef = useRef(0);
  const connectRef = useRef(null);

  const pendingUpdatesRef = useRef(new Map());

  const updateTimersRef = useRef(new Map());

  const seenEventsRef = useRef(new Set());

  const applyingRemoteRef = useRef(false);

  const settingsRef = useRef(settings);
  const callbacksRef = useRef({});

  const connectionConfigRef = useRef({
    serverUrl,
    accessToken,
    enabled,
  });

  useEffect(() => {
    settingsRef.current = settings;
  }, [settings]);

  useEffect(() => {
    connectionConfigRef.current = {
      serverUrl,
      accessToken,
      enabled,
    };
  }, [serverUrl, accessToken, enabled]);

  useEffect(() => {
    callbacksRef.current = {
      onRemoteCamera,
      onRemoteTransform,
      onRemoteSelection,
      onRemoteAnnotation,
      onRemoteLighting,
      onRemoteModel,
      onRoomState,
    };
  }, [
    onRemoteCamera,
    onRemoteTransform,
    onRemoteSelection,
    onRemoteAnnotation,
    onRemoteLighting,
    onRemoteModel,
    onRoomState,
  ]);

  /* =====================================
     ACTIVITY LOG
  ===================================== */

  const addActivity = useCallback((type, message, details = {}) => {
    if (!mountedRef.current) return;

    const item = {
      id: createId(),
      type,
      message,
      details,
      timestamp: Date.now(),
    };

    setActivity((previous) => [item, ...previous].slice(0, MAX_ACTIVITY));
  }, []);

  /* =====================================
     CONNECTION CLEANUP
  ===================================== */

  const clearTimers = useCallback(() => {
    clearTimeout(reconnectTimerRef.current);

    clearTimeout(joinTimerRef.current);

    clearInterval(heartbeatTimerRef.current);

    reconnectTimerRef.current = null;
    joinTimerRef.current = null;
    heartbeatTimerRef.current = null;

    updateTimersRef.current.forEach((timer) => clearTimeout(timer));

    updateTimersRef.current.clear();
    pendingUpdatesRef.current.clear();
  }, []);

  const closeSocket = useCallback(() => {
    clearTimers();

    const socket = socketRef.current;

    socketRef.current = null;
    joinedRef.current = false;

    if (!socket) return;

    socket.onopen = null;
    socket.onmessage = null;
    socket.onerror = null;
    socket.onclose = null;

    if (
      socket.readyState === WebSocket.OPEN ||
      socket.readyState === WebSocket.CONNECTING
    ) {
      socket.close();
    }
  }, [clearTimers]);

  /* =====================================
     SEND WEBSOCKET PACKET
  ===================================== */

  const sendPacket = useCallback(
    (type, payload = {}, options = {}) => {
      const socket = socketRef.current;
      const currentRoom = roomRef.current;

      if (!socket || socket.readyState !== WebSocket.OPEN || !currentRoom) {
        return false;
      }

      if (!options.allowBeforeJoin && !joinedRef.current) {
        return false;
      }

      const packet = {
        version: 1,
        id: createId(),
        type,
        roomId: currentRoom.id,
        senderId: localUser.id,
        timestamp: Date.now(),
        payload,
      };

      try {
        const serialized = JSON.stringify(packet);

        if (serialized.length > MAX_PACKET_SIZE) {
          setError("Collaboration update is too large.");

          return false;
        }

        if (socket.bufferedAmount > 1024 * 1024) {
          return false;
        }

        socket.send(serialized);

        const size = new TextEncoder().encode(serialized).length;

        setStatistics((previous) => ({
          ...previous,
          sent: previous.sent + 1,
          bytesSent: previous.bytesSent + size,
        }));

        return true;
      } catch {
        setError("Unable to send collaboration update.");

        return false;
      }
    },
    [localUser.id],
  );

  /* =====================================
     THROTTLED SCENE SYNCHRONIZATION
  ===================================== */

  const sendThrottled = useCallback(
    (type, payload, key = type) => {
      if (applyingRemoteRef.current || !joinedRef.current) {
        return false;
      }

      pendingUpdatesRef.current.set(key, { type, payload });

      if (updateTimersRef.current.has(key)) {
        return true;
      }

      const timer = setTimeout(
        () => {
          updateTimersRef.current.delete(key);

          const update = pendingUpdatesRef.current.get(key);

          pendingUpdatesRef.current.delete(key);

          if (update) {
            sendPacket(update.type, update.payload);
          }
        },
        Math.max(30, settingsRef.current.updateInterval),
      );

      updateTimersRef.current.set(key, timer);

      return true;
    },
    [sendPacket],
  );

  /* =====================================
     APPLY REMOTE SCENE UPDATE
  ===================================== */

  const applyRemoteUpdate = useCallback(
    (callbackName, payload, packet) => {
      const callback = callbacksRef.current[callbackName];

      if (typeof callback !== "function") {
        return;
      }

      applyingRemoteRef.current = true;

      try {
        callback(payload, {
          senderId: packet.senderId,
          timestamp: packet.timestamp,
          eventId: packet.id,
          remote: true,
        });

        setStatistics((previous) => ({
          ...previous,
          remoteUpdates: previous.remoteUpdates + 1,
        }));
      } catch {
        addActivity("error", "A remote scene update could not be applied.");
      } finally {
        applyingRemoteRef.current = false;
      }
    },
    [addActivity],
  );

  /* =====================================
     HANDLE INCOMING EVENTS
  ===================================== */

  const handlePacket = useCallback(
    (packet) => {
      const currentRoom = roomRef.current;

      if (
        !packet ||
        !currentRoom ||
        typeof packet.type !== "string" ||
        packet.roomId !== currentRoom.id
      ) {
        return;
      }

      if (packet.id) {
        const seen = seenEventsRef.current;

        if (seen.has(packet.id)) return;

        seen.add(packet.id);

        if (seen.size > 1000) {
          seen.delete(seen.values().next().value);
        }
      }

      const payload = packet.payload || {};
      const config = settingsRef.current;

      const isOwnEvent = packet.senderId === localUser.id;

      switch (packet.type) {
        case EVENTS.JOINED: {
          clearTimeout(joinTimerRef.current);

          joinedRef.current = true;
          reconnectCountRef.current = 0;

          const updatedRoom = {
            ...currentRoom,
            ...payload.room,
            id: currentRoom.id,
          };

          roomRef.current = updatedRoom;

          setRoom(updatedRoom);
          setStatus("connected");
          setError(null);
          setReconnectAttempts(0);
          setConnectedAt(Date.now());

          setParticipants(
            Array.isArray(payload.participants) ? payload.participants : [],
          );

          addActivity("connection", `Connected to room ${currentRoom.id}`);

          if (payload.state) {
            applyRemoteUpdate("onRoomState", payload.state, packet);
          }

          break;
        }

        case EVENTS.PRESENCE: {
          if (Array.isArray(payload.participants)) {
            setParticipants(payload.participants);
          }

          break;
        }

        case EVENTS.PARTICIPANT_JOINED: {
          const participant = payload.participant;

          if (!participant?.id) break;

          setParticipants((previous) => [
            ...previous.filter((item) => item.id !== participant.id),
            participant,
          ]);

          if (!isOwnEvent) {
            addActivity("join", `${participant.name || "A designer"} joined`);
          }

          break;
        }

        case EVENTS.PARTICIPANT_LEFT: {
          const id = payload.participantId;

          setParticipants((previous) =>
            previous.filter((item) => item.id !== id),
          );

          setRemoteCursors((previous) => {
            const next = { ...previous };

            delete next[id];

            return next;
          });

          addActivity("leave", `${payload.name || "A designer"} left`);

          break;
        }

        case EVENTS.ROOM_STATE: {
          applyRemoteUpdate("onRoomState", payload, packet);

          break;
        }

        case EVENTS.CAMERA: {
          if (!isOwnEvent && config.syncCamera && validateCamera(payload)) {
            applyRemoteUpdate("onRemoteCamera", payload, packet);
          }

          break;
        }

        case EVENTS.TRANSFORM: {
          if (
            !isOwnEvent &&
            config.syncTransforms &&
            validateTransform(payload)
          ) {
            applyRemoteUpdate("onRemoteTransform", payload, packet);
          }

          break;
        }

        case EVENTS.SELECTION: {
          if (!isOwnEvent && config.syncSelection) {
            applyRemoteUpdate("onRemoteSelection", payload, packet);
          }

          break;
        }

        case EVENTS.ANNOTATION: {
          if (!isOwnEvent && config.syncAnnotations) {
            applyRemoteUpdate("onRemoteAnnotation", payload, packet);
          }

          break;
        }

        case EVENTS.LIGHTING: {
          if (!isOwnEvent && config.syncLighting) {
            applyRemoteUpdate("onRemoteLighting", payload, packet);
          }

          break;
        }

        case EVENTS.MODEL: {
          if (!isOwnEvent && config.syncModel) {
            applyRemoteUpdate("onRemoteModel", payload, packet);
          }

          break;
        }

        case EVENTS.CURSOR: {
          if (
            !isOwnEvent &&
            config.showRemoteCursors &&
            validateCursor(payload) &&
            typeof packet.senderId === "string"
          ) {
            setRemoteCursors((previous) => ({
              ...previous,

              [packet.senderId]: {
                ...payload,
                participantId: packet.senderId,
                updatedAt: Date.now(),
              },
            }));
          }

          break;
        }

        case EVENTS.MESSAGE: {
          if (typeof payload.text !== "string" || !payload.text.trim()) {
            break;
          }

          const message = {
            id: payload.id || packet.id,
            senderId: packet.senderId,
            senderName: String(payload.senderName || "Designer"),
            text: payload.text.slice(0, 2000),
            timestamp: packet.timestamp || Date.now(),
            own: isOwnEvent,
          };

          setMessages((previous) => {
            if (previous.some((item) => item.id === message.id)) {
              return previous;
            }

            return [...previous, message].slice(-MAX_MESSAGES);
          });

          break;
        }

        case EVENTS.PONG: {
          if (Number.isFinite(payload.sentAt)) {
            setLatency(Math.max(0, Date.now() - payload.sentAt));
          }

          break;
        }

        case EVENTS.ERROR: {
          const message = String(
            payload.message || "Collaboration server error.",
          );

          setError(message);

          addActivity("error", message);

          if (!joinedRef.current) {
            intentionalCloseRef.current = true;

            closeSocket();

            setStatus("error");
          }

          break;
        }

        default:
          break;
      }
    },
    [localUser.id, addActivity, applyRemoteUpdate, closeSocket],
  );

  /* =====================================
     AUTOMATIC RECONNECTION
  ===================================== */

  const scheduleReconnect = useCallback(() => {
    const config = settingsRef.current;

    if (
      intentionalCloseRef.current ||
      !roomRef.current ||
      !connectionConfigRef.current.enabled
    ) {
      return;
    }

    if (
      !config.autoReconnect ||
      reconnectCountRef.current >= config.maxReconnectAttempts
    ) {
      setStatus("disconnected");

      setError("Connection lost. Reconnect manually.");

      return;
    }

    reconnectCountRef.current += 1;

    const attempt = reconnectCountRef.current;

    setReconnectAttempts(attempt);
    setStatus("reconnecting");

    const delay =
      Math.min(1000 * Math.pow(2, attempt - 1), 30000) + Math.random() * 500;

    clearTimeout(reconnectTimerRef.current);

    reconnectTimerRef.current = setTimeout(() => {
      if (
        mountedRef.current &&
        !intentionalCloseRef.current &&
        roomRef.current
      ) {
        connectRef.current?.(roomRef.current);
      }
    }, delay);
  }, []);

  /* =====================================
     OPEN WEBSOCKET CONNECTION
  ===================================== */

  const connect = useCallback(
    (requestedRoom) => {
      const config = connectionConfigRef.current;

      if (!config.enabled) {
        setError("Collaboration is disabled.");

        return false;
      }

      closeSocket();

      intentionalCloseRef.current = false;
      joinedRef.current = false;

      roomRef.current = requestedRoom;

      setRoom(requestedRoom);
      setError(null);
      setLatency(null);

      setStatus(reconnectCountRef.current > 0 ? "reconnecting" : "connecting");

      let socket;

      try {
        const url = new URL(config.serverUrl);

        if (!["ws:", "wss:"].includes(url.protocol)) {
          throw new Error("Invalid WebSocket URL.");
        }

        if (window.location.protocol === "https:" && url.protocol !== "wss:") {
          throw new Error("HTTPS requires a secure WSS connection.");
        }

        socket = new WebSocket(url.toString());
      } catch (connectionError) {
        setStatus("error");

        setError(
          connectionError.message || "Invalid collaboration server URL.",
        );

        return false;
      }

      socketRef.current = socket;

      joinTimerRef.current = setTimeout(() => {
        if (socketRef.current === socket && !joinedRef.current) {
          setError("The collaboration server did not confirm the room.");

          socket.close();
        }
      }, 12000);

      socket.onopen = () => {
        if (socketRef.current !== socket) return;

        setStatus("joining");

        sendPacket(
          EVENTS.JOIN,
          {
            roomId: requestedRoom.id,
            roomName: requestedRoom.name,
            create: requestedRoom.create,
            participant: localUser,
            accessToken: config.accessToken,
          },
          {
            allowBeforeJoin: true,
          },
        );

        heartbeatTimerRef.current = setInterval(() => {
          if (joinedRef.current) {
            sendPacket(EVENTS.PING, {
              sentAt: Date.now(),
            });
          }
        }, 10000);
      };

      socket.onmessage = (event) => {
        if (socketRef.current !== socket) return;

        const packet = safeParse(event.data);

        if (!packet) return;

        if (
          !joinedRef.current &&
          ![EVENTS.JOINED, EVENTS.ERROR].includes(packet.type)
        ) {
          return;
        }

        const size = new TextEncoder().encode(event.data).length;

        setStatistics((previous) => ({
          ...previous,
          received: previous.received + 1,
          bytesReceived: previous.bytesReceived + size,
        }));

        handlePacket(packet);
      };

      socket.onerror = () => {
        if (socketRef.current !== socket) return;

        setError("Unable to communicate with the collaboration server.");
      };

      socket.onclose = (event) => {
        if (socketRef.current !== socket) return;

        socketRef.current = null;
        joinedRef.current = false;

        clearTimers();

        setConnectedAt(null);
        setLatency(null);
        setParticipants([]);
        setRemoteCursors({});

        if (intentionalCloseRef.current) {
          setStatus("disconnected");
          return;
        }

        if ([1008, 4001, 4003].includes(event.code)) {
          setStatus("error");

          setError("Room access denied or authentication expired.");

          return;
        }

        addActivity("connection", "Connection interrupted");

        scheduleReconnect();
      };

      return true;
    },
    [
      localUser,
      closeSocket,
      clearTimers,
      sendPacket,
      handlePacket,
      scheduleReconnect,
      addActivity,
    ],
  );

  useEffect(() => {
    connectRef.current = connect;
  }, [connect]);

  /* =====================================
     CREATE AND JOIN CREW ROOMS
  ===================================== */

  const prepareRoom = useCallback(() => {
    if (joinedRef.current) {
      sendPacket(EVENTS.LEAVE);
    }

    intentionalCloseRef.current = true;

    closeSocket();

    reconnectCountRef.current = 0;

    setReconnectAttempts(0);
    setParticipants([]);
    setRemoteCursors({});
    setMessages([]);
    setActivity([]);
    setConnectedAt(null);

    seenEventsRef.current.clear();
  }, [closeSocket, sendPacket]);

  const createRoom = useCallback(
    (name = "MorphiX Crew") => {
      if (!connectionConfigRef.current.enabled) {
        setError("Collaboration is disabled.");
        return null;
      }

      prepareRoom();

      const requestedRoom = {
        id: createRoomCode(),
        name: String(name).trim().slice(0, 80) || "MorphiX Crew",
        create: true,
        requestedAt: Date.now(),
      };

      return connect(requestedRoom) ? requestedRoom.id : null;
    },
    [prepareRoom, connect],
  );

  const joinRoom = useCallback(
    (roomId) => {
      const normalized = normalizeRoomId(roomId);

      if (normalized.length < 4) {
        setError("Enter a valid room code.");

        return false;
      }

      prepareRoom();

      return connect({
        id: normalized,
        name: "MorphiX Crew",
        create: false,
        requestedAt: Date.now(),
      });
    },
    [prepareRoom, connect],
  );

  const leaveRoom = useCallback(() => {
    intentionalCloseRef.current = true;

    if (joinedRef.current) {
      sendPacket(EVENTS.LEAVE);
    }

    closeSocket();

    roomRef.current = null;

    reconnectCountRef.current = 0;

    setRoom(null);
    setStatus("idle");
    setParticipants([]);
    setRemoteCursors({});
    setMessages([]);
    setLatency(null);
    setConnectedAt(null);
    setReconnectAttempts(0);
    setError(null);

    addActivity("connection", "You left the collaboration room");

    return true;
  }, [sendPacket, closeSocket, addActivity]);

  const reconnect = useCallback(() => {
    if (!roomRef.current) {
      return false;
    }

    reconnectCountRef.current = 0;

    setReconnectAttempts(0);

    return connect({
      ...roomRef.current,
      create: false,
    });
  }, [connect]);

  /* =====================================
     CAMERA SYNCHRONIZATION
  ===================================== */

  const syncCamera = useCallback(
    (cameraState) => {
      if (!settingsRef.current.syncCamera || !validateCamera(cameraState)) {
        return false;
      }

      return sendThrottled(EVENTS.CAMERA, cameraState);
    },
    [sendThrottled],
  );

  /* =====================================
     MODEL TRANSFORM SYNCHRONIZATION
  ===================================== */

  const syncTransform = useCallback(
    (transform, final = false) => {
      if (
        !settingsRef.current.syncTransforms ||
        applyingRemoteRef.current ||
        !validateTransform(transform)
      ) {
        return false;
      }

      const key = `transform:${transform.objectId}`;

      if (final) {
        clearTimeout(updateTimersRef.current.get(key));

        updateTimersRef.current.delete(key);
        pendingUpdatesRef.current.delete(key);

        return sendPacket(EVENTS.TRANSFORM, {
          ...transform,
          final: true,
        });
      }

      return sendThrottled(EVENTS.TRANSFORM, transform, key);
    },
    [sendPacket, sendThrottled],
  );

  /* =====================================
     COMPONENT SELECTION
  ===================================== */

  const syncSelection = useCallback(
    (objectId, objectName = "") => {
      if (!settingsRef.current.syncSelection || applyingRemoteRef.current) {
        return false;
      }

      return sendPacket(EVENTS.SELECTION, {
        objectId: objectId === null ? null : String(objectId),

        objectName: String(objectName),
      });
    },
    [sendPacket],
  );

  /* =====================================
     SHARED ANNOTATIONS
  ===================================== */

  const syncAnnotation = useCallback(
    (action, annotation = null) => {
      if (
        !settingsRef.current.syncAnnotations ||
        applyingRemoteRef.current ||
        !["add", "update", "delete", "clear", "replace"].includes(action)
      ) {
        return false;
      }

      return sendPacket(EVENTS.ANNOTATION, {
        action,
        annotation,
      });
    },
    [sendPacket],
  );

  /* =====================================
     SHARED LIGHTING
  ===================================== */

  const syncLighting = useCallback(
    (lightingSettings) => {
      if (
        !settingsRef.current.syncLighting ||
        !lightingSettings ||
        typeof lightingSettings !== "object"
      ) {
        return false;
      }

      return sendThrottled(EVENTS.LIGHTING, {
        settings: lightingSettings,
      });
    },
    [sendThrottled],
  );

  /* =====================================
     SHARED MODEL
  ===================================== */

  const syncModel = useCallback(
    (model) => {
      if (
        !settingsRef.current.syncModel ||
        applyingRemoteRef.current ||
        !model?.url
      ) {
        return false;
      }

      try {
        const url = new URL(model.url, window.location.origin);

        if (!["http:", "https:"].includes(url.protocol)) {
          setError("Shared models require a server-accessible URL.");

          return false;
        }

        return sendPacket(EVENTS.MODEL, {
          modelId: model.id || null,
          url: url.toString(),
          name: String(model.name || "Shared Model"),
          format: model.format || "glb",
        });
      } catch {
        setError("Invalid shared model URL.");

        return false;
      }
    },
    [sendPacket],
  );

  /* =====================================
     REMOTE CURSOR TRACKING
  ===================================== */

  const syncCursor = useCallback(
    (x, y, visible = true) => {
      if (!settingsRef.current.showRemoteCursors) {
        return false;
      }

      const cursor = {
        x: Math.max(0, Math.min(1, x)),
        y: Math.max(0, Math.min(1, y)),
        visible: Boolean(visible),
        name: localUser.name,
        color: localUser.color,
      };

      if (!validateCursor(cursor)) {
        return false;
      }

      return sendThrottled(EVENTS.CURSOR, cursor);
    },
    [localUser, sendThrottled],
  );

  /* =====================================
     CREW CHAT
  ===================================== */

  const sendMessage = useCallback(
    (text) => {
      const content = String(text || "")
        .trim()
        .slice(0, 2000);

      if (!content) return false;

      const message = {
        id: createId(),
        senderName: localUser.name,
        text: content,
      };

      const sent = sendPacket(EVENTS.MESSAGE, message);

      if (sent) {
        setMessages((previous) =>
          [
            ...previous,
            {
              ...message,
              senderId: localUser.id,
              timestamp: Date.now(),
              own: true,
            },
          ].slice(-MAX_MESSAGES),
        );
      }

      return sent;
    },
    [localUser, sendPacket],
  );

  /* =====================================
     SETTINGS MANAGEMENT
  ===================================== */

  const updateSetting = useCallback((key, value) => {
    if (
      !Object.prototype.hasOwnProperty.call(DEFAULT_COLLABORATION_SETTINGS, key)
    ) {
      return false;
    }

    if (key === "updateInterval") {
      value = Math.max(30, Math.min(500, Number(value) || 80));
    } else if (key === "maxReconnectAttempts") {
      value = Math.max(0, Math.min(20, Math.floor(Number(value) || 0)));
    } else {
      value = Boolean(value);
    }

    setSettings((previous) => ({
      ...previous,
      [key]: value,
    }));

    if (key === "showRemoteCursors" && !value) {
      setRemoteCursors({});
    }

    return true;
  }, []);

  const resetSettings = useCallback(() => {
    setSettings({
      ...DEFAULT_COLLABORATION_SETTINGS,
    });
  }, []);

  const clearActivity = useCallback(() => {
    setActivity([]);
  }, []);

  const clearError = useCallback(() => {
    setError(null);
  }, []);

  const resetStatistics = useCallback(() => {
    setStatistics({
      sent: 0,
      received: 0,
      bytesSent: 0,
      bytesReceived: 0,
      remoteUpdates: 0,
    });
  }, []);

  /* =====================================
     COPY ROOM INVITATION
  ===================================== */

  const copyRoomCode = useCallback(async () => {
    if (!roomRef.current?.id) {
      return false;
    }

    try {
      await navigator.clipboard.writeText(roomRef.current.id);

      return true;
    } catch {
      setError("Clipboard access is unavailable.");

      return false;
    }
  }, []);

  const getInviteLink = useCallback(() => {
    if (!roomRef.current?.id) {
      return "";
    }

    const url = new URL(window.location.href);

    url.searchParams.set("room", roomRef.current.id);

    return url.toString();
  }, []);

  const copyInviteLink = useCallback(async () => {
    const link = getInviteLink();

    if (!link) return false;

    try {
      await navigator.clipboard.writeText(link);

      return true;
    } catch {
      setError("Unable to copy the invitation link.");

      return false;
    }
  }, [getInviteLink]);

  /* =====================================
     REMOVE INACTIVE REMOTE CURSORS
  ===================================== */

  useEffect(() => {
    if (status !== "connected") return;

    const timer = setInterval(() => {
      const now = Date.now();

      setRemoteCursors((previous) => {
        const next = {};
        let changed = false;

        Object.entries(previous).forEach(([id, cursor]) => {
          if (now - cursor.updatedAt < 5000) {
            next[id] = cursor;
          } else {
            changed = true;
          }
        });

        return changed ? next : previous;
      });
    }, 2000);

    return () => clearInterval(timer);
  }, [status]);

  /* =====================================
     DISABLE AND UNMOUNT CLEANUP
  ===================================== */

  useEffect(() => {
    if (!enabled) {
      leaveRoom();
    }
  }, [enabled, leaveRoom]);

  useEffect(() => {
    mountedRef.current = true;

    return () => {
      mountedRef.current = false;

      intentionalCloseRef.current = true;

      closeSocket();
    };
  }, [closeSocket]);

  /* =====================================
     DERIVED CONNECTION STATE
  ===================================== */

  const connectionQuality = useMemo(
    () => getConnectionQuality(latency),
    [latency],
  );

  const remoteParticipants = useMemo(
    () => participants.filter((participant) => participant.id !== localUser.id),
    [participants, localUser.id],
  );

  const isConnected = status === "connected";

  const isConnecting = ["connecting", "joining", "reconnecting"].includes(
    status,
  );

  const isHost = Boolean(room?.hostId && room.hostId === localUser.id);

  /* =====================================
     PUBLIC ENGINE API
  ===================================== */

  return {
    localUser,

    settings,
    status,
    room,
    participants,
    remoteParticipants,
    remoteCursors,

    messages,
    activity,
    error,

    latency,
    connectionQuality,
    reconnectAttempts,
    connectedAt,

    statistics,

    participantCount: participants.length,

    remoteParticipantCount: remoteParticipants.length,

    isConnected,
    isConnecting,
    isHost,

    isReconnecting: status === "reconnecting",

    hasRoom: Boolean(room),

    createRoom,
    joinRoom,
    leaveRoom,
    reconnect,

    syncCamera,
    syncTransform,
    syncSelection,
    syncAnnotation,
    syncLighting,
    syncModel,
    syncCursor,

    sendMessage,

    updateSetting,
    resetSettings,

    clearActivity,
    clearError,
    resetStatistics,

    copyRoomCode,
    getInviteLink,
    copyInviteLink,

    isApplyingRemoteUpdate: () => applyingRemoteRef.current,
  };
}

export default useCollaboration;
