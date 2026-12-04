
import {
  useState,
  useEffect,
  useRef,
} from "react";

import { Link } from "react-router-dom";

import {
  Bot,
  Box,
  Sparkles,
  Send,
  Plus,
  Copy,
  Check,
  User,
  Scan,
  WandSparkles,
  Zap,
  Cpu,
  ArrowUpRight,
  RefreshCw,
  Square,
  MessageSquare,
} from "lucide-react";

import {
  checkAIHealth,
  sendAIMessage,
} from "../services/aiApi";

import "../styles/AIAssistant.css";

const MODES = [
  {
    id: "chat",
    label: "Assistant",
    icon: Bot,
  },
  {
    id: "create",
    label: "Create",
    icon: Box,
  },
  {
    id: "edit",
    label: "Edit",
    icon: WandSparkles,
  },
  {
    id: "inspect",
    label: "Inspect",
    icon: Scan,
  },
];

const SUGGESTIONS = [
  {
    title: "Create a 3D robot",
    description: "Explore procedural modeling",
    prompt:
      "Design a procedural 3D robot using Three.js geometry.",
    icon: Box,
    mode: "create",
  },
  {
    title: "Improve materials",
    description: "Realistic surface properties",
    prompt:
      "Explain how to create realistic metallic materials in Three.js.",
    icon: Sparkles,
    mode: "edit",
  },
  {
    title: "Inspect geometry",
    description: "Understand model topology",
    prompt:
      "Explain how to inspect a 3D model for topology and geometry problems.",
    icon: Scan,
    mode: "inspect",
  },
  {
    title: "Explore molecules",
    description: "Scientific visualization",
    prompt:
      "Explain how to visualize a water molecule using Three.js.",
    icon: Cpu,
    mode: "chat",
  },
];

function loadHistory() {
  try {
    const stored = JSON.parse(
      localStorage.getItem(
        "morphix-ai-history"
      ) || "[]"
    );

    return Array.isArray(stored)
      ? stored.filter(
          (item) =>
            ["user", "assistant"].includes(
              item.role
            ) &&
            typeof item.content === "string"
        ).slice(-60)
      : [];
  } catch {
    return [];
  }
}

