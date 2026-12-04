import { useEffect, useRef, useState, useMemo } from "react";

import {
  Hand,
  Camera,
  CameraOff,
  Settings2,
  Activity,
  ScanLine,
  Zap,
  Fingerprint,
  ChevronDown,
  RotateCcw,
  CircleHelp,
  AlertCircle,
  CheckCircle2,
  Loader2,
  Move,
  Radio,
} from "lucide-react";

import useHandTracking from "./useHandTracking";

import {
  HAND_CONNECTIONS,
  DEFAULT_GESTURE_SETTINGS,
  GESTURE_INFO,
  getGestureInfo,
} from "./gestureMappings";

import "./gestures.css";

const GESTURE_GUIDE = ["palm", "pinch", "fist", "two", "thumb", "point"];

export default function HandGestureController({
  enabled = false,
  onGesture,
  onToggle,
}) {
  const canvasRef = useRef(null);

  const [settingsOpen, setSettingsOpen] = useState(false);

  const [guideOpen, setGuideOpen] = useState(false);

  const [settings, setSettings] = useState({
    ...DEFAULT_GESTURE_SETTINGS,
  });

  const {
    videoRef,
    status,
    gesture,
    landmarks,
    confidence,
    handedness,
    fps,
    error,
    handDetected,
    pinchDistance,
    grabActive,
    movement,
    isLoading,
    isTracking,
  } = useHandTracking(enabled, onGesture, settings);

  const gestureInfo = useMemo(() => getGestureInfo(gesture), [gesture]);

  const trackingConfidence = Math.round(confidence * 100);

  const movementStrength = Math.min(
    100,
    Math.round(Math.hypot(movement.x, movement.y, movement.z) * 1000),
  );

  const statusLabel = {
    idle: "Standby",
    loading: "Loading engine",
    "requesting-camera": "Connecting camera",
    tracking: handDetected ? "Hand detected" : "Searching for hand",
    error: "Connection error",
  }[status];

  function updateSetting(key, value) {
    setSettings((previous) => ({
      ...previous,
      [key]: value,
    }));
  }

  function resetSettings() {
    setSettings({
      ...DEFAULT_GESTURE_SETTINGS,
    });
  }

  /* =========================================
     LIVE HAND LANDMARK OVERLAY
  ========================================= */

  useEffect(() => {
    const canvas = canvasRef.current;
    const video = videoRef.current;

    if (!canvas) return;

    const context = canvas.getContext("2d");

    if (!context) return;

    const width = video?.videoWidth || 640;
    const height = video?.videoHeight || 480;

    if (canvas.width !== width) {
      canvas.width = width;
    }

    if (canvas.height !== height) {
      canvas.height = height;
    }

    context.clearRect(0, 0, width, height);

    if (!enabled || !settings.showLandmarks || !landmarks.length) {
      return;
    }

    context.save();

    // Match the mirrored camera preview.
    context.translate(width, 0);
    context.scale(-1, 1);

    const accent = grabActive ? "#a855f7" : gestureInfo.color;

    /* Hand connections */

    context.lineWidth = 3;
    context.lineCap = "round";
    context.lineJoin = "round";

    context.strokeStyle = accent;
    context.shadowColor = accent;
    context.shadowBlur = 10;

    HAND_CONNECTIONS.forEach(([a, b]) => {
      const start = landmarks[a];
      const end = landmarks[b];

      if (!start || !end) return;

      context.beginPath();

      context.moveTo(start.x * width, start.y * height);

      context.lineTo(end.x * width, end.y * height);

      context.stroke();
    });

    /* Landmark points */

    landmarks.forEach((point, index) => {
      const x = point.x * width;
      const y = point.y * height;

      const isTip = [4, 8, 12, 16, 20].includes(index);

      context.beginPath();
      context.arc(x, y, isTip ? 10 : 7, 0, Math.PI * 2);

      context.fillStyle = `${accent}30`;
      context.fill();

      context.beginPath();
      context.arc(x, y, isTip ? 5 : 3.5, 0, Math.PI * 2);

      context.fillStyle = accent;
      context.fill();

      context.strokeStyle = "#ffffff";
      context.lineWidth = 1.5;
      context.stroke();
    });

    /* Pinch connection */

    if (gesture === "pinch" && landmarks[4] && landmarks[8]) {
      const thumb = landmarks[4];
      const index = landmarks[8];

      const x = ((thumb.x + index.x) / 2) * width;

      const y = ((thumb.y + index.y) / 2) * height;

      context.setLineDash([5, 5]);
      context.strokeStyle = "#ffffff";
      context.lineWidth = 2;

      context.beginPath();

      context.moveTo(thumb.x * width, thumb.y * height);

      context.lineTo(index.x * width, index.y * height);

      context.stroke();

      context.setLineDash([]);

      context.beginPath();
      context.arc(x, y, 17, 0, Math.PI * 2);

      context.strokeStyle = accent;
      context.lineWidth = 3;
      context.stroke();
    }

    /* Index pointer */

    if (gesture === "point" && landmarks[8]) {
      const x = landmarks[8].x * width;
      const y = landmarks[8].y * height;

      context.strokeStyle = "#ff6508";
      context.lineWidth = 2;

      context.beginPath();
      context.arc(x, y, 16, 0, Math.PI * 2);
      context.stroke();

      context.beginPath();
      context.moveTo(x - 22, y);
      context.lineTo(x + 22, y);
      context.moveTo(x, y - 22);
      context.lineTo(x, y + 22);
      context.stroke();
    }

    context.restore();
  }, [
    enabled,
    landmarks,
    gesture,
    gestureInfo.color,
    grabActive,
    settings.showLandmarks,
    videoRef,
  ]);

  return (
    <section
      className={[
        "mx-gesture-panel",
        enabled ? "mx-gesture-enabled" : "",
        handDetected ? "mx-gesture-detected" : "",
      ].join(" ")}
      style={{
        "--gesture-accent": gestureInfo.color,
      }}
    >
      {/* =====================================
          HEADER
      ===================================== */}

      <header className="mxg-header">
        <div className="mxg-heading">
          <div className="mxg-header-icon">
            <Hand size={23} />
            <span className="mxg-icon-orbit" />
          </div>

          <div>
            <span className="mxg-eyebrow">SPATIAL INTELLIGENCE</span>

            <h3>Gesture Control</h3>

            <p>Touchless 3D interaction</p>
          </div>
        </div>

        <div className="mxg-header-actions">
          <button
            type="button"
            className={
              settingsOpen ? "mxg-icon-button active" : "mxg-icon-button"
            }
            title="Gesture settings"
            aria-label="Gesture settings"
            aria-expanded={settingsOpen}
            onClick={() => setSettingsOpen(!settingsOpen)}
          >
            <Settings2 size={18} />
          </button>

          {typeof onToggle === "function" && (
            <button
              type="button"
              className={
                enabled ? "mxg-power-button active" : "mxg-power-button"
              }
              onClick={() => onToggle(!enabled)}
              aria-pressed={enabled}
            >
              {enabled ? <Camera size={17} /> : <CameraOff size={17} />}

              {enabled ? "ON" : "OFF"}
            </button>
          )}
        </div>
      </header>

      {/* =====================================
          TRACKING STATUS
      ===================================== */}

      <div className="mxg-status-bar">
        <div
          className={[
            "mxg-status",
            isTracking
              ? "tracking"
              : status === "error"
                ? "error"
                : isLoading
                  ? "loading"
                  : "idle",
          ].join(" ")}
          role="status"
        >
          <span className="mxg-status-dot" />

          {statusLabel}
        </div>

        <div className="mxg-engine-label">
          <Zap size={12} />
          MediaPipe
        </div>

        <div className="mxg-fps">
          <Activity size={13} />
          {isTracking ? fps : 0} FPS
        </div>
      </div>

      {/* =====================================
          CAMERA VIEWPORT
      ===================================== */}

      <div
        className={[
          "mxg-camera",
          isTracking ? "live" : "",
          handDetected ? "detected" : "",
        ].join(" ")}
      >
        <video
          ref={videoRef}
          autoPlay
          muted
          playsInline
          className={isTracking ? "mxg-video visible" : "mxg-video"}
        />

        <canvas
          ref={canvasRef}
          className="mxg-landmark-canvas"
          aria-hidden="true"
        />

        <div className="mxg-camera-grid" />

        <div className="mxg-corner top-left" />
        <div className="mxg-corner top-right" />
        <div className="mxg-corner bottom-left" />
        <div className="mxg-corner bottom-right" />

        {isTracking && (
          <>
            <div className="mxg-scan-line" />

            <div className="mxg-camera-live">
              <span />
              LIVE CAMERA
            </div>

            <div className="mxg-camera-resolution">HAND TRACKING</div>
          </>
        )}

        {!enabled && (
          <div className="mxg-camera-placeholder">
            <div className="mxg-placeholder-icon">
              <CameraOff size={34} />
            </div>

            <h4>Camera is inactive</h4>

            <p>Enable gesture control to interact with your 3D model.</p>
          </div>
        )}

        {enabled && isLoading && (
          <div className="mxg-camera-placeholder">
            <div className="mxg-loading-orbit">
              <Loader2 size={34} />
            </div>

            <h4>
              {status === "requesting-camera"
                ? "Connecting camera"
                : "Initializing gesture engine"}
            </h4>

            <p>Preparing real-time hand tracking</p>
          </div>
        )}

        {enabled && status === "error" && (
          <div className="mxg-camera-placeholder">
            <div className="mxg-error-icon">
              <AlertCircle size={32} />
            </div>

            <h4>Camera unavailable</h4>

            <p>{error}</p>
          </div>
        )}

        {isTracking && !handDetected && (
          <div className="mxg-search-overlay">
            <ScanLine size={42} />

            <span>Position your hand in the frame</span>
          </div>
        )}

        {isTracking && handDetected && (
          <div className="mxg-detection-badge" key={gesture}>
            <span className="mxg-detection-emoji">{gestureInfo.icon}</span>

            <div>
              <small>DETECTED GESTURE</small>

              <strong>{gestureInfo.name}</strong>
            </div>
          </div>
        )}

        {grabActive && (
          <div className="mxg-grab-indicator">
            <Move size={15} />
            PINCH HOLD ACTIVE
          </div>
        )}
      </div>

      {/* =====================================
          LIVE GESTURE FEEDBACK
      ===================================== */}

      <div className="mxg-current-gesture" key={gesture}>
        <div className="mxg-gesture-symbol">{gestureInfo.icon}</div>

        <div className="mxg-current-info">
          <span>Current gesture</span>

          <h4>{gestureInfo.name}</h4>

          <p>{gestureInfo.action}</p>
        </div>

        {handDetected && (
          <CheckCircle2 className="mxg-detected-check" size={22} />
        )}
      </div>

      {/* =====================================
          TRACKING METRICS
      ===================================== */}

      <div className="mxg-metrics">
        <div className="mxg-metric">
          <div className="mxg-metric-label">
            <Fingerprint size={14} />
            Landmarks
          </div>

          <strong>
            {landmarks.length}
            <small> / 21</small>
          </strong>

          <div className="mxg-progress">
            <span
              style={{
                width: `${(landmarks.length / 21) * 100}%`,
              }}
            />
          </div>
        </div>

        <div className="mxg-metric">
          <div className="mxg-metric-label">
            <Activity size={14} />
            Handedness score
          </div>

          <strong>
            {trackingConfidence}
            <small>%</small>
          </strong>

          <div className="mxg-progress">
            <span
              style={{
                width: `${trackingConfidence}%`,
              }}
            />
          </div>
        </div>

        <div className="mxg-metric">
          <div className="mxg-metric-label">
            <Hand size={14} />
            Active hand
          </div>

          <strong>{handedness || "—"}</strong>

          <small className="mxg-metric-caption">
            {handDetected ? "Hand identified" : "Waiting for input"}
          </small>
        </div>

        <div className="mxg-metric">
          <div className="mxg-metric-label">
            <Radio size={14} />
            Tracking speed
          </div>

          <strong>
            {fps}
            <small> FPS</small>
          </strong>

          <small className="mxg-metric-caption">CPU inference</small>
        </div>
      </div>

      {/* =====================================
          MOVEMENT FEEDBACK
      ===================================== */}

      <div className="mxg-motion-card">
        <div className="mxg-motion-header">
          <span>
            <Activity size={15} />
            Motion intensity
          </span>

          <strong>{movementStrength}%</strong>
        </div>

        <div className="mxg-motion-track">
          {Array.from({ length: 24 }, (_, index) => (
            <span
              key={index}
              className={movementStrength > (index / 24) * 100 ? "active" : ""}
            />
          ))}
        </div>

        <div className="mxg-motion-details">
          <span>Pinch distance</span>

          <strong>{handDetected ? pinchDistance.toFixed(3) : "—"}</strong>
        </div>
      </div>

      {/* =====================================
          SETTINGS ACCORDION
      ===================================== */}

      <div
        className={["mxg-accordion", settingsOpen ? "expanded" : ""].join(" ")}
      >
        <button
          type="button"
          className="mxg-accordion-trigger"
          aria-expanded={settingsOpen}
          onClick={() => setSettingsOpen(!settingsOpen)}
        >
          <span>
            <Settings2 size={17} />
            Advanced Settings
          </span>

          <ChevronDown size={17} />
        </button>

        <div
          className="mxg-accordion-content"
          inert={!settingsOpen ? true : undefined}
        >
          <div className="mxg-accordion-inner">
            <div className="mxg-setting">
              <label htmlFor="mxg-sensitivity">
                Gesture sensitivity
                <strong>{Math.round(settings.sensitivity * 100)}%</strong>
              </label>

              <input
                id="mxg-sensitivity"
                type="range"
                min="0"
                max="1"
                step="0.05"
                value={settings.sensitivity}
                onChange={(event) =>
                  updateSetting("sensitivity", Number(event.target.value))
                }
              />

              <div className="mxg-range-labels">
                <span>Precise</span>
                <span>Responsive</span>
              </div>
            </div>

            <div className="mxg-setting">
              <label htmlFor="mxg-smoothing">
                Motion smoothing
                <strong>{Math.round(settings.smoothing * 100)}%</strong>
              </label>

              <input
                id="mxg-smoothing"
                type="range"
                min="0"
                max="0.95"
                step="0.05"
                value={settings.smoothing}
                onChange={(event) =>
                  updateSetting("smoothing", Number(event.target.value))
                }
              />

              <div className="mxg-range-labels">
                <span>Fast</span>
                <span>Smooth</span>
              </div>
            </div>

            <div className="mxg-setting">
              <label htmlFor="mxg-cooldown">
                Gesture cooldown
                <strong>{settings.cooldown} ms</strong>
              </label>

              <input
                id="mxg-cooldown"
                type="range"
                min="150"
                max="1200"
                step="50"
                value={settings.cooldown}
                onChange={(event) =>
                  updateSetting("cooldown", Number(event.target.value))
                }
              />
            </div>

            <div className="mxg-setting">
              <label htmlFor="mxg-confidence">
                Minimum handedness score
                <strong>{Math.round(settings.minConfidence * 100)}%</strong>
              </label>

              <input
                id="mxg-confidence"
                type="range"
                min="0.3"
                max="0.95"
                step="0.05"
                value={settings.minConfidence}
                onChange={(event) =>
                  updateSetting("minConfidence", Number(event.target.value))
                }
              />
            </div>

            <div className="mxg-setting">
              <label>Preferred hand</label>

              <div className="mxg-segmented">
                {[
                  ["any", "Auto"],
                  ["left", "Left"],
                  ["right", "Right"],
                ].map(([value, label]) => (
                  <button
                    type="button"
                    key={value}
                    className={settings.hand === value ? "selected" : ""}
                    aria-pressed={settings.hand === value}
                    onClick={() => updateSetting("hand", value)}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>

            <div className="mxg-switch-row">
              <div>
                <strong>Hand landmark overlay</strong>

                <small>Display live skeletal tracking</small>
              </div>

              <button
                type="button"
                role="switch"
                aria-label="Hand landmark overlay"
                aria-checked={settings.showLandmarks}
                className={[
                  "mxg-switch",
                  settings.showLandmarks ? "checked" : "",
                ].join(" ")}
                onClick={() =>
                  updateSetting("showLandmarks", !settings.showLandmarks)
                }
              >
                <span />
              </button>
            </div>

            <button
              type="button"
              className="mxg-reset-button"
              onClick={resetSettings}
            >
              <RotateCcw size={15} />
              Restore default settings
            </button>
          </div>
        </div>
      </div>

      {/* =====================================
          GESTURE GUIDE
      ===================================== */}

      <div className={["mxg-accordion", guideOpen ? "expanded" : ""].join(" ")}>
        <button
          type="button"
          className="mxg-accordion-trigger"
          aria-expanded={guideOpen}
          onClick={() => setGuideOpen(!guideOpen)}
        >
          <span>
            <CircleHelp size={17} />
            Gesture Reference
          </span>

          <ChevronDown size={17} />
        </button>

        <div
          className="mxg-accordion-content"
          inert={!guideOpen ? true : undefined}
        >
          <div className="mxg-accordion-inner">
            <div className="mxg-guide-grid">
              {GESTURE_GUIDE.map((key) => {
                const item = GESTURE_INFO[key];

                return (
                  <div
                    key={key}
                    className={[
                      "mxg-guide-card",
                      gesture === key && handDetected ? "recognized" : "",
                    ].join(" ")}
                    style={{
                      "--guide-accent": item.color,
                    }}
                  >
                    <div className="mxg-guide-icon">{item.icon}</div>

                    <div>
                      <strong>{item.name}</strong>

                      <small>{item.action}</small>
                    </div>

                    {gesture === key && handDetected && (
                      <span className="mxg-guide-active">
                        <CheckCircle2 size={14} />
                      </span>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      {/* =====================================
          FOOTER
      ===================================== */}

      <footer className="mxg-footer">
        <span>
          <span className="mxg-privacy-dot" />
          On-device processing
        </span>

        <span>MORPHIX ENGINE</span>
      </footer>
    </section>
  );
}
