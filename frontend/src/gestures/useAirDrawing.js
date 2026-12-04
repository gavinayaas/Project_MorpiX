import { useState, useRef, useEffect, useCallback } from "react";

import { Vector2, Vector3, Raycaster, Plane } from "three";

/* =========================================
   MORPHIX — AIR DRAWING ENGINE
========================================= */

export const DEFAULT_DRAWING_SETTINGS = {
  tool: "pen",
  color: "#ff6508",
  thickness: 3,
  opacity: 1,
  smoothing: 0.45,
  minPointDistance: 0.015,
  eraserRadius: 0.15,
  surfaceDrawing: true,
  drawOnEmptySpace: true,
  maxStrokes: 150,
  maxPointsPerStroke: 2500,
  laserColor: "#ff3344",
  laserSize: 0.045,
};

export const DRAWING_COLORS = [
  "#ff6508",
  "#ef4444",
  "#f59e0b",
  "#22c55e",
  "#06b6d4",
  "#3b82f6",
  "#8b5cf6",
  "#ec4899",
  "#ffffff",
  "#20232d",
];

export const DRAWING_TOOLS = [
  {
    id: "pen",
    name: "Precision Pen",
    description: "Create spatial annotations",
  },
  {
    id: "highlighter",
    name: "Highlighter",
    description: "Highlight important regions",
  },
  {
    id: "eraser",
    name: "Spatial Eraser",
    description: "Remove existing strokes",
  },
  {
    id: "laser",
    name: "Laser Pointer",
    description: "Point without drawing",
  },
];

/* =========================================
   COORDINATE UTILITIES
========================================= */

export function getFingerPoint(landmarks) {
  if (!landmarks?.[8]) return null;

  return {
    x: landmarks[8].x,
    y: landmarks[8].y,
    z: landmarks[8].z || 0,
  };
}

export function fingerToScreen(point) {
  return new Vector2((1 - point.x) * 2 - 1, 1 - point.y * 2);
}

function createId() {
  return (
    globalThis.crypto?.randomUUID?.() ||
    `${Date.now()}-${Math.random().toString(36).slice(2)}`
  );
}

function cloneStrokes(strokes) {
  return strokes.map((stroke) => ({
    ...stroke,
    points: stroke.points.map((point) => [...point]),
  }));
}

function calculateStrokeLength(points) {
  let length = 0;

  for (let i = 1; i < points.length; i++) {
    length += Math.hypot(
      points[i][0] - points[i - 1][0],
      points[i][1] - points[i - 1][1],
      points[i][2] - points[i - 1][2],
    );
  }

  return length;
}

/* =========================================
   POINT TO LINE SEGMENT DISTANCE
========================================= */

function distanceToSegment(point, start, end) {
  const a = new Vector3(...start);
  const b = new Vector3(...end);

  const segment = b.clone().sub(a);

  const lengthSquared = segment.lengthSq();

  if (lengthSquared === 0) {
    return point.distanceTo(a);
  }

  const t = Math.max(
    0,
    Math.min(1, point.clone().sub(a).dot(segment) / lengthSquared),
  );

  const closest = a.addScaledVector(segment, t);

  return point.distanceTo(closest);
}

/* =========================================
   AIR DRAWING HOOK
========================================= */