export default function AIAssistant() {
  const [messages, setMessages] =
    useState(loadHistory);

  const [prompt, setPrompt] = useState("");

  const [mode, setMode] = useState("chat");

  const [online, setOnline] =
    useState(false);

  const [checking, setChecking] =
    useState(true);

  const [busy, setBusy] =
    useState(false);

  const [error, setError] =
    useState("");

  const [copied, setCopied] =
    useState(null);

  const [responseTime, setResponseTime] =
    useState(null);

  const [totalTokens, setTotalTokens] =
    useState(0);

  const bottomRef = useRef(null);
  const inputRef = useRef(null);
  const controllerRef = useRef(null);
  const busyRef = useRef(false);

  async function verifyConnection() {
    setChecking(true);

    try {
      const result = await checkAIHealth();

      setOnline(
        result.status === "ready" &&
        result.api_key_configured === true
      );
    } catch {
      setOnline(false);
    } finally {
      setChecking(false);
    }
  }

  useEffect(() => {
    verifyConnection();

    return () => {
      controllerRef.current?.abort();
    };
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(
        "morphix-ai-history",
        JSON.stringify(messages.slice(-60))
      );
    } catch {
      // Chat remains available in memory.
    }

    bottomRef.current?.scrollIntoView({
      behavior: "smooth",
      block: "end",
    });
  }, [messages, busy]);

  async function send(
    text = prompt,
    selectedMode = mode
  ) {
    const content = text.trim();

    if (
      !content ||
      busyRef.current ||
      !online
    ) return;

    busyRef.current = true;

    const previousHistory = messages;

    const userMessage = {
      id: crypto.randomUUID(),
      role: "user",
      content,
      time: Date.now(),
    };

    setMessages((previous) => [
      ...previous,
      userMessage,
    ]);

    setPrompt("");
    setError("");
    setBusy(true);
    setMode(selectedMode);

    const controller =
      new AbortController();

    controllerRef.current = controller;

    const timeout = setTimeout(
      () => controller.abort(),
      70000
    );

    try {
      const result = await sendAIMessage({
        message: content,
        mode: selectedMode,
        history: previousHistory,
        signal: controller.signal,
      });

      if (controller.signal.aborted) return;

      setMessages((previous) => [
        ...previous,
        {
          id: crypto.randomUUID(),
          role: "assistant",
          content: result.reply,
          time: Date.now(),
          responseTime:
            result.response_time,
          tokens:
            result.usage?.total_tokens || 0,
        },
      ]);

      setResponseTime(
        result.response_time
      );

      setTotalTokens((previous) =>
        previous +
        (result.usage?.total_tokens || 0)
      );

    } catch (error) {
      if (error.name === "AbortError") {
        setError("Request cancelled or timed out.");
      } else {
        setError(error.message);
      }
    } finally {
      clearTimeout(timeout);

      busyRef.current = false;
      setBusy(false);
    }
  }

  function newChat() {
    if (busyRef.current) return;

    setMessages([]);
    setPrompt("");
    setError("");
    setResponseTime(null);
    setTotalTokens(0);

    inputRef.current?.focus();
  }

  async function copyMessage(message) {
    try {
      await navigator.clipboard.writeText(
        message.content
      );

      setCopied(message.id);

      setTimeout(
        () => setCopied(null),
        1800
      );
    } catch {
      setError("Clipboard access unavailable.");
    }
  }

  return (
    <section className="mai-page">

      {/* PREMIUM HEADER */}

      <header className="mai-header">

        <div className="mai-brand">

          <div className="mai-logo">
            <Bot size={28} />
          </div>

          <div>
            <span className="mai-eyebrow">
              INTELLIGENT WORKSPACE
            </span>

            <h1>MorphiX AI</h1>

            <p>
              Powered by GPT-OSS 120B
            </p>
          </div>

        </div>

        <div className="mai-header-actions">

          <button
            className={
              "mai-status " +
              (online ? "online" : "offline")
            }
            onClick={verifyConnection}
            disabled={checking}
          >
            <i />

            {checking
              ? "Connecting..."
              : online
                ? "AI Online"
                : "Disconnected"}

            <RefreshCw size={13} />
          </button>

          <button
            className="mai-new-chat"
            onClick={newChat}
            disabled={busy}
          >
            <Plus size={17} />
            New chat
          </button>

        </div>

      </header>

      {/* MODEL INFORMATION */}

      <div className="mai-model-bar">

        <div>
          <Cpu size={16} />
          GPT-OSS 120B
        </div>

        <div>
          <Zap size={16} />

          {responseTime !== null
            ? `${Math.round(
                responseTime * 1000
              )} ms`
            : "Groq inference"}
        </div>

        <div>
          <MessageSquare size={16} />

          {totalTokens.toLocaleString()} tokens
        </div>

      </div>

      {/* CHAT WORKSPACE */}

      <div className="mai-workspace">

        <aside className="mai-sidebar">

          <span className="mai-sidebar-label">
            AI WORKFLOWS
          </span>

          {MODES.map((item) => (
            <button
              key={item.id}
              className={
                "mai-mode " +
                (mode === item.id
                  ? "active"
                  : "")
              }
              aria-pressed={
                mode === item.id
              }
              onClick={() =>
                setMode(item.id)
              }
            >
              <item.icon size={18} />

              {item.label}
            </button>
          ))}

          <div className="mai-sidebar-divider" />

          <span className="mai-sidebar-label">
            WORKSPACES
          </span>

          <Link to="/app/creation">
            <Box size={16} />
            Creation Studio
            <ArrowUpRight size={13} />
          </Link>

          <Link to="/app/editor">
            <WandSparkles size={16} />
            Model Editor
            <ArrowUpRight size={13} />
          </Link>

          <Link to="/app/studio">
            <Scan size={16} />
            3D Studio
            <ArrowUpRight size={13} />
          </Link>

          <div className="mai-provider-card">

            <div className="mai-provider-icon">
              <Zap size={23} />
            </div>

            <strong>Groq AI Engine</strong>

            <p>
              Cloud-powered inference.
              No local GPU required.
            </p>

            <span>
              GPT-OSS 120B
            </span>

          </div>

        </aside>

        <main className="mai-chat">

          <div className="mai-messages">

            {!messages.length && (
              <div className="mai-welcome">

                <div className="mai-orb">
                  <Bot size={45} />
                </div>

                <span className="mai-welcome-label">
                  YOUR AI CREATIVE PARTNER
                </span>

                <h2>
                  What will we{" "}
                  <em>create today?</em>
                </h2>

                <p>
                  Explore ideas, design models,
                  understand geometry and
                  accelerate your 3D workflow.
                </p>

                <div className="mai-suggestions">

                  {SUGGESTIONS.map((item) => (
                    <button
                      key={item.title}
                      disabled={!online || busy}
                      onClick={() =>
                        send(
                          item.prompt,
                          item.mode
                        )
                      }
                    >
                      <item.icon size={23} />

                      <strong>
                        {item.title}
                      </strong>

                      <span>
                        {item.description}
                      </span>

                      <ArrowUpRight
                        className="mai-card-arrow"
                        size={15}
                      />
                    </button>
                  ))}

                </div>

              </div>
            )}

            {messages.map((message, index) => (
              <article
                key={message.id || index}
                className={
                  "mai-message " +
                  message.role
                }
              >

                <div className="mai-avatar">

                  {message.role === "assistant"
                    ? <Bot size={20} />
                    : <User size={20} />}

                </div>

                <div className="mai-message-body">

                  <div className="mai-message-header">

                    <strong>
                      {message.role === "assistant"
                        ? "MorphiX AI"
                        : "You"}
                    </strong>

                    {message.responseTime != null && (
                      <span>
                        <Zap size={12} />

                        {Math.round(
                          message.responseTime *
                          1000
                        )} ms
                      </span>
                    )}

                  </div>

                  <div className="mai-message-text">
                    {message.content}
                  </div>

                  {message.role === "assistant" && (
                    <button
                      className="mai-copy"
                      onClick={() =>
                        copyMessage(message)
                      }
                    >
                      {copied === message.id
                        ? <Check size={14} />
                        : <Copy size={14} />}

                      {copied === message.id
                        ? "Copied"
                        : "Copy response"}
                    </button>
                  )}

                </div>

              </article>
            ))}

            {busy && (
              <article className="mai-message assistant">

                <div className="mai-avatar">
                  <Bot size={20} />
                </div>

                <div className="mai-thinking">
                  <i />
                  <i />
                  <i />

                  <span>
                    MorphiX is thinking...
                  </span>
                </div>

              </article>
            )}

            <div ref={bottomRef} />

          </div>

          {/* INPUT AREA */}

          <footer className="mai-composer">

            {error && (
              <div
                className="mai-error"
                role="alert"
              >
                {error}
              </div>
            )}

            {!online && !checking && (
              <div className="mai-error">
                AI backend unavailable.
                Start port 8001 and reconnect.

                <button
                  onClick={verifyConnection}
                >
                  Retry
                </button>
              </div>
            )}

            <div className="mai-input-box">

              <textarea
                ref={inputRef}
                value={prompt}
                maxLength={6000}
                placeholder={
                  online
                    ? "Describe your 3D idea..."
                    : "Waiting for AI connection..."
                }
                onChange={(event) =>
                  setPrompt(event.target.value)
                }
                onKeyDown={(event) => {
                  if (
                    event.key === "Enter" &&
                    !event.shiftKey &&
                    !event.nativeEvent.isComposing
                  ) {
                    event.preventDefault();
                    send();
                  }
                }}
              />

              <div className="mai-input-actions">

                <span className="mai-mode-chip">
                  <Sparkles size={13} />
                  {mode}
                </span>

                <span className="mai-char-count">
                  {prompt.length}/6000
                </span>

                {busy ? (
                  <button
                    className="mai-send"
                    aria-label="Stop response"
                    onClick={() =>
                      controllerRef.current?.abort()
                    }
                  >
                    <Square size={17} />
                  </button>
                ) : (
                  <button
                    className="mai-send"
                    aria-label="Send message"
                    disabled={
                      !online ||
                      !prompt.trim()
                    }
                    onClick={() => send()}
                  >
                    <Send size={19} />
                  </button>
                )}

              </div>

            </div>

            <p className="mai-footer-note">
              GPT-OSS 120B · Groq Cloud ·
              Enter to send · Shift + Enter for new line
            </p>

          </footer>

        </main>

      </div>

    </section>
  );
}
