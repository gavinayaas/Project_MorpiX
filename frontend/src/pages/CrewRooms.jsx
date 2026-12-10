import {
  useState,
  useEffect,
  useRef
} from "react";

import { useSearchParams } from "react-router-dom";

import {
  Users,
  Plus,
  LogIn,
  LogOut,
  Copy,
  Crown,
  Send,
  Shield,
  Activity,
  MessageCircle,
  Globe,
  Link2,
  UserMinus,
  Pencil,
  X,
  Check,
  Sparkles,
  Layers
} from "lucide-react";

import useCrewRoom from "../collaboration/useCrewRoom";

import "../styles/CrewRooms.css";

function formatTime(value) {
  return new Date(value).toLocaleTimeString([], {
    hour: "2-digit",
    minute: "2-digit"
  });
}

function initials(name) {
  return name
    .split(/\s+/)
    .slice(0, 2)
    .map(word => word[0])
    .join("")
    .toUpperCase();
}

export default function CrewRooms() {
  const [params] = useSearchParams();

  const crew = useCrewRoom();

  const {
    room,
    memberId,
    status,
    error,
    isHost
  } = crew;

  const [name, setName] = useState("");
  const [nameConfirmed, setNameConfirmed] = useState(false);

  function confirmName(event) {
    event.preventDefault();

    if (!name.trim()) return;

    setName(name.trim());
    setNameConfirmed(true);
  }
  const [roomName, setRoomName] = useState("");
  const [code, setCode] = useState(
    params.get("room") || ""
  );

  const [message, setMessage] = useState("");
  const [copied, setCopied] = useState("");
  const [rename, setRename] = useState(false);
  const [newName, setNewName] = useState("");

  const chatRef = useRef(null);
  const copyTimer = useRef(null);

  const connecting = status === "connecting";

  useEffect(() => {
    if (chatRef.current) {
      chatRef.current.scrollTop =
        chatRef.current.scrollHeight;
    }
  }, [room?.messages]);

  useEffect(() => {
    return () => clearTimeout(copyTimer.current);
  }, []);

  async function copyValue(value, type) {
    try {
      await navigator.clipboard.writeText(value);

      setCopied(type);

      clearTimeout(copyTimer.current);

      copyTimer.current = setTimeout(
        () => setCopied(""),
        1800
      );
    } catch {
      window.prompt("Copy this value", value);
    }
  }

  function copyInvite() {
    const url = new URL(window.location.href);

    url.search = "";
    url.searchParams.set("room", room.code);

    copyValue(url.href, "invite");
  }

  function submitMessage(event) {
    event.preventDefault();

    if (!message.trim()) return;

    if (crew.sendMessage(message.trim())) {
      setMessage("");
    }
  }

  return (
    <main className="mxcr">

      <header className="mxcr-header">

        <div>
          <span className="mxcr-kicker">
            <Users size={15} />
            MORPHIX / CREATIVE NETWORK
          </span>

          <h1>Crew Rooms<span>.</span></h1>

          <p>
            Connect with creators. Share ideas.
            Build extraordinary things together.
          </p>
        </div>

        <div className="mxcr-connection">
          <i className={room ? "online" : ""} />
          {room
            ? "Connected"
            : connecting
              ? "Connecting"
              : "Standby"}
        </div>

      </header>

      <section className="mxcr-stats">

        {[
          [Users, "Active participants",
            room?.members.length || 0],

          [MessageCircle, "Room messages",
            room?.messages.length || 0],

          [Shield, "Your role",
            room ? isHost ? "Host" : "Member" : "Guest"],

          [Globe, "Connection",
            room ? "Live" : "Offline"]

        ].map(([Icon, label, value]) => (
          <article key={label}>
            <Icon size={22} />

            <div>
              <small>{label}</small>
              <strong>{value}</strong>
            </div>
          </article>
        ))}

      </section>

      {error && (
        <div className="mxcr-error" role="alert">
          {error}
        </div>
      )}

      {!room ? (
        <>
          <section className="mxcr-welcome">

            <div className="mxcr-orbit orbit-one" />
            <div className="mxcr-orbit orbit-two" />
            <div className="mxcr-orbit orbit-three" />

            <div className="mxcr-welcome-icon">
              <Layers size={42} strokeWidth={1.2} />
            </div>

            <span className="mxcr-kicker">
              CREATE WITHOUT BOUNDARIES
            </span>

            <h2>Great ideas grow together.</h2>

            <p>
              Create your own private crew or join
              an existing creative session.
            </p>

          </section>

          <section className="mxcr-identity">

            <div>
              <span className="mxcr-kicker">
                YOUR CREATIVE IDENTITY
              </span>
              <h3>Display name</h3>
            </div>

            <form
              className="mxcr-name-form"
              onSubmit={confirmName}
            >
              <div className="mxcr-name-input-row">
                <input
                  value={name}
                  maxLength={50}
                  onChange={event => {
                    setName(event.target.value);
                    setNameConfirmed(false);
                  }}
                  placeholder="Enter your name"
                  aria-label="Display name"
                />

                <button
                  type="submit"
                  className={`mxcr-confirm-name ${
                    nameConfirmed ? "confirmed" : ""
                  }`}
                  disabled={!name.trim()}
                >
                  <Check size={17} />
                  {nameConfirmed ? "Confirmed" : "Confirm"}
                </button>
              </div>

              {nameConfirmed && (
                <span className="mxcr-name-success">
                  <Shield size={14} />
                  Display name confirmed. Ready to connect.
                </span>
              )}
            </form>

          </section>

          <section className="mxcr-entry-grid">

            <form
              className="mxcr-panel mxcr-entry"
              onSubmit={event => {
                event.preventDefault();

                crew.createRoom(
                  name.trim(),
                  roomName.trim()
                );
              }}
            >

              <div className="mxcr-feature-icon">
                <Plus size={28} />
              </div>

              <span className="mxcr-kicker">
                START SOMETHING NEW
              </span>

              <h2>Create a room</h2>

              <p>
                Start a private session and invite
                your creative team.
              </p>

              <label>
                Room name

                <input
                  value={roomName}
                  maxLength={80}
                  required
                  onChange={event =>
                    setRoomName(event.target.value)
                  }
                  placeholder="e.g. MorphiX Design Team"
                />
              </label>

              <button
                className="mxcr-primary"
                disabled={
                  connecting ||
                  !name.trim() ||
                  !roomName.trim()
                }
              >
                <Plus size={18} />
                {connecting ? "Connecting..." : "Create Room"}
              </button>

            </form>

            <form
              className="mxcr-panel mxcr-entry"
              onSubmit={event => {
                event.preventDefault();

                crew.joinRoom(
                  name.trim(),
                  code.trim()
                );
              }}
            >

              <div className="mxcr-feature-icon">
                <LogIn size={28} />
              </div>

              <span className="mxcr-kicker">
                CONNECT WITH YOUR CREW
              </span>

              <h2>Join a room</h2>

              <p>
                Enter an invitation code to join
                your team's live session.
              </p>

              <label>
                Invitation code

                <input
                  value={code}
                  maxLength={16}
                  required
                  onChange={event =>
                    setCode(
                      event.target.value.toUpperCase()
                    )
                  }
                  placeholder="Enter room code"
                />
              </label>

              <button
                className="mxcr-secondary"
                disabled={
                  connecting ||
                  !name.trim() ||
                  !code.trim()
                }
              >
                <LogIn size={18} />
                Join Room
              </button>

            </form>

          </section>

          {connecting && (
            <button
              className="mxcr-secondary"
              onClick={crew.leaveRoom}
            >
              Cancel connection
            </button>
          )}

        </>
      ) : (
        <>

          <section className="mxcr-room-banner">

            <div className="mxcr-room-title">

              <div className="mxcr-feature-icon">
                <Users size={27} />
              </div>

              <div>
                <span className="mxcr-kicker">
                  LIVE CREATIVE SESSION
                </span>

                {rename ? (
                  <form
                    className="mxcr-rename"
                    onSubmit={event => {
                      event.preventDefault();

                      crew.renameRoom(newName);
                      setRename(false);
                    }}
                  >
                    <input
                      value={newName}
                      maxLength={80}
                      required
                      onChange={event =>
                        setNewName(event.target.value)
                      }
                    />

                    <button title="Save name">
                      <Check size={17} />
                    </button>

                    <button
                      type="button"
                      title="Cancel"
                      onClick={() => setRename(false)}
                    >
                      <X size={17} />
                    </button>
                  </form>
                ) : (
                  <div className="mxcr-title-row">

                    <h2>{room.name}</h2>

                    {isHost && (
                      <button
                        title="Rename room"
                        onClick={() => {
                          setNewName(room.name);
                          setRename(true);
                        }}
                      >
                        <Pencil size={15} />
                      </button>
                    )}

                  </div>
                )}

                <p>
                  {room.members.length} / 12 participants
                </p>

              </div>

            </div>

            <div className="mxcr-room-actions">

              <button
                className="mxcr-secondary"
                onClick={copyInvite}
              >
                {copied === "invite"
                  ? <Check size={17} />
                  : <Link2 size={17} />}

                {copied === "invite"
                  ? "Copied"
                  : "Invite members"}
              </button>

              <button
                className="mxcr-secondary"
                onClick={crew.leaveRoom}
              >
                <LogOut size={17} />
                Leave
              </button>

            </div>

          </section>

          <section className="mxcr-live-grid">

            <aside className="mxcr-panel">

              <div className="mxcr-panel-heading">
                <div>
                  <span className="mxcr-kicker">
                    YOUR TEAM
                  </span>

                  <h2>Participants</h2>
                </div>

                <Users size={20} />
              </div>

              <div className="mxcr-code">

                <small>INVITATION CODE</small>

                <div>
                  <strong>{room.code}</strong>

                  <button
                    title="Copy room code"
                    onClick={() =>
                      copyValue(room.code, "code")
                    }
                  >
                    {copied === "code"
                      ? <Check size={17} />
                      : <Copy size={17} />}
                  </button>
                </div>

              </div>

              <div className="mxcr-members">

                {room.members.map(member => (
                  <article
                    className="mxcr-member"
                    key={member.id}
                  >

                    <div className="mxcr-avatar">
                      {initials(member.name)}
                      <i />
                    </div>

                    <div className="mxcr-member-info">
                      <strong>
                        {member.name}
                        {member.id === memberId
                          ? " (You)"
                          : ""}
                      </strong>

                      <small>
                        {member.role === "Host" &&
                          <Crown size={12} />}
                        {member.role}
                      </small>
                    </div>

                    {isHost &&
                      member.id !== memberId && (
                        <button
                          title={`Remove ${member.name}`}
                          onClick={() => {
                            if (window.confirm(
                              `Remove ${member.name}?`
                            )) {
                              crew.removeMember(member.id);
                            }
                          }}
                        >
                          <UserMinus size={16} />
                        </button>
                      )}

                  </article>
                ))}

              </div>

              {isHost && (
                <button
                  className="mxcr-close"
                  onClick={() => {
                    if (window.confirm(
                      "Close this room for everyone?"
                    )) {
                      crew.closeRoom();
                    }
                  }}
                >
                  <X size={16} />
                  Close room for everyone
                </button>
              )}

            </aside>

            <article className="mxcr-panel mxcr-chat">

              <div className="mxcr-panel-heading">

                <div>
                  <span className="mxcr-kicker">
                    CREATIVE CONVERSATION
                  </span>

                  <h2>Room Chat</h2>
                </div>

                <MessageCircle size={21} />

              </div>

              <div
                className="mxcr-chat-messages"
                ref={chatRef}
                role="log"
                aria-live="polite"
              >

                {!room.messages.length && (
                  <div className="mxcr-chat-empty">
                    <MessageCircle
                      size={42}
                      strokeWidth={1.2}
                    />

                    <h3>Start the conversation</h3>

                    <p>
                      Share your ideas with the crew.
                    </p>
                  </div>
                )}

                {room.messages.map(item => (
                  <div
                    key={item.id}
                    className={`mxcr-message ${
                      item.senderId === memberId
                        ? "own"
                        : ""
                    }`}
                  >

                    <div className="mxcr-message-meta">
                      <strong>{item.sender}</strong>
                      <time>{formatTime(item.time)}</time>
                    </div>

                    <p>{item.text}</p>

                  </div>
                ))}

              </div>

              <form
                className="mxcr-chat-input"
                onSubmit={submitMessage}
              >
                <input
                  value={message}
                  maxLength={1000}
                  onChange={event =>
                    setMessage(event.target.value)
                  }
                  placeholder="Share something with your crew..."
                  aria-label="Chat message"
                />

                <button
                  className="mxcr-primary"
                  disabled={!message.trim()}
                  title="Send message"
                >
                  <Send size={18} />
                </button>
              </form>

            </article>

            <aside className="mxcr-panel">

              <div className="mxcr-panel-heading">
                <div>
                  <span className="mxcr-kicker">
                    SESSION TIMELINE
                  </span>

                  <h2>Activity</h2>
                </div>

                <Activity size={20} />
              </div>

              <div className="mxcr-activity">

                {[...room.activity]
                  .reverse()
                  .map(item => (
                    <article key={item.id}>

                      <div className="mxcr-activity-dot" />

                      <div>
                        <p>{item.text}</p>
                        <time>
                          {formatTime(item.time)}
                        </time>
                      </div>

                    </article>
                  ))}

              </div>

            </aside>

          </section>

        </>
      )}

      <section className="mxcr-bottom">

        {[
          [
            Shield,
            "Invitation-only rooms",
            "Share your room code with trusted teammates."
          ],
          [
            Activity,
            "Real-time presence",
            "See participants join and leave instantly."
          ],
          [
            Sparkles,
            "Creative teamwork",
            "Exchange ideas in a dedicated team space."
          ]
        ].map(([Icon, title, description]) => (
          <article key={title}>
            <Icon size={24} />

            <div>
              <strong>{title}</strong>
              <p>{description}</p>
            </div>
          </article>
        ))}

      </section>

    </main>
  );
}
