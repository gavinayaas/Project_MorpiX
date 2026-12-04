/* =========================================
   MORPHIX - ADVANCED GESTURE MAPPING
========================================= */

export const gestureMappings = {
  openPalm: "rotate",
  pinch: "zoom",
  fist: "stop",
  twoFingers: "toggleWireframe",
  thumbsUp: "resetCamera",
  pinchHold: "grab",
  pinchMove: "move",
  pinchRelease: "drop",
  indexFinger: "draw",
};

export const HAND_CONNECTIONS = [
  [0, 1],
  [1, 2],
  [2, 3],
  [3, 4],

  [0, 5],
  [5, 6],
  [6, 7],
  [7, 8],

  [5, 9],
  [9, 10],
  [10, 11],
  [11, 12],

  [9, 13],
  [13, 14],
  [14, 15],
  [15, 16],

  [13, 17],
  [17, 18],
  [18, 19],
  [19, 20],

  [0, 17],
];

export const DEFAULT_GESTURE_SETTINGS = {
  sensitivity: 0.5,
  smoothing: 0.65,
  cooldown: 450,
  hand: "any",
  showLandmarks: true,
  minConfidence: 0.6,
};

export const GESTURE_INFO = {
  none: {
    name: "Searching for hand",
    icon: "✦",
    action: "Place your hand inside the camera frame",
    color: "#94a3b8",
  },

  palm: {
    name: "Open Palm",
    icon: "✋",
    action: "Rotate the 3D model",
    color: "#ff6508",
  },

  pinch: {
    name: "Pinch",
    icon: "🤏",
    action: "Zoom or move selected object",
    color: "#8b5cf6",
  },

  fist: {
    name: "Closed Fist",
    icon: "✊",
    action: "Stop automatic rotation",
    color: "#ef4444",
  },

  two: {
    name: "Two Fingers",
    icon: "✌️",
    action: "Toggle wireframe mode",
    color: "#06b6d4",
  },

  thumb: {
    name: "Thumbs Up",
    icon: "👍",
    action: "Reset camera",
    color: "#10b981",
  },

  point: {
    name: "Index Finger",
    icon: "☝️",
    action: "Air drawing input",
    color: "#f59e0b",
  },

  grab: {
    name: "Object Grabbed",
    icon: "🤏",
    action: "Move selected object",
    color: "#a855f7",
  },

  release: {
    name: "Object Released",
    icon: "✋",
    action: "Drop selected object",
    color: "#10b981",
  },
};

/* =========================================
   LANDMARK DISTANCE
========================================= */

export function distance(a, b) {
  if (!a || !b) return 0;

  return Math.hypot(a.x - b.x, a.y - b.y, (a.z || 0) - (b.z || 0));
}

/* =========================================
   JOINT ANGLE
========================================= */

export function jointAngle(a, b, c) {
  if (!a || !b || !c) return 0;

  const ab = {
    x: a.x - b.x,
    y: a.y - b.y,
    z: (a.z || 0) - (b.z || 0),
  };

  const cb = {
    x: c.x - b.x,
    y: c.y - b.y,
    z: (c.z || 0) - (b.z || 0),
  };

  const dot = ab.x * cb.x + ab.y * cb.y + ab.z * cb.z;

  const magnitude = Math.hypot(ab.x, ab.y, ab.z) * Math.hypot(cb.x, cb.y, cb.z);

  if (!magnitude) return 0;

  const cosine = Math.max(-1, Math.min(1, dot / magnitude));

  return Math.acos(cosine) * (180 / Math.PI);
}

/* =========================================
   FINGER STATE DETECTION
========================================= */

export function getFingerStates(landmarks, sensitivity = 0.5) {
  if (!landmarks || landmarks.length < 21) {
    return {
      thumb: false,
      index: false,
      middle: false,
      ring: false,
      pinky: false,
    };
  }

  const p = landmarks;

  const threshold = 165 - sensitivity * 25;

  function extended(mcp, pip, dip, tip) {
    const pipAngle = jointAngle(p[mcp], p[pip], p[dip]);

    const dipAngle = jointAngle(p[pip], p[dip], p[tip]);

    return (
      pipAngle > threshold &&
      dipAngle > threshold - 15 &&
      distance(p[tip], p[0]) > distance(p[pip], p[0]) * 1.08
    );
  }

  return {
    thumb:
      jointAngle(p[2], p[3], p[4]) > 150 &&
      distance(p[4], p[5]) > distance(p[3], p[5]) * 1.15,

    index: extended(5, 6, 7, 8),

    middle: extended(9, 10, 11, 12),

    ring: extended(13, 14, 15, 16),

    pinky: extended(17, 18, 19, 20),
  };
}

/* =========================================
   NORMALIZED PINCH DISTANCE
========================================= */

export function getPinchDistance(landmarks) {
  if (!landmarks || landmarks.length < 21) {
    return Infinity;
  }

  const palmSize = Math.max(distance(landmarks[0], landmarks[9]), 0.0001);

  return distance(landmarks[4], landmarks[8]) / palmSize;
}

/* =========================================
   ADVANCED GESTURE CLASSIFICATION
========================================= */

export function classifyGesture(
  landmarks,
  sensitivity = 0.5,
  previousGesture = "none",
) {
  if (!landmarks || landmarks.length < 21) {
    return "none";
  }

  const p = landmarks;

  const fingers = getFingerStates(landmarks, sensitivity);

  const { thumb, index, middle, ring, pinky } = fingers;

  const pinchDistance = getPinchDistance(landmarks);

  const pinchThreshold = 0.22 + sensitivity * 0.18;

  // Hysteresis reduces rapid pinch switching.
  const releaseThreshold = pinchThreshold + 0.12;

  if (
    pinchDistance <
    (previousGesture === "pinch" ? releaseThreshold : pinchThreshold)
  ) {
    return "pinch";
  }

  if (index && middle && ring && pinky) {
    return "palm";
  }

  if (index && middle && !ring && !pinky) {
    return "two";
  }

  if (index && !middle && !ring && !pinky) {
    return "point";
  }

  if (!index && !middle && !ring && !pinky) {
    const thumbUp = thumb && p[4].y < p[3].y && p[4].y < p[2].y;

    return thumbUp ? "thumb" : "fist";
  }

  return "none";
}

/* =========================================
   LANDMARK SMOOTHING
========================================= */

export function smoothLandmarks(previous, current, smoothing = 0.65) {
  if (!current) return null;

  if (!previous || previous.length !== current.length) {
    return current.map((point) => ({
      ...point,
    }));
  }

  const alpha = Math.max(0, Math.min(0.95, smoothing));

  return current.map((point, index) => ({
    ...point,

    x: previous[index].x * alpha + point.x * (1 - alpha),

    y: previous[index].y * alpha + point.y * (1 - alpha),

    z: (previous[index].z || 0) * alpha + (point.z || 0) * (1 - alpha),
  }));
}

/* =========================================
   HAND MOVEMENT
========================================= */

export function getHandMovement(previous, current) {
  if (!previous || !current) {
    return { x: 0, y: 0, z: 0 };
  }

  return {
    x: current[9].x - previous[9].x,

    y: current[9].y - previous[9].y,

    z: (current[9].z || 0) - (previous[9].z || 0),
  };
}

/* =========================================
   GESTURE METADATA
========================================= */

export function getGestureInfo(gesture) {
  return GESTURE_INFO[gesture] || GESTURE_INFO.none;
}

/* Backward-compatible classifier */

export function classify(landmarks) {
  return classifyGesture(landmarks);
}
