import { useState, useMemo, useId } from "react";

import {
  Mic,
  MicOff,
  AudioLines,
  Settings2,
  Volume2,
  VolumeX,
  Sparkles,
  Activity,
  Search,
  History,
  ChevronDown,
  CheckCircle2,
  AlertCircle,
  RotateCcw,
  RotateCw,
  ZoomIn,
  ZoomOut,
  Download,
  Layers,
  Box,
  ScanLine,
  Clock,
  Trash2,
  Play,
  Pause,
  Terminal,
  Zap,
  Globe,
  Command,
  X,
  Loader2,
  Send,
  ShieldCheck,
} from "lucide-react";

import useVoiceRecognition from "./voiceRecognition";
import {
  DEFAULT_VOICE_SETTINGS,
  VOICE_COMMANDS,
  VOICE_LANGUAGES,
  getCommandCategories,
  searchCommands,
} from "./voiceCommands";

import "./voice.css";

/* =========================================
   COMMAND ICONS
========================================= */

const COMMAND_ICONS = {
  "rotate-ccw": RotateCcw,
  "rotate-cw": RotateCw,
  "zoom-in": ZoomIn,
  "zoom-out": ZoomOut,
  "refresh-cw": RotateCcw,
  play: Play,
  pause: Pause,
  grid: Box,
  layers: Layers,
  scan: ScanLine,
  network: Box,
  "move-up-right": Activity,
  box: Box,
  "scan-search": Search,
  ruler: Activity,
  undo: RotateCcw,
  redo: RotateCw,
  sparkles: Sparkles,
  download: Download,
};

const STATUS_LABELS = {
  idle: "Standby",
  starting: "Connecting microphone",
  listening: "Listening",
  recognizing: "Speech detected",
  processing: "Processing command",
  speaking: "Voice response",
  ready: "Ready",
  waiting: "Waiting for speech",
  reconnecting: "Reconnecting",
  error: "Connection error",
  unsupported: "Browser unsupported",
};

const EXAMPLE_COMMANDS = [
  "rotate left",
  "zoom in",
  "show wireframe",
  "reset view",
];

const WAVE_HEIGHTS = [
  14, 23, 35, 48, 26, 58, 72, 43, 82, 56, 94, 68, 100, 72, 88, 52, 76, 42, 61,
  33, 48, 29, 37, 21, 14,
];

/* =========================================
   REUSABLE SETTINGS COMPONENTS
========================================= */

function SettingToggle({ title, description, checked, onChange }) {
  return (
    <div className="mxv-setting-toggle">
      <div>
        <strong>{title}</strong>
        <small>{description}</small>
      </div>

      <button
        type="button"
        role="switch"
        aria-label={title}
        aria-checked={checked}
        className={["mxv-switch", checked ? "checked" : ""].join(" ")}
        onClick={() => onChange(!checked)}
      >
        <span />
      </button>
    </div>
  );
}

function SettingSlider({
  title,
  value,
  min,
  max,
  step,
  displayValue,
  onChange,
}) {
  const id = useId();

  const progress = ((value - min) / (max - min)) * 100;

  return (
    <div className="mxv-setting-slider">
      <label htmlFor={id}>
        {title}
        <strong>{displayValue}</strong>
      </label>

      <input
        id={id}
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        style={{
          "--range-progress": `${progress}%`,
        }}
        onChange={(event) => onChange(Number(event.target.value))}
      />
    </div>
  );
}

/* =========================================
   ANIMATED ACCORDION
========================================= */

function Accordion({ title, icon: Icon, expanded, onToggle, count, children }) {
  return (
    <div className={["mxv-accordion", expanded ? "expanded" : ""].join(" ")}>
      <button
        type="button"
        className="mxv-accordion-trigger"
        aria-expanded={expanded}
        onClick={onToggle}
      >
        <span className="mxv-accordion-title">
          <Icon size={17} />

          {title}

          {count !== undefined && (
            <small className="mxv-count-badge">{count}</small>
          )}
        </span>

        <ChevronDown className="mxv-chevron" size={17} />
      </button>

      <div
        className="mxv-accordion-content"
        inert={!expanded ? true : undefined}
      >
        <div className="mxv-accordion-inner">{children}</div>
      </div>
    </div>
  );
}

/* =========================================
   MAIN VOICE CONTROLLER
========================================= */

