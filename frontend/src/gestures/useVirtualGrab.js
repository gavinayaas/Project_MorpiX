import { useState, useRef, useCallback, useEffect } from "react";

import { Vector2, Vector3, Plane, Raycaster, Box3, Matrix4 } from "three";

/* =========================================
   MORPHIX — VIRTUAL OBJECT MANIPULATION
========================================= */

export const DEFAULT_GRAB_SETTINGS = {
  sensitivity: 1,
  smoothing: 0.35,
  maxDistance: 10,
  snapEnabled: false,
  snapSize: 0.1,
  lockX: false,
  lockY: false,
  lockZ: false,
  keepAboveGround: false,
  groundHeight: 0,
};

const INITIAL_STATE = {
  active: false,
  status: "idle",
  objectId: null,
  objectName: "",
  position: [0, 0, 0],
  distance: 0,
  duration: 0,
  totalGrabs: 0,
  totalDrops: 0,
};

/* =========================================
   HAND COORDINATE CONVERSION
========================================= */

export function getPinchCenter(landmarks) {
  if (!landmarks || !landmarks[4] || !landmarks[8]) {
    return null;
  }

  const thumb = landmarks[4];
  const index = landmarks[8];

  return {
    x: (thumb.x + index.x) / 2,
    y: (thumb.y + index.y) / 2,
    z: ((thumb.z || 0) + (index.z || 0)) / 2,
  };
}

export function handToScreen(point) {
  return new Vector2((1 - point.x) * 2 - 1, 1 - point.y * 2);
}

export function snapCoordinate(value, size) {
  if (!Number.isFinite(size) || size <= 0) {
    return value;
  }

  return Math.round(value / size) * size;
}

/* =========================================
   OBJECT PICKING
========================================= */

export function pickObjectFromHand(landmarks, camera, model) {
  if (!camera || !model) {
    return null;
  }

  const center = getPinchCenter(landmarks);

  if (!center) return null;

  const raycaster = new Raycaster();

  raycaster.setFromCamera(handToScreen(center), camera);

  model.updateWorldMatrix(true, true);

  const intersections = raycaster.intersectObject(model, true);

  const hit = intersections.find((item) => {
    if (!item.object.isMesh) return false;

    let current = item.object;

    while (current) {
      if (!current.visible) return false;

      if (current === model) break;

      current = current.parent;
    }

    return true;
  });

  return hit?.object || null;
}

/* =========================================
   VIRTUAL GRAB HOOK
========================================= */

