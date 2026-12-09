import {
  useState,
  useRef,
  useEffect,
  useCallback
} from "react";

export default function useCrewRoom() {
  const socketRef = useRef(null);

  const [room, setRoom] = useState(null);
  const [memberId, setMemberId] = useState(null);
  const [status, setStatus] = useState("offline");
  const [error, setError] = useState("");

  const disconnect = useCallback(() => {
    const socket = socketRef.current;

    socketRef.current = null;

    if (socket) {
      socket.onclose = null;
      socket.onmessage = null;
      socket.onerror = null;

      if (socket.readyState === WebSocket.OPEN) {
        socket.send(JSON.stringify({ type: "leave" }));
      }

      socket.close();
    }

    setRoom(null);
    setMemberId(null);
    setStatus("offline");
  }, []);

  const connect = useCallback((payload) => {
    disconnect();
    setError("");
    setStatus("connecting");

    const protocol =
      window.location.protocol === "https:"
        ? "wss:"
        : "ws:";

    const url =
      `${protocol}//${window.location.host}/api/crew/ws`;

    const socket = new WebSocket(url);

    socketRef.current = socket;

    socket.onopen = () => {
      if (socketRef.current !== socket) return;
      socket.send(JSON.stringify(payload));
    };

    socket.onmessage = event => {
      if (socketRef.current !== socket) return;

      try {
        const data = JSON.parse(event.data);

        switch (data.type) {
          case "joined":
            setMemberId(data.memberId);
            setStatus("connected");
            break;

          case "state":
            setRoom(data.room);
            break;

          case "error":
          case "removed":
          case "closed":
            setError(data.message);
            disconnect();
            break;

          default:
            break;
        }
      } catch {
        setError("Invalid server response");
      }
    };

    socket.onerror = () => {
      if (socketRef.current !== socket) return;
      setError("Connection failed. Check backend server.");
    };

    socket.onclose = () => {
      if (socketRef.current !== socket) return;

      socketRef.current = null;
      setStatus("offline");
      setRoom(null);
      setMemberId(null);
    };
  }, [disconnect]);

  const send = useCallback((data) => {
    const socket = socketRef.current;

    if (socket?.readyState !== WebSocket.OPEN) {
      setError("Room connection is unavailable");
      return false;
    }

    socket.send(JSON.stringify(data));
    return true;
  }, []);

  useEffect(() => {
    const timer = setInterval(() => {
      const socket = socketRef.current;

      if (socket?.readyState === WebSocket.OPEN) {
        socket.send(JSON.stringify({ type: "ping" }));
      }
    }, 20000);

    return () => {
      clearInterval(timer);

      const socket = socketRef.current;
      socketRef.current = null;

      if (socket) {
        socket.onopen = null;
        socket.onmessage = null;
        socket.onerror = null;
        socket.onclose = null;
        socket.close();
      }
    };
  }, []);

  return {
    room,
    memberId,
    status,
    error,
    isHost: room?.host === memberId && !!room,
    createRoom: (name, roomName) =>
      connect({ type: "create", name, roomName }),
    joinRoom: (name, code) =>
      connect({ type: "join", name, code }),
    leaveRoom: disconnect,
    sendMessage: message =>
      send({ type: "message", message }),
    renameRoom: name =>
      send({ type: "rename", name }),
    removeMember: memberId =>
      send({ type: "remove", memberId }),

    addShape: shape =>
      send({ type: "shape_add", shape }),

    updateShape: (id, operation, color) =>
      send({
        type: "shape_update",
        id,
        operation,
        color
      }),

    deleteShape: id =>
      send({ type: "shape_delete", id }),

    clearScene: () =>
      send({ type: "scene_clear" }),

    closeRoom: () =>
      send({ type: "close" })
  };
}