export function useAirDrawing({
  enabled = false,
  camera,
  model,
  controls,
  settings = {},
  onStrokeStart,
  onStrokeComplete,
  onStrokeErase,
  onDrawingChange,
  onLaserMove,
} = {}) {
  const [strokes, setStrokes] = useState([]);

  const [currentStroke, setCurrentStroke] = useState(null);

  const [laser, setLaser] = useState({
    visible: false,
    position: [0, 0, 0],
    color: "#ff3344",
    size: 0.045,
    onSurface: false,
  });

  const [status, setStatus] = useState("idle");

  const [historyState, setHistoryState] = useState({
    canUndo: false,
    canRedo: false,
  });

  const [statistics, setStatistics] = useState({
    totalStrokes: 0,
    totalPoints: 0,
    totalLength: 0,
    erasedStrokes: 0,
  });

  const configRef = useRef({
    ...DEFAULT_DRAWING_SETTINGS,
    ...settings,
  });

  const contextRef = useRef({
    enabled,
    camera,
    model,
    controls,
  });

  const callbacksRef = useRef({
    onStrokeStart,
    onStrokeComplete,
    onStrokeErase,
    onDrawingChange,
    onLaserMove,
  });

  const strokesRef = useRef([]);

  const activeStrokeRef = useRef(null);

  const previousPointRef = useRef(null);

  const controlsSessionRef = useRef(null);

  const eraseSessionRef = useRef(false);

  const lastRenderRef = useRef(0);

  const historyRef = useRef({
    past: [],
    future: [],
  });

  const raycasterRef = useRef(new Raycaster());

  const planeRef = useRef(new Plane());

  const intersectionRef = useRef(new Vector3());

  const directionRef = useRef(new Vector3());

  /* =========================================
     KEEP REFERENCES CURRENT
  ========================================= */

  useEffect(() => {
    configRef.current = {
      ...DEFAULT_DRAWING_SETTINGS,
      ...settings,
    };
  }, [settings]);

  useEffect(() => {
    contextRef.current = {
      enabled,
      camera,
      model,
      controls,
    };
  }, [enabled, camera, model, controls]);

  useEffect(() => {
    callbacksRef.current = {
      onStrokeStart,
      onStrokeComplete,
      onStrokeErase,
      onDrawingChange,
      onLaserMove,
    };
  }, [
    onStrokeStart,
    onStrokeComplete,
    onStrokeErase,
    onDrawingChange,
    onLaserMove,
  ]);

  /* =========================================
     STATISTICS ENGINE
  ========================================= */

  const updateStatistics = useCallback((items) => {
    let totalPoints = 0;
    let totalLength = 0;

    items.forEach((stroke) => {
      totalPoints += stroke.points.length;

      totalLength += calculateStrokeLength(stroke.points);
    });

    setStatistics((previous) => ({
      ...previous,
      totalStrokes: items.length,
      totalPoints,
      totalLength,
    }));
  }, []);

  /* =========================================
     HISTORY MANAGEMENT
  ========================================= */

  const updateHistoryState = useCallback(() => {
    setHistoryState({
      canUndo: historyRef.current.past.length > 0,

      canRedo: historyRef.current.future.length > 0,
    });
  }, []);

  const saveHistory = useCallback(() => {
    const history = historyRef.current;

    history.past.push(cloneStrokes(strokesRef.current));

    // Limit memory consumption.

    if (history.past.length > 25) {
      history.past.shift();
    }

    history.future = [];

    updateHistoryState();
  }, [updateHistoryState]);

  const applyStrokes = useCallback(
    (items) => {
      strokesRef.current = items;

      setStrokes(items);

      updateStatistics(items);

      callbacksRef.current.onDrawingChange?.(cloneStrokes(items));
    },
    [updateStatistics],
  );

  /* =========================================
     CAMERA CONTROL LOCK
  ========================================= */

  const lockCamera = useCallback(() => {
    const controls = contextRef.current.controls;

    if (!controls || controlsSessionRef.current) {
      return;
    }

    controlsSessionRef.current = {
      controls,
      previousEnabled: controls.enabled,
    };

    controls.enabled = false;
  }, []);

  const unlockCamera = useCallback(() => {
    const session = controlsSessionRef.current;

    if (!session) return;

    session.controls.enabled = session.previousEnabled;

    controlsSessionRef.current = null;
  }, []);

  /* =========================================
     FINGERTIP TO 3D WORLD POSITION
  ========================================= */

  const resolveWorldPoint = useCallback((landmarks) => {
    const context = contextRef.current;
    const config = configRef.current;

    if (!context.camera) return null;

    const finger = getFingerPoint(landmarks);

    if (!finger) return null;

    const raycaster = raycasterRef.current;

    raycaster.setFromCamera(fingerToScreen(finger), context.camera);

    /* Draw directly on model surfaces */

    if (config.surfaceDrawing && context.model) {
      context.model.updateWorldMatrix(true, true);

      const intersections = raycaster.intersectObject(context.model, true);

      const hit = intersections.find((item) => {
        if (!item.object.isMesh) {
          return false;
        }

        let object = item.object;

        while (object) {
          if (!object.visible) {
            return false;
          }

          if (object === context.model) {
            break;
          }

          object = object.parent;
        }

        return true;
      });

      if (hit) {
        const position = hit.point.clone();

        // Offset slightly toward the camera
        // to reduce surface overlap.

        const offset = Math.max(0.0001, hit.distance * 0.0001);

        position.addScaledVector(raycaster.ray.direction, -offset);

        return {
          position,
          onSurface: true,
          objectId: hit.object.uuid,
        };
      }
    }

    if (!config.drawOnEmptySpace) {
      return null;
    }

    /* Draw on a camera-facing plane */

    const target = context.controls?.target?.clone() || new Vector3(0, 0, 0);

    context.camera.getWorldDirection(directionRef.current);

    planeRef.current.setFromNormalAndCoplanarPoint(
      directionRef.current,
      target,
    );

    const intersection = raycaster.ray.intersectPlane(
      planeRef.current,
      intersectionRef.current,
    );

    if (!intersection) return null;

    return {
      position: intersection.clone(),
      onSurface: false,
      objectId: null,
    };
  }, []);

  /* =========================================
     START DRAWING
  ========================================= */

  const startStroke = useCallback(
    (landmarks) => {
      const config = configRef.current;

      if (
        !contextRef.current.enabled ||
        activeStrokeRef.current ||
        !["pen", "highlighter"].includes(config.tool)
      ) {
        return false;
      }

      const hit = resolveWorldPoint(landmarks);

      if (!hit) return false;

      if (strokesRef.current.length >= config.maxStrokes) {
        setStatus("stroke-limit");

        return false;
      }

      const position = hit.position;

      const stroke = {
        id: createId(),

        tool: config.tool,

        color: config.color,

        thickness:
          config.tool === "highlighter"
            ? config.thickness * 2.5
            : config.thickness,

        opacity:
          config.tool === "highlighter"
            ? Math.min(config.opacity, 0.35)
            : config.opacity,

        points: [position.toArray()],

        createdAt: new Date().toISOString(),

        onSurface: hit.onSurface,

        objectId: hit.objectId,
      };

      activeStrokeRef.current = stroke;

      previousPointRef.current = position.clone();

      lastRenderRef.current = 0;

      lockCamera();

      setCurrentStroke({
        ...stroke,
        points: [...stroke.points],
      });

      setStatus("drawing");

      callbacksRef.current.onStrokeStart?.({
        ...stroke,
        points: stroke.points.map((point) => [...point]),
      });

      return true;
    },
    [resolveWorldPoint, lockCamera],
  );

  /* =========================================
     CONTINUOUS STROKE DRAWING
  ========================================= */

  const moveStroke = useCallback(
    (landmarks) => {
      const stroke = activeStrokeRef.current;

      const config = configRef.current;

      if (!stroke) return false;

      if (stroke.points.length >= config.maxPointsPerStroke) {
        setStatus("point-limit");

        return false;
      }

      const hit = resolveWorldPoint(landmarks);

      if (!hit) return false;

      const previous = previousPointRef.current;

      const next = hit.position.clone();

      /* Smooth noisy hand tracking */

      if (previous) {
        next.lerp(previous, Math.max(0, Math.min(0.95, config.smoothing)));

        if (next.distanceTo(previous) < config.minPointDistance) {
          return false;
        }
      }

      stroke.points.push(next.toArray());

      previousPointRef.current = next.clone();

      const now = performance.now();

      // Limit React rendering to 30 FPS.

      if (now - lastRenderRef.current >= 33) {
        lastRenderRef.current = now;

        setCurrentStroke({
          ...stroke,
          points: [...stroke.points],
        });
      }

      return true;
    },
    [resolveWorldPoint],
  );

  /* =========================================
     COMPLETE STROKE
  ========================================= */

  const finishStroke = useCallback(() => {
    const stroke = activeStrokeRef.current;

    if (!stroke) return null;

    activeStrokeRef.current = null;

    previousPointRef.current = null;

    setCurrentStroke(null);

    unlockCamera();

    if (stroke.points.length < 2) {
      setStatus("idle");

      return null;
    }

    const completed = {
      ...stroke,

      points: stroke.points.map((point) => [...point]),

      length: calculateStrokeLength(stroke.points),
    };

    saveHistory();

    applyStrokes([...strokesRef.current, completed]);

    setStatus("completed");

    callbacksRef.current.onStrokeComplete?.({
      ...completed,
      points: completed.points.map((point) => [...point]),
    });

    return completed;
  }, [unlockCamera, saveHistory, applyStrokes]);

  /* =========================================
     CANCEL ACTIVE DRAWING
  ========================================= */

  const cancelStroke = useCallback(() => {
    if (!activeStrokeRef.current) {
      return false;
    }

    activeStrokeRef.current = null;

    previousPointRef.current = null;

    setCurrentStroke(null);

    unlockCamera();

    setStatus("cancelled");

    return true;
  }, [unlockCamera]);

  /* =========================================
     SPATIAL ERASER
  ========================================= */

  const eraseAtPoint = useCallback(
    (landmarks) => {
      const config = configRef.current;

      if (!contextRef.current.enabled) {
        return false;
      }

      const hit = resolveWorldPoint(landmarks);

      if (!hit) return false;

      const point = hit.position;

      const radius = Math.max(0.001, config.eraserRadius);

      const removed = [];

      const remaining = strokesRef.current.filter((stroke) => {
        let touched = false;

        for (let i = 1; i < stroke.points.length; i++) {
          const distance = distanceToSegment(
            point,
            stroke.points[i - 1],
            stroke.points[i],
          );

          if (distance <= radius) {
            touched = true;
            break;
          }
        }

        if (touched) {
          removed.push(stroke);
        }

        return !touched;
      });

      if (!removed.length) {
        return false;
      }

      // One history entry per erasing gesture.

      if (!eraseSessionRef.current) {
        saveHistory();

        eraseSessionRef.current = true;
      }

      applyStrokes(remaining);

      setStatistics((previous) => ({
        ...previous,

        erasedStrokes: previous.erasedStrokes + removed.length,
      }));

      setStatus("erasing");

      callbacksRef.current.onStrokeErase?.(removed.map((stroke) => stroke.id));

      return true;
    },
    [resolveWorldPoint, saveHistory, applyStrokes],
  );

  const finishErasing = useCallback(() => {
    if (!eraseSessionRef.current) {
      return;
    }

    eraseSessionRef.current = false;

    setStatus("idle");
  }, []);

  /* =========================================
     REAL-TIME LASER POINTER
  ========================================= */

  const moveLaser = useCallback(
    (landmarks) => {
      if (!contextRef.current.enabled) {
        return false;
      }

      const config = configRef.current;

      const hit = resolveWorldPoint(landmarks);

      if (!hit) {
        setLaser((previous) => ({
          ...previous,
          visible: false,
        }));

        return false;
      }

      const next = {
        visible: true,

        position: hit.position.toArray(),

        color: config.laserColor,

        size: config.laserSize,

        onSurface: hit.onSurface,
      };

      setLaser(next);

      setStatus("pointing");

      callbacksRef.current.onLaserMove?.(next);

      return true;
    },
    [resolveWorldPoint],
  );

  const hideLaser = useCallback(() => {
    setLaser((previous) => {
      if (!previous.visible) {
        return previous;
      }

      return {
        ...previous,
        visible: false,
      };
    });
  }, []);

  /* =========================================
     UNDO DRAWING ACTION
  ========================================= */

  const undo = useCallback(() => {
    if (activeStrokeRef.current || eraseSessionRef.current) {
      return false;
    }

    const history = historyRef.current;

    if (!history.past.length) {
      return false;
    }

    history.future.push(cloneStrokes(strokesRef.current));

    const previous = history.past.pop();

    applyStrokes(previous);

    updateHistoryState();

    setStatus("undone");

    return true;
  }, [applyStrokes, updateHistoryState]);

  /* =========================================
     REDO DRAWING ACTION
  ========================================= */

  const redo = useCallback(() => {
    if (activeStrokeRef.current || eraseSessionRef.current) {
      return false;
    }

    const history = historyRef.current;

    if (!history.future.length) {
      return false;
    }

    history.past.push(cloneStrokes(strokesRef.current));

    const next = history.future.pop();

    applyStrokes(next);

    updateHistoryState();

    setStatus("redone");

    return true;
  }, [applyStrokes, updateHistoryState]);

  /* =========================================
     DELETE SINGLE STROKE
  ========================================= */

  const deleteStroke = useCallback(
    (strokeId) => {
      if (activeStrokeRef.current) {
        return false;
      }

      const remaining = strokesRef.current.filter(
        (stroke) => stroke.id !== strokeId,
      );

      if (remaining.length === strokesRef.current.length) {
        return false;
      }

      saveHistory();

      applyStrokes(remaining);

      setStatus("deleted");

      return true;
    },
    [saveHistory, applyStrokes],
  );

  /* =========================================
     CLEAR ALL ANNOTATIONS
  ========================================= */

  const clearDrawing = useCallback(() => {
    cancelStroke();

    finishErasing();

    hideLaser();

    if (!strokesRef.current.length) {
      return false;
    }

    saveHistory();

    applyStrokes([]);

    setStatus("cleared");

    return true;
  }, [cancelStroke, finishErasing, hideLaser, saveHistory, applyStrokes]);

  /* =========================================
     EXPORT ANNOTATIONS AS JSON
  ========================================= */

  const exportDrawing = useCallback(() => {
    const items = cloneStrokes(strokesRef.current);

    const data = {
      application: "MorphiX",

      format: "morphix-annotations",

      version: 1,

      exportedAt: new Date().toISOString(),

      coordinateSpace: "world",

      strokeCount: items.length,

      strokes: items,
    };

    const blob = new Blob([JSON.stringify(data, null, 2)], {
      type: "application/json",
    });

    const url = URL.createObjectURL(blob);

    const anchor = document.createElement("a");

    anchor.href = url;

    anchor.download = `MorphiX-Annotations-${Date.now()}.json`;

    document.body.appendChild(anchor);

    anchor.click();

    anchor.remove();

    setTimeout(() => {
      URL.revokeObjectURL(url);
    }, 1000);

    return data;
  }, []);

  /* =========================================
     IMPORT ANNOTATIONS
  ========================================= */

  const importDrawing = useCallback(
    async (file) => {
      try {
        if (!file || file.size > 20 * 1024 * 1024) {
          throw new Error("Invalid file or file exceeds 20 MB.");
        }

        const text = await file.text();

        const data = JSON.parse(text);

        if (
          data.format !== "morphix-annotations" ||
          data.version !== 1 ||
          data.coordinateSpace !== "world" ||
          !Array.isArray(data.strokes)
        ) {
          throw new Error("Invalid MorphiX annotation file.");
        }

        const config = configRef.current;

        const validStrokes = data.strokes
          .slice(0, config.maxStrokes)
          .filter(
            (stroke) =>
              Array.isArray(stroke.points) &&
              stroke.points.length >= 2 &&
              stroke.points.every(
                (point) =>
                  Array.isArray(point) &&
                  point.length === 3 &&
                  point.every(Number.isFinite),
              ),
          )
          .map((stroke) => {
            const points = stroke.points.slice(0, config.maxPointsPerStroke);

            return {
              id: createId(),

              tool: stroke.tool === "highlighter" ? "highlighter" : "pen",

              color:
                typeof stroke.color === "string" &&
                /^#[0-9a-f]{6}$/i.test(stroke.color)
                  ? stroke.color
                  : "#ff6508",

              thickness: Math.max(
                1,
                Math.min(30, Number(stroke.thickness) || 3),
              ),

              opacity: Math.max(
                0.05,
                Math.min(
                  1,
                  Number.isFinite(stroke.opacity) ? stroke.opacity : 1,
                ),
              ),

              points,

              length: calculateStrokeLength(points),

              createdAt: new Date().toISOString(),

              onSurface: Boolean(stroke.onSurface),

              objectId: null,
            };
          });

        cancelStroke();

        finishErasing();

        hideLaser();

        saveHistory();

        applyStrokes(validStrokes);

        setStatus("imported");

        return {
          success: true,

          count: validStrokes.length,
        };
      } catch (error) {
        return {
          success: false,

          error: error.message,
        };
      }
    },
    [cancelStroke, finishErasing, hideLaser, saveHistory, applyStrokes],
  );

  /* =========================================
     HAND GESTURE CONNECTION
  ========================================= */

  const handleGesture = useCallback(
    (gesture, landmarks, metadata = {}) => {
      if (!contextRef.current.enabled) {
        return false;
      }

      const config = configRef.current;

      /* Index finger interaction */

      if (gesture === "point" && landmarks?.length >= 21) {
        switch (config.tool) {
          case "laser":
            return moveLaser(landmarks);

          case "eraser":
            eraseAtPoint(landmarks);
            return true;

          case "pen":
          case "highlighter":
            if (!activeStrokeRef.current) {
              startStroke(landmarks);
            } else {
              moveStroke(landmarks);
            }

            return true;

          default:
            return false;
        }
      }

      /* Closed fist cancels active stroke */

      if (gesture === "fist") {
        cancelStroke();

        finishErasing();

        hideLaser();

        return true;
      }

      /* Lower finger or tracking loss */

      if (
        gesture === "none" ||
        gesture === "palm" ||
        gesture === "release" ||
        gesture === "pinch" ||
        gesture === "grab" ||
        gesture === "two" ||
        gesture === "thumb"
      ) {
        const wasActive =
          Boolean(activeStrokeRef.current) || eraseSessionRef.current;

        finishStroke();

        finishErasing();

        hideLaser();

        return wasActive;
      }

      return false;
    },
    [
      startStroke,
      moveStroke,
      finishStroke,
      cancelStroke,
      eraseAtPoint,
      finishErasing,
      moveLaser,
      hideLaser,
    ],
  );

  /* =========================================
     TOOL SWITCH CLEANUP
  ========================================= */

  useEffect(() => {
    finishStroke();

    finishErasing();

    hideLaser();
  }, [settings.tool, finishStroke, finishErasing, hideLaser]);

  /* =========================================
     DISABLE CLEANUP
  ========================================= */

  useEffect(() => {
    if (!enabled) {
      finishStroke();

      finishErasing();

      hideLaser();

      unlockCamera();

      setStatus("idle");
    }
  }, [enabled, finishStroke, finishErasing, hideLaser, unlockCamera]);

  /* =========================================
     MODEL CHANGE CLEANUP
  ========================================= */

  useEffect(() => {
    activeStrokeRef.current = null;

    previousPointRef.current = null;

    eraseSessionRef.current = false;

    unlockCamera();

    setCurrentStroke(null);

    hideLaser();

    strokesRef.current = [];

    setStrokes([]);

    historyRef.current = {
      past: [],
      future: [],
    };

    updateHistoryState();

    setStatistics({
      totalStrokes: 0,
      totalPoints: 0,
      totalLength: 0,
      erasedStrokes: 0,
    });

    setStatus("idle");
  }, [model, unlockCamera, hideLaser, updateHistoryState]);

  /* =========================================
     UNMOUNT CLEANUP
  ========================================= */

  useEffect(() => {
    return () => {
      unlockCamera();

      activeStrokeRef.current = null;

      previousPointRef.current = null;

      eraseSessionRef.current = false;
    };
  }, [unlockCamera]);

  /* =========================================
     PUBLIC API
  ========================================= */

  return {
    strokes,

    currentStroke,

    laser,

    status,

    statistics,

    canUndo: historyState.canUndo,

    canRedo: historyState.canRedo,

    isDrawing: Boolean(currentStroke),

    isPointing: laser.visible,

    hasAnnotations: strokes.length > 0,

    startStroke,

    moveStroke,

    finishStroke,

    cancelStroke,

    eraseAtPoint,

    finishErasing,

    moveLaser,

    hideLaser,

    undo,

    redo,

    deleteStroke,

    clearDrawing,

    exportDrawing,

    importDrawing,

    handleGesture,

    getStrokes: () => cloneStrokes(strokesRef.current),
  };
}

export default useAirDrawing;