export function useVirtualGrab({
  camera,
  controls,
  model,
  enabled = true,
  settings = {},
  onGrab,
  onMove,
  onDrop,
  onCancel,
  onSelect,
} = {}) {
  const [state, setState] = useState({
    ...INITIAL_STATE,
  });

  const configRef = useRef({
    ...DEFAULT_GRAB_SETTINGS,
    ...settings,
  });

  const callbacksRef = useRef({
    onGrab,
    onMove,
    onDrop,
    onCancel,
    onSelect,
  });

  const contextRef = useRef({
    camera,
    controls,
    model,
    enabled,
  });

  const grabRef = useRef(null);

  const lastUpdateRef = useRef(0);

  const raycasterRef = useRef(new Raycaster());

  const planeRef = useRef(new Plane());

  const targetRef = useRef(new Vector3());

  const worldRef = useRef(new Vector3());

  const normalRef = useRef(new Vector3());

  const localRef = useRef(new Vector3());

  const inverseRef = useRef(new Matrix4());

  const boundsRef = useRef(new Box3());

  /* =========================================
     KEEP REFERENCES CURRENT
  ========================================= */

  useEffect(() => {
    configRef.current = {
      ...DEFAULT_GRAB_SETTINGS,
      ...settings,
    };
  }, [settings]);

  useEffect(() => {
    callbacksRef.current = {
      onGrab,
      onMove,
      onDrop,
      onCancel,
      onSelect,
    };
  }, [onGrab, onMove, onDrop, onCancel, onSelect]);

  useEffect(() => {
    contextRef.current = {
      camera,
      controls,
      model,
      enabled,
    };
  }, [camera, controls, model, enabled]);

  /* =========================================
     RESTORE CAMERA CONTROLS
  ========================================= */

  const restoreControls = useCallback((session) => {
    if (!session?.controls) return;

    session.controls.enabled = session.previousControlsEnabled;
  }, []);

  /* =========================================
     START VIRTUAL GRAB
  ========================================= */

  const startGrab = useCallback((landmarks, selectedObject = null) => {
    const context = contextRef.current;

    if (
      !context.enabled ||
      !context.camera ||
      !context.model ||
      grabRef.current
    ) {
      return false;
    }

    const pinch = getPinchCenter(landmarks);

    if (!pinch) return false;

    const object =
      selectedObject ||
      pickObjectFromHand(landmarks, context.camera, context.model);

    if (!object) {
      setState((previous) => ({
        ...previous,
        status: "no-target",
      }));

      return false;
    }

    // Ensure the selected object belongs
    // to the currently loaded model.

    let ancestor = object;

    while (ancestor && ancestor !== context.model) {
      ancestor = ancestor.parent;
    }

    if (!ancestor) return false;

    object.updateWorldMatrix(true, true);

    const originalWorld = object.getWorldPosition(new Vector3());

    const originalLocal = object.position.clone();

    context.camera.getWorldDirection(normalRef.current);

    planeRef.current.setFromNormalAndCoplanarPoint(
      normalRef.current,
      originalWorld,
    );

    raycasterRef.current.setFromCamera(handToScreen(pinch), context.camera);

    const intersection = raycasterRef.current.ray.intersectPlane(
      planeRef.current,
      targetRef.current,
    );

    if (!intersection) {
      return false;
    }

    const session = {
      object,

      originalLocal,

      originalWorld,

      currentWorld: originalWorld.clone(),

      targetWorld: originalWorld.clone(),

      handStart: intersection.clone(),

      startedAt: performance.now(),

      controls: context.controls,

      previousControlsEnabled: context.controls?.enabled,

      totalDistance: 0,
    };

    grabRef.current = session;

    if (context.controls) {
      context.controls.enabled = false;
    }

    lastUpdateRef.current = 0;

    setState((previous) => ({
      ...previous,

      active: true,

      status: "grabbing",

      objectId: object.uuid,

      objectName: object.name || "Model component",

      position: originalLocal.toArray(),

      distance: 0,

      duration: 0,

      totalGrabs: previous.totalGrabs + 1,
    }));

    callbacksRef.current.onSelect?.(object.uuid, object);

    callbacksRef.current.onGrab?.({
      object,

      objectId: object.uuid,

      position: originalLocal.toArray(),
    });

    return true;
  }, []);

  /* =========================================
     UPDATE HAND POSITION
  ========================================= */

  const moveGrab = useCallback((landmarks) => {
    const session = grabRef.current;
    const context = contextRef.current;
    const config = configRef.current;

    if (!session || !context.enabled || !context.camera) {
      return false;
    }

    const pinch = getPinchCenter(landmarks);

    if (!pinch) return false;

    raycasterRef.current.setFromCamera(handToScreen(pinch), context.camera);

    const intersection = raycasterRef.current.ray.intersectPlane(
      planeRef.current,
      targetRef.current,
    );

    if (!intersection) return false;

    const displacement = worldRef.current
      .copy(intersection)
      .sub(session.handStart)
      .multiplyScalar(config.sensitivity);

    const maximum = Math.max(0, config.maxDistance);

    if (displacement.length() > maximum) {
      displacement.setLength(maximum);
    }

    session.targetWorld.copy(session.originalWorld).add(displacement);

    /* World-axis constraints */

    if (config.lockX) {
      session.targetWorld.x = session.originalWorld.x;
    }

    if (config.lockY) {
      session.targetWorld.y = session.originalWorld.y;
    }

    if (config.lockZ) {
      session.targetWorld.z = session.originalWorld.z;
    }

    /* Grid snapping */

    if (config.snapEnabled) {
      const size = config.snapSize;

      if (!config.lockX) {
        session.targetWorld.x = snapCoordinate(session.targetWorld.x, size);
      }

      if (!config.lockY) {
        session.targetWorld.y = snapCoordinate(session.targetWorld.y, size);
      }

      if (!config.lockZ) {
        session.targetWorld.z = snapCoordinate(session.targetWorld.z, size);
      }
    }

    return true;
  }, []);

  /* =========================================
     WORLD TO LOCAL POSITION
  ========================================= */

  const applyWorldPosition = useCallback((object, position) => {
    localRef.current.copy(position);

    if (object.parent) {
      object.parent.updateWorldMatrix(true, false);

      inverseRef.current.copy(object.parent.matrixWorld).invert();

      localRef.current.applyMatrix4(inverseRef.current);
    }

    object.position.copy(localRef.current);

    object.updateWorldMatrix(false, true);
  }, []);

  /* =========================================
     REAL-TIME FRAME UPDATE

     Call this inside React Three Fiber's
     useFrame() for smooth manipulation.
  ========================================= */

  const updateFrame = useCallback(
    (delta = 1 / 60) => {
      const session = grabRef.current;
      const config = configRef.current;

      if (!session) return;

      const smoothing = Math.min(1, Math.max(0.01, config.smoothing));

      const alpha = 1 - Math.pow(1 - smoothing, Math.min(delta, 0.1) * 60);

      const previousPosition = session.currentWorld.clone();

      session.currentWorld.lerp(session.targetWorld, alpha);

      applyWorldPosition(session.object, session.currentWorld);

      /* Optional ground collision */

      if (config.keepAboveGround && !config.lockY) {
        boundsRef.current.setFromObject(session.object);

        if (
          !boundsRef.current.isEmpty() &&
          boundsRef.current.min.y < config.groundHeight
        ) {
          const correction = config.groundHeight - boundsRef.current.min.y;

          session.currentWorld.y += correction;

          applyWorldPosition(session.object, session.currentWorld);
        }
      }

      session.totalDistance += previousPosition.distanceTo(
        session.currentWorld,
      );

      const now = performance.now();

      // Limit React state updates to 15 FPS.
      // The Three.js object moves every frame.

      if (now - lastUpdateRef.current < 66) {
        return;
      }

      lastUpdateRef.current = now;

      const position = session.object.position.toArray();

      const distance = session.currentWorld.distanceTo(session.originalWorld);

      const duration = (now - session.startedAt) / 1000;

      setState((previous) => ({
        ...previous,

        status: "moving",

        position,

        distance,

        duration,
      }));

      callbacksRef.current.onMove?.({
        object: session.object,

        objectId: session.object.uuid,

        position,

        worldPosition: session.currentWorld.toArray(),

        distance,

        duration,
      });
    },
    [applyWorldPosition],
  );

  /* =========================================
     DROP OBJECT
  ========================================= */

  const dropGrab = useCallback(() => {
    const session = grabRef.current;

    if (!session) return null;

    const finalPosition = session.object.position.toArray();

    const distance = session.currentWorld.distanceTo(session.originalWorld);

    const duration = (performance.now() - session.startedAt) / 1000;

    const result = {
      object: session.object,

      objectId: session.object.uuid,

      objectName: session.object.name || "Model component",

      previousPosition: session.originalLocal.toArray(),

      position: finalPosition,

      worldPosition: session.currentWorld.toArray(),

      distance,

      pathDistance: session.totalDistance,

      duration,
    };

    grabRef.current = null;

    restoreControls(session);

    setState((previous) => ({
      ...previous,

      active: false,

      status: "dropped",

      position: finalPosition,

      distance,

      duration,

      totalDrops: previous.totalDrops + 1,
    }));

    callbacksRef.current.onDrop?.(result);

    return result;
  }, [restoreControls]);

  /* =========================================
     CANCEL AND RESTORE ORIGINAL POSITION
  ========================================= */

  const cancelGrab = useCallback(() => {
    const session = grabRef.current;

    if (!session) return false;

    session.object.position.copy(session.originalLocal);

    session.object.updateWorldMatrix(false, true);

    grabRef.current = null;

    restoreControls(session);

    setState((previous) => ({
      ...previous,

      active: false,

      status: "cancelled",

      position: session.originalLocal.toArray(),

      distance: 0,

      duration: 0,
    }));

    callbacksRef.current.onCancel?.({
      objectId: session.object.uuid,

      position: session.originalLocal.toArray(),
    });

    return true;
  }, [restoreControls]);

  /* =========================================
     GESTURE ENGINE CONNECTION
  ========================================= */

  const handleGesture = useCallback(
    (gesture, landmarks, metadata = {}, selectedObject = null) => {
      if (!contextRef.current.enabled) {
        return false;
      }

      switch (gesture) {
        case "grab":
          return startGrab(landmarks, selectedObject);

        case "pinch":
        case "move":
          if (grabRef.current) {
            return moveGrab(landmarks);
          }

          if (metadata.grabbing) {
            return startGrab(landmarks, selectedObject);
          }

          return false;

        case "release":
          if (grabRef.current) {
            dropGrab();
            return true;
          }

          return false;

        case "fist":
          return cancelGrab();

        case "none":
          // Restore the original position
          // when hand tracking is lost.

          return cancelGrab();

        default:
          return false;
      }
    },
    [startGrab, moveGrab, dropGrab, cancelGrab],
  );

  /* =========================================
     RESET SESSION STATISTICS
  ========================================= */

  const resetStatistics = useCallback(() => {
    setState((previous) => ({
      ...previous,
      totalGrabs: 0,
      totalDrops: 0,
    }));
  }, []);

  const resetStatus = useCallback(() => {
    if (grabRef.current) return;

    setState((previous) => ({
      ...previous,

      active: false,

      status: "idle",

      objectId: null,

      objectName: "",

      position: [0, 0, 0],

      distance: 0,

      duration: 0,
    }));
  }, []);

  /* =========================================
     LIFECYCLE CLEANUP
  ========================================= */

  useEffect(() => {
    if (!enabled) {
      cancelGrab();
    }
  }, [enabled, cancelGrab]);

  useEffect(() => {
    return () => {
      const session = grabRef.current;

      if (!session) return;

      session.object.position.copy(session.originalLocal);

      session.object.updateWorldMatrix(false, true);

      restoreControls(session);

      grabRef.current = null;
    };
  }, [model, camera, restoreControls]);

  /* =========================================
     PUBLIC API
  ========================================= */

  return {
    ...state,

    isGrabbing: state.active,

    isMoving: state.status === "moving",

    isDropped: state.status === "dropped",

    startGrab,

    moveGrab,

    dropGrab,

    cancelGrab,

    handleGesture,

    updateFrame,

    resetStatistics,

    resetStatus,

    getGrabbedObject: () => grabRef.current?.object || null,

    getGrabSession: () => grabRef.current,
  };
}

export default useVirtualGrab;