export default function VoiceController({
  enabled = false,
  onCommand,
  onToggle,
}) {
  const [settings, setSettings] = useState({
    ...DEFAULT_VOICE_SETTINGS,
  });

  const [settingsOpen, setSettingsOpen] = useState(false);

  const [libraryOpen, setLibraryOpen] = useState(false);

  const [historyOpen, setHistoryOpen] = useState(false);

  const [category, setCategory] = useState("All");

  const [search, setSearch] = useState("");

  const [manualInput, setManualInput] = useState("");

  const [manualBusy, setManualBusy] = useState(false);

  const [confirmClear, setConfirmClear] = useState(false);

  const {
    supported,
    status,
    listening,
    speaking,
    speechDetected,
    audioActive,
    transcript,
    interimTranscript,
    lastCommand,
    confidence,
    suggestions,
    history,
    error,
    commandCount,
    failedCount,
    totalAttempts,
    successRate,
    latency,
    isProcessing,
    isLoading,
    runManualCommand,
    clearHistory,
    clearTranscript,
    exportHistory,
    cancelSpeech,
    retry,
  } = useVoiceRecognition(enabled, onCommand, settings);

  const categories = useMemo(() => ["All", ...getCommandCategories()], []);

  const filteredCommands = useMemo(() => {
    return searchCommands(search).filter(
      (item) => category === "All" || item.category === category,
    );
  }, [search, category]);

  const confidencePercent = Math.round(confidence * 100);

  const waveActive = speechDetected || speaking;

  const busy = manualBusy || isProcessing || speaking;

  const activeStatus = listening || status === "recognizing";

  function updateSetting(key, value) {
    setSettings((previous) => ({
      ...previous,
      [key]: value,
    }));
  }

  function restoreDefaults() {
    setSettings({
      ...DEFAULT_VOICE_SETTINGS,
    });
  }

  async function executeManual(command) {
    if (!command.trim() || busy) return;

    setManualBusy(true);

    try {
      await runManualCommand(command);
    } finally {
      setManualBusy(false);
    }
  }

  async function handleManualSubmit(event) {
    event.preventDefault();

    if (!manualInput.trim() || busy) return;

    const command = manualInput.trim();

    setManualInput("");

    await executeManual(command);
  }

  function handleClearHistory() {
    if (!confirmClear) {
      setConfirmClear(true);
      return;
    }

    clearHistory();
    setConfirmClear(false);
  }

  function formatTime(timestamp) {
    return new Date(timestamp).toLocaleTimeString([], {
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
    });
  }

  return (
    <section
      className={[
        "mx-voice-panel",
        enabled ? "mx-voice-enabled" : "",
        activeStatus ? "mx-voice-active" : "",
        speaking ? "mx-voice-speaking" : "",
      ].join(" ")}
    >
      {/* =====================================
          HEADER
      ===================================== */}

      <header className="mxv-header">
        <div className="mxv-heading">
          <div className="mxv-header-icon">
            <AudioLines size={24} />
            <span className="mxv-icon-orbit" />
          </div>

          <div>
            <span className="mxv-eyebrow">VOCAL INTELLIGENCE</span>

            <h3>Voice Control</h3>

            <p>Command your 3D workspace</p>
          </div>
        </div>

        <div className="mxv-header-actions">
          <button
            type="button"
            className={["mxv-icon-button", settingsOpen ? "active" : ""].join(
              " ",
            )}
            aria-label="Voice settings"
            aria-expanded={settingsOpen}
            title="Voice settings"
            onClick={() => setSettingsOpen(!settingsOpen)}
          >
            <Settings2 size={18} />
          </button>

          {typeof onToggle === "function" && (
            <button
              type="button"
              className={["mxv-power-button", enabled ? "active" : ""].join(
                " ",
              )}
              aria-pressed={enabled}
              onClick={() => onToggle(!enabled)}
            >
              {enabled ? <Mic size={16} /> : <MicOff size={16} />}

              {enabled ? "ON" : "OFF"}
            </button>
          )}
        </div>
      </header>

      {/* =====================================
          STATUS BAR
      ===================================== */}

      <div className="mxv-status-bar">
        <div
          role="status"
          className={[
            "mxv-status",
            status === "error" || status === "unsupported"
              ? "error"
              : activeStatus
                ? "active"
                : speaking
                  ? "speaking"
                  : isLoading || isProcessing
                    ? "loading"
                    : "idle",
          ].join(" ")}
        >
          <span className="mxv-status-dot" />

          {STATUS_LABELS[status] || status}
        </div>

        <span className="mxv-engine-label">
          <Zap size={12} />
          Speech Engine
        </span>

        <span className="mxv-language-label">
          <Globe size={13} />

          {settings.language}
        </span>
      </div>

      {/* =====================================
          CINEMATIC VOICE VISUALIZER
      ===================================== */}

      <div
        className={[
          "mxv-visualizer",
          enabled ? "enabled" : "",
          waveActive ? "wave-active" : "",
          speaking ? "speaking" : "",
        ].join(" ")}
      >
        <div className="mxv-visualizer-grid" />

        <div className="mxv-ambient-glow" />

        <span className="mxv-visualizer-tag">
          <span
            className={audioActive ? "mxv-live-dot active" : "mxv-live-dot"}
          />

          {audioActive ? "MICROPHONE ACTIVE" : "VOICE INTERFACE"}
        </span>

        <button
          type="button"
          className={[
            "mxv-mute-feedback",
            !settings.voiceFeedback ? "muted" : "",
          ].join(" ")}
          aria-label={
            settings.voiceFeedback
              ? "Mute voice feedback"
              : "Enable voice feedback"
          }
          title={
            settings.voiceFeedback
              ? "Mute voice feedback"
              : "Enable voice feedback"
          }
          onClick={() => {
            if (settings.voiceFeedback) {
              cancelSpeech();
            }

            updateSetting("voiceFeedback", !settings.voiceFeedback);
          }}
        >
          {settings.voiceFeedback ? (
            <Volume2 size={17} />
          ) : (
            <VolumeX size={17} />
          )}
        </button>

        <div className="mxv-microphone-stage">
          <div className="mxv-mic-ring ring-one" />
          <div className="mxv-mic-ring ring-two" />
          <div className="mxv-mic-ring ring-three" />

          <div className="mxv-mic-orbit">
            <span />
          </div>

          <button
            type="button"
            className={[
              "mxv-mic-button",
              activeStatus ? "listening" : "",
              speaking ? "speaking" : "",
            ].join(" ")}
            disabled={!supported || typeof onToggle !== "function"}
            aria-label={enabled ? "Disable microphone" : "Enable microphone"}
            aria-pressed={enabled}
            onClick={() => onToggle?.(!enabled)}
          >
            {isLoading ? (
              <Loader2 className="mxv-spin" size={34} />
            ) : speaking ? (
              <Volume2 size={34} />
            ) : enabled ? (
              <Mic size={34} />
            ) : (
              <MicOff size={34} />
            )}
          </button>
        </div>

        <div
          className={["mxv-waveform", waveActive ? "animated" : ""].join(" ")}
          aria-hidden="true"
        >
          {WAVE_HEIGHTS.map((height, index) => (
            <span
              key={index}
              style={{
                "--wave-height": `${height}%`,

                "--wave-delay": `${index * -0.065}s`,

                "--wave-duration": `${0.55 + (index % 5) * 0.13}s`,
              }}
            />
          ))}
        </div>

        <div className="mxv-visualizer-message">
          <h4>
            {!supported
              ? "Speech recognition unavailable"
              : speaking
                ? "MorphiX is responding"
                : speechDetected
                  ? "Recognizing your voice"
                  : isProcessing
                    ? "Executing command"
                    : isLoading
                      ? "Connecting voice engine"
                      : listening
                        ? "Listening to you"
                        : enabled
                          ? "Voice engine ready"
                          : "Activate voice control"}
          </h4>

          <p>
            {!supported
              ? "Use manual commands below"
              : settings.wakeWordEnabled
                ? `Say “Hey ${settings.wakeWord}” followed by a command`
                : "Try saying “Rotate left” or “Zoom in”"}
          </p>
        </div>

        {speaking && (
          <button
            type="button"
            className="mxv-stop-speaking"
            onClick={cancelSpeech}
          >
            <VolumeX size={14} />
            Stop response
          </button>
        )}

        {enabled && ["ready", "error"].includes(status) && supported && (
          <button type="button" className="mxv-retry-button" onClick={retry}>
            <RotateCcw size={14} />
            {status === "error" ? "Reconnect" : "Listen again"}
          </button>
        )}
      </div>

      {/* =====================================
          LIVE TRANSCRIPT
      ===================================== */}

      <div className="mxv-transcript-card">
        <div className="mxv-card-header">
          <span>
            <Terminal size={16} />
            Live Transcript
          </span>

          <button
            type="button"
            className="mxv-small-icon"
            aria-label="Clear transcript"
            title="Clear transcript"
            onClick={clearTranscript}
          >
            <X size={15} />
          </button>
        </div>

        <div className="mxv-transcript-body" aria-live="polite">
          {transcript || interimTranscript ? (
            <>
              {transcript && (
                <p className="mxv-final-transcript">{transcript}</p>
              )}

              {interimTranscript && (
                <p className="mxv-interim-transcript">
                  {interimTranscript}

                  <span className="mxv-cursor" />
                </p>
              )}
            </>
          ) : (
            <p className="mxv-empty-transcript">
              Recognized speech will appear here.
            </p>
          )}
        </div>

        <div className="mxv-confidence">
          <div>
            <span>Speech confidence</span>

            <strong>{confidence > 0 ? `${confidencePercent}%` : "—"}</strong>
          </div>

          <div className="mxv-progress">
            <span
              style={{
                width: `${confidencePercent}%`,
              }}
            />
          </div>
        </div>
      </div>

      {/* =====================================
          ERROR AND SUGGESTIONS
      ===================================== */}

      {error && (
        <div className="mxv-error-card" role="alert">
          <AlertCircle size={19} />

          <div>
            <strong>Voice engine notice</strong>

            <p>{error}</p>

            {suggestions.length > 0 && (
              <div className="mxv-suggestions">
                {suggestions.map((item) => (
                  <button
                    type="button"
                    key={item}
                    disabled={busy}
                    onClick={() => executeManual(item)}
                  >
                    {item}
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* =====================================
          LAST ACCEPTED COMMAND
      ===================================== */}

      {lastCommand && (
        <div className="mxv-command-success" key={lastCommand.historyId}>
          <div className="mxv-success-icon">
            <CheckCircle2 size={24} />
          </div>

          <div className="mxv-success-info">
            <span>COMMAND ACCEPTED</span>

            <h4>{lastCommand.command}</h4>

            <p>
              {lastCommand.category}
              {" · "}
              {lastCommand.matchType === "exact"
                ? "Exact match"
                : "Fuzzy match"}
            </p>
          </div>

          <div className="mxv-command-latency">
            <Zap size={14} />

            <strong>{lastCommand.latency} ms</strong>
          </div>
        </div>
      )}

      {/* =====================================
          MANUAL COMMAND TERMINAL
      ===================================== */}

      <form className="mxv-manual-form" onSubmit={handleManualSubmit}>
        <label>
          <Command size={15} />
          Manual command
        </label>

        <div className="mxv-input-wrapper">
          <Terminal size={17} />

          <input
            type="text"
            value={manualInput}
            aria-label="Manual voice command"
            placeholder="Type a command..."
            autoComplete="off"
            onChange={(event) => setManualInput(event.target.value)}
          />

          <button
            type="submit"
            aria-label="Execute command"
            disabled={!manualInput.trim() || busy}
          >
            {manualBusy ? (
              <Loader2 size={17} className="mxv-spin" />
            ) : (
              <Send size={17} />
            )}
          </button>
        </div>

        <div className="mxv-quick-commands">
          {EXAMPLE_COMMANDS.map((command) => (
            <button
              type="button"
              key={command}
              disabled={busy}
              onClick={() => executeManual(command)}
            >
              <Play size={11} />
              {command}
            </button>
          ))}
        </div>
      </form>

      {/* =====================================
          COMMAND ANALYTICS
      ===================================== */}

      <div className="mxv-metrics">
        <div className="mxv-metric">
          <div className="mxv-metric-label">
            <CheckCircle2 size={14} />
            Accepted
          </div>

          <strong>{commandCount}</strong>

          <small>Command dispatches</small>
        </div>

        <div className="mxv-metric">
          <div className="mxv-metric-label">
            <Activity size={14} />
            Acceptance rate
          </div>

          <strong>{totalAttempts ? `${successRate}%` : "—"}</strong>

          <div className="mxv-progress">
            <span
              style={{
                width: `${successRate}%`,
              }}
            />
          </div>
        </div>

        <div className="mxv-metric">
          <div className="mxv-metric-label">
            <Zap size={14} />
            Dispatch time
          </div>

          <strong>
            {lastCommand ? latency : "—"}

            <small> ms</small>
          </strong>

          <small>Command processing</small>
        </div>

        <div className="mxv-metric">
          <div className="mxv-metric-label">
            <AlertCircle size={14} />
            Failed attempts
          </div>

          <strong>{failedCount}</strong>

          <small>Unaccepted commands</small>
        </div>
      </div>

      {/* =====================================
          SEARCHABLE COMMAND LIBRARY
      ===================================== */}

      <Accordion
        title="Command Library"
        icon={Command}
        expanded={libraryOpen}
        onToggle={() => setLibraryOpen(!libraryOpen)}
        count={VOICE_COMMANDS.length}
      >
        <div className="mxv-library">
          <div className="mxv-search-box">
            <Search size={17} />

            <input
              type="search"
              value={search}
              placeholder="Search commands..."
              aria-label="Search voice commands"
              onChange={(event) => setSearch(event.target.value)}
            />
          </div>

          <div className="mxv-category-tabs">
            {categories.map((item) => (
              <button
                type="button"
                key={item}
                className={category === item ? "selected" : ""}
                aria-pressed={category === item}
                onClick={() => setCategory(item)}
              >
                {item}
              </button>
            ))}
          </div>

          <div className="mxv-command-grid">
            {filteredCommands.map((item) => {
              const Icon = COMMAND_ICONS[item.icon] || Command;

              return (
                <button
                  type="button"
                  key={item.id}
                  disabled={busy}
                  className="mxv-library-card"
                  onClick={() => executeManual(item.command)}
                >
                  <div className="mxv-library-icon">
                    <Icon size={19} />
                  </div>

                  <div className="mxv-library-info">
                    <strong>{item.command}</strong>

                    <small>{item.category}</small>
                  </div>

                  <Play className="mxv-library-play" size={13} />
                </button>
              );
            })}
          </div>

          {!filteredCommands.length && (
            <div className="mxv-empty-state">
              <Search size={26} />

              <strong>No commands found</strong>

              <p>Try another search or category.</p>
            </div>
          )}
        </div>
      </Accordion>

      {/* =====================================
          COMMAND HISTORY
      ===================================== */}

      <Accordion
        title="Command History"
        icon={History}
        expanded={historyOpen}
        onToggle={() => setHistoryOpen(!historyOpen)}
        count={history.length}
      >
        <div className="mxv-history">
          <div className="mxv-history-toolbar">
            <span>Recent activity</span>

            <div>
              <button
                type="button"
                className="mxv-history-action"
                disabled={!history.length}
                title="Export command history"
                aria-label="Export command history"
                onClick={exportHistory}
              >
                <Download size={15} />
              </button>

              <button
                type="button"
                className={["mxv-history-action", "danger"].join(" ")}
                disabled={!history.length}
                title="Clear command history"
                aria-label="Clear command history"
                onClick={handleClearHistory}
              >
                <Trash2 size={15} />
              </button>
            </div>
          </div>

          {confirmClear && (
            <div className="mxv-clear-confirm">
              <span>Clear all command history?</span>

              <button type="button" onClick={handleClearHistory}>
                Clear
              </button>

              <button type="button" onClick={() => setConfirmClear(false)}>
                Cancel
              </button>
            </div>
          )}

          <div className="mxv-history-list">
            {history.map((item) => (
              <div
                key={item.id}
                className={[
                  "mxv-history-item",
                  item.success ? "success" : "failed",
                ].join(" ")}
              >
                <div className="mxv-history-icon">
                  {item.success ? (
                    <CheckCircle2 size={18} />
                  ) : (
                    <AlertCircle size={18} />
                  )}
                </div>

                <div className="mxv-history-info">
                  <strong>{item.command || item.transcript}</strong>

                  <small>
                    {item.source === "manual"
                      ? "Manual command"
                      : "Voice command"}

                    {" · "}

                    {item.success ? "Accepted" : "Not accepted"}
                  </small>
                </div>

                <div className="mxv-history-time">
                  <Clock size={11} />

                  {formatTime(item.timestamp)}
                </div>

                {item.success && (
                  <button
                    type="button"
                    className="mxv-replay-button"
                    disabled={busy}
                    title="Repeat command"
                    aria-label={`Repeat ${item.command}`}
                    onClick={() => executeManual(item.command)}
                  >
                    <RotateCcw size={14} />
                  </button>
                )}
              </div>
            ))}
          </div>

          {!history.length && (
            <div className="mxv-empty-state">
              <History size={28} />

              <strong>No command history yet</strong>

              <p>Your recent commands will appear here.</p>
            </div>
          )}
        </div>
      </Accordion>

      {/* =====================================
          ADVANCED VOICE SETTINGS
      ===================================== */}

      <Accordion
        title="Advanced Settings"
        icon={Settings2}
        expanded={settingsOpen}
        onToggle={() => setSettingsOpen(!settingsOpen)}
      >
        <div className="mxv-settings">
          <div className="mxv-setting-select">
            <label htmlFor="mxv-language">
              <Globe size={15} />
              Recognition language
            </label>

            <select
              id="mxv-language"
              value={settings.language}
              onChange={(event) =>
                updateSetting("language", event.target.value)
              }
            >
              {VOICE_LANGUAGES.map((item) => (
                <option key={item.value} value={item.value}>
                  {item.label}
                </option>
              ))}
            </select>
          </div>

          <SettingToggle
            title="Continuous listening"
            description="Keep listening after each command"
            checked={settings.continuous}
            onChange={(value) => updateSetting("continuous", value)}
          />

          <SettingToggle
            title="Live transcription"
            description="Display speech while recognizing"
            checked={settings.interimResults}
            onChange={(value) => updateSetting("interimResults", value)}
          />

          <SettingToggle
            title="Voice feedback"
            description="Speak a response to accepted commands"
            checked={settings.voiceFeedback}
            onChange={(value) => {
              if (!value) cancelSpeech();

              updateSetting("voiceFeedback", value);
            }}
          />

          <SettingToggle
            title="Wake word activation"
            description="Require a wake word before each spoken command"
            checked={settings.wakeWordEnabled}
            onChange={(value) => updateSetting("wakeWordEnabled", value)}
          />

          {settings.wakeWordEnabled && (
            <div className="mxv-wake-word-card">
              <Sparkles size={18} />

              <div>
                <label htmlFor="mxv-wake-word">Custom wake word</label>

                <input
                  id="mxv-wake-word"
                  type="text"
                  value={settings.wakeWord}
                  maxLength={30}
                  onChange={(event) =>
                    updateSetting("wakeWord", event.target.value)
                  }
                  onBlur={() => {
                    if (!settings.wakeWord.trim()) {
                      updateSetting("wakeWord", "morphix");
                    }
                  }}
                />

                <small>Hey {settings.wakeWord}, zoom in</small>
              </div>
            </div>
          )}

          <SettingSlider
            title="Minimum speech confidence"
            value={settings.minConfidence}
            min={0.3}
            max={0.95}
            step={0.05}
            displayValue={`${Math.round(settings.minConfidence * 100)}%`}
            onChange={(value) => updateSetting("minConfidence", value)}
          />

          <SettingSlider
            title="Duplicate command cooldown"
            value={settings.cooldown}
            min={200}
            max={2000}
            step={100}
            displayValue={`${settings.cooldown} ms`}
            onChange={(value) => updateSetting("cooldown", value)}
          />

          <SettingSlider
            title="Response speech rate"
            value={settings.speechRate}
            min={0.5}
            max={1.8}
            step={0.1}
            displayValue={`${settings.speechRate.toFixed(1)}x`}
            onChange={(value) => updateSetting("speechRate", value)}
          />

          <SettingSlider
            title="Response voice pitch"
            value={settings.speechPitch}
            min={0.5}
            max={2}
            step={0.1}
            displayValue={settings.speechPitch.toFixed(1)}
            onChange={(value) => updateSetting("speechPitch", value)}
          />

          <SettingSlider
            title="Response volume"
            value={settings.speechVolume}
            min={0}
            max={1}
            step={0.05}
            displayValue={`${Math.round(settings.speechVolume * 100)}%`}
            onChange={(value) => updateSetting("speechVolume", value)}
          />

          <button
            type="button"
            className="mxv-reset-button"
            onClick={restoreDefaults}
          >
            <RotateCcw size={15} />
            Restore default settings
          </button>
        </div>
      </Accordion>

      {/* =====================================
          FOOTER
      ===================================== */}

      <footer className="mxv-footer">
        <span>
          <ShieldCheck size={13} />
          Browser-managed speech recognition
        </span>

        <span>MORPHIX ENGINE</span>
      </footer>
    </section>
  );
}
