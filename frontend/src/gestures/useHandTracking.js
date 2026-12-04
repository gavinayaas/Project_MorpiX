import { useEffect, useRef, useState } from "react";

import { FilesetResolver, HandLandmarker } from "@mediapipe/tasks-vision";

import {
  classifyGesture,
  smoothLandmarks,
  getPinchDistance,
  getHandMovement,
  DEFAULT_GESTURE_SETTINGS,
} from "./gestureMappings";

const MEDIAPIPE_VERSION = "0.10.22-rc.20250304";

const WASM_URL = `https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@${MEDIAPIPE_VERSION}/wasm`;

const MODEL_URL =
  "https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task";

const CONTINUOUS_GESTURES = new Set(["palm", "pinch", "point"]);

export function useHandTracking(enabled, onGesture, customSettings = {}) {
  const videoRef = useRef(null);
  const streamRef = useRef(null);
  const landmarkerRef = useRef(null);
  const animationRef = useRef(null);

  const callbackRef = useRef(onGesture);

  const settingsRef = useRef({
    ...DEFAULT_GESTURE_SETTINGS,
    ...customSettings,
  });

  const [status, setStatus] = useState("idle");
  const [gesture, setGesture] = useState("none");
  const [landmarks, setLandmarks] = useState([]);
  const [confidence, setConfidence] = useState(0);
  const [handedness, setHandedness] = useState("");
  const [fps, setFps] = useState(0);
  const [error, setError] = useState("");
  const [handDetected, setHandDetected] = useState(false);
  const [pinchDistance, setPinchDistance] = useState(0);
  const [grabActive, setGrabActive] = useState(false);
  const [movement, setMovement] = useState({
    x: 0,
    y: 0,
    z: 0,
  });

  useEffect(() => {
    callbackRef.current = onGesture;
  }, [onGesture]);

  useEffect(() => {
    settingsRef.current = {
      ...DEFAULT_GESTURE_SETTINGS,
      ...customSettings,
    };
  }, [customSettings]);

  useEffect(() => {
    if (!enabled) {
      setStatus("idle");
      setGesture("none");
      setLandmarks([]);
      setConfidence(0);
      setHandedness("");
      setFps(0);
      setError("");
      setHandDetected(false);
      setGrabActive(false);
      setPinchDistance(0);

      setMovement({
        x: 0,
        y: 0,
        z: 0,
      });

      return;
    }

    let active = true;
    let localStream = null;
    let localLandmarker = null;
    let localAnimation = null;

    let previousLandmarks = null;
    let previousGesture = "none";
    let previousHand = "";

    let candidateGesture = "none";
    let candidateFrames = 0;

    let lastVideoTime = -1;
    let lastInferenceTime = 0;
    let lastDispatchTime = -Infinity;
    let lastUiUpdate = 0;

    let pinchStartTime = null;
    let isGrabbing = false;

    let frameCount = 0;
    let fpsStart = performance.now();

    function scheduleFrame() {
      if (!active) return;

      localAnimation = requestAnimationFrame(processFrame);

      animationRef.current = localAnimation;
    }

    function emitGesture(detectedGesture, points, metadata) {
      callbackRef.current?.(detectedGesture, points, metadata);
    }

    function releaseGrab(now) {
      if (isGrabbing) {
        emitGesture("release", previousLandmarks, {
          timestamp: now,
          grabbing: false,
        });
      }

      isGrabbing = false;
      pinchStartTime = null;
    }

    function resetTracking(now) {
      releaseGrab(now);

      if (previousGesture !== "none") {
        emitGesture("none", null, {
          timestamp: now,
          grabbing: false,
        });
      }

      previousLandmarks = null;
      previousGesture = "none";
      previousHand = "";
      candidateGesture = "none";
      candidateFrames = 0;

      setGesture("none");
      setLandmarks([]);
      setConfidence(0);
      setHandedness("");
      setHandDetected(false);
      setGrabActive(false);
      setPinchDistance(0);

      setMovement({
        x: 0,
        y: 0,
        z: 0,
      });
    }

    function processFrame(now) {
      if (!active) return;

      const video = videoRef.current;

      if (!video || !localLandmarker || video.readyState < 2) {
        scheduleFrame();
        return;
      }

      // Limit inference to approximately 30 FPS.
      if (now - lastInferenceTime < 33) {
        scheduleFrame();
        return;
      }

      if (video.currentTime === lastVideoTime) {
        scheduleFrame();
        return;
      }

      lastInferenceTime = now;
      lastVideoTime = video.currentTime;

      try {
        const result = localLandmarker.detectForVideo(video, now);

        frameCount++;

        const elapsed = now - fpsStart;

        if (elapsed >= 1000) {
          setFps(Math.round((frameCount * 1000) / elapsed));

          frameCount = 0;
          fpsStart = now;
        }

        const settings = settingsRef.current;

        const detectedHands = result.landmarks || [];

        const handCategories = result.handedness || result.handednesses || [];

        let selectedIndex = -1;
        let highestScore = -1;

        for (let index = 0; index < detectedHands.length; index++) {
          const category = handCategories[index]?.[0];

          const name = category?.categoryName || "Unknown";

          const score = category?.score ?? 0;

          const matchesHand =
            settings.hand === "any" ||
            settings.hand.toLowerCase() === name.toLowerCase();

          if (
            matchesHand &&
            score >= settings.minConfidence &&
            score > highestScore
          ) {
            selectedIndex = index;
            highestScore = score;
          }
        }

        if (selectedIndex === -1) {
          if (previousLandmarks || previousGesture !== "none") {
            resetTracking(now);
          }

          scheduleFrame();
          return;
        }

        const rawLandmarks = detectedHands[selectedIndex];

        const category = handCategories[selectedIndex]?.[0];

        const currentHand = category?.categoryName || "Unknown";

        if (previousHand && previousHand !== currentHand) {
          resetTracking(now);
        }

        previousHand = currentHand;

        const filteredLandmarks = smoothLandmarks(
          previousLandmarks,
          rawLandmarks,
          settings.smoothing,
        );

        const currentMovement = getHandMovement(
          previousLandmarks,
          filteredLandmarks,
        );

        const currentPinch = getPinchDistance(filteredLandmarks);

        const detectedGesture = classifyGesture(
          filteredLandmarks,
          settings.sensitivity,
          previousGesture,
        );

        // Require consistent recognition across frames.
        if (detectedGesture === candidateGesture) {
          candidateFrames++;
        } else {
          candidateGesture = detectedGesture;
          candidateFrames = 1;
        }

        let stableGesture = previousGesture;

        if (candidateFrames >= 3) {
          stableGesture = candidateGesture;
        }

        const gestureChanged = stableGesture !== previousGesture;

        if (stableGesture === "pinch") {
          if (pinchStartTime === null) {
            pinchStartTime = now;
          }

          if (!isGrabbing && now - pinchStartTime >= 700) {
            isGrabbing = true;

            emitGesture("grab", filteredLandmarks, {
              timestamp: now,
              grabbing: true,
              movement: currentMovement,
              handedness: currentHand,
            });
          }
        } else {
          releaseGrab(now);
        }

        const continuous = CONTINUOUS_GESTURES.has(stableGesture);

        const dispatchInterval = continuous ? 45 : settings.cooldown;

        const canDispatch = now - lastDispatchTime >= dispatchInterval;

        const metadata = {
          timestamp: now,
          handedness: currentHand,
          confidence: highestScore,
          pinchDistance: currentPinch,
          movement: currentMovement,
          grabbing: isGrabbing,

          pinchDuration: pinchStartTime !== null ? now - pinchStartTime : 0,
        };

        if (stableGesture === "none" && gestureChanged) {
          emitGesture("none", filteredLandmarks, metadata);
        } else if (
          stableGesture !== "none" &&
          ((continuous && canDispatch) || (gestureChanged && canDispatch))
        ) {
          emitGesture(stableGesture, filteredLandmarks, metadata);

          lastDispatchTime = now;
        }

        // Limit React UI updates to around 20 FPS.
        if (now - lastUiUpdate >= 50) {
          setLandmarks(filteredLandmarks);
          setGesture(stableGesture);
          setConfidence(highestScore);
          setHandedness(currentHand);
          setHandDetected(true);
          setPinchDistance(currentPinch);
          setGrabActive(isGrabbing);
          setMovement(currentMovement);

          lastUiUpdate = now;
        }

        previousLandmarks = filteredLandmarks;

        previousGesture = stableGesture;

        scheduleFrame();
      } catch (err) {
        if (!active) return;

        setError(err.message || "Hand tracking failed.");

        setStatus("error");
        stopResources();
      }
    }

    function stopResources() {
      if (localAnimation !== null) {
        cancelAnimationFrame(localAnimation);

        localAnimation = null;
      }

      animationRef.current = null;

      if (localStream) {
        localStream.getTracks().forEach((track) => track.stop());

        if (videoRef.current?.srcObject === localStream) {
          videoRef.current.srcObject = null;
        }

        if (streamRef.current === localStream) {
          streamRef.current = null;
        }

        localStream = null;
      }

      if (localLandmarker) {
        if (landmarkerRef.current === localLandmarker) {
          landmarkerRef.current = null;
        }

        localLandmarker.close();
        localLandmarker = null;
      }
    }

    async function initialize() {
      try {
        setError("");
        setStatus("loading");

        if (!navigator.mediaDevices?.getUserMedia) {
          throw new Error("Camera access requires localhost or HTTPS.");
        }

        const vision = await FilesetResolver.forVisionTasks(WASM_URL);

        if (!active) return;

        const options = {
          baseOptions: {
            modelAssetPath: MODEL_URL,
            delegate: "CPU",
          },

          runningMode: "VIDEO",
          numHands: 2,

          minHandDetectionConfidence: 0.5,
          minHandPresenceConfidence: 0.5,
          minTrackingConfidence: 0.5,
        };

        const detector = await HandLandmarker.createFromOptions(
          vision,
          options,
        );

        if (!active) {
          detector.close();
          return;
        }

        localLandmarker = detector;
        landmarkerRef.current = detector;

        setStatus("requesting-camera");

        const stream = await navigator.mediaDevices.getUserMedia({
          audio: false,

          video: {
            facingMode: "user",

            width: {
              ideal: 640,
            },

            height: {
              ideal: 480,
            },

            frameRate: {
              ideal: 30,
              max: 30,
            },
          },
        });

        if (!active) {
          stream.getTracks().forEach((track) => track.stop());

          return;
        }

        localStream = stream;
        streamRef.current = stream;

        const video = videoRef.current;

        if (!video) {
          throw new Error("Camera preview element is unavailable.");
        }

        video.srcObject = stream;
        video.muted = true;
        video.playsInline = true;

        await video.play();

        if (!active) return;

        setStatus("tracking");

        fpsStart = performance.now();

        scheduleFrame();
      } catch (err) {
        if (!active) return;

        const messages = {
          NotAllowedError:
            "Camera permission denied. Allow camera access in your browser.",

          NotFoundError: "No webcam was detected.",

          NotReadableError: "The webcam may be in use by another application.",

          OverconstrainedError:
            "The camera does not support the requested settings.",

          SecurityError:
            "Camera access is blocked by browser security settings.",
        };

        setError(
          messages[err.name] ||
            err.message ||
            "Unable to initialize hand tracking.",
        );

        setStatus("error");

        stopResources();
      }
    }

    initialize();

    return () => {
      active = false;

      stopResources();
    };
  }, [enabled]);

  return {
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

    isLoading: status === "loading" || status === "requesting-camera",

    isTracking: status === "tracking",

    isActive: enabled && status === "tracking",
  };
}

export default useHandTracking;
