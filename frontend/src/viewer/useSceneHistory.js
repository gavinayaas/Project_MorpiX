import { useState, useRef, useEffect, useCallback, useMemo } from "react";
import { getToken } from "../services/auth";
/* =========================================
   MORPHIX — SCENE VERSION CONTROL ENGINE
========================================= */

export const DEFAULT_HISTORY_SETTINGS = {
  enabled: true,
  autoSave: true,
  autoSaveInterval: 60,
  maxVersions: 30,
  maxUndoSteps: 50,
  persistLocally: true,
  includeCamera: true,
  includeLighting: true,
  includeMaterials: true,
  includeAnnotations: true,
};

export const VERSION_TYPES = [
  {
    id: "manual",
    name: "Manual checkpoint",
    color: "#ff6508",
  },
  {
    id: "automatic",
    name: "Automatic checkpoint",
    color: "#10b981",
  },
  {
    id: "editing",
    name: "Model editing",
    color: "#6366f1",
  },
  {
    id: "restored",
    name: "Restored version",
    color: "#0ea5e9",
  },
  {
    id: "imported",
    name: "Imported version",
    color: "#8b5cf6",
  },
];

const STORAGE_PREFIX = "morphix-scene-history-v1:";

const MAX_IMPORT_SIZE = 20 * 1024 * 1024;

/* =========================================
   UTILITIES
========================================= */

function createId() {
  return (
    globalThis.crypto?.randomUUID?.() ||
    `${Date.now()}-${Math.random().toString(36).slice(2)}`
  );
}

function cloneData(value) {
  return JSON.parse(JSON.stringify(value));
}

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

function validVector(value, length = 3) {
  return (
    Array.isArray(value) &&
    value.length === length &&
    value.every(Number.isFinite)
  );
}

function getObjectId(object) {
  return (
    object.userData?.collaborationId ||
    object.userData?.historyId ||
    object.uuid
  );
}

function shouldExclude(object) {
  return Boolean(
    object.userData?.isAnnotationLayer ||
    object.userData?.isRemoteInteraction ||
    object.userData?.excludeFromModelExport,
  );
}

function traverseModel(model, callback) {
  if (!model) return;

  function visit(object) {
    if (shouldExclude(object)) return;

    callback(object);

    object.children.forEach(visit);
  }

  visit(model);
}

function getObjectMap(model) {
  const objects = new Map();

  traverseModel(model, (object) => {
    objects.set(getObjectId(object), object);
  });

  return objects;
}

function getStorageKey(projectId) {
  return STORAGE_PREFIX + String(projectId);
}

function sameData(first, second) {
  return JSON.stringify(first) === JSON.stringify(second);
}

function sanitizeSettings(settings = {}) {
  const merged = {
    ...DEFAULT_HISTORY_SETTINGS,
    ...settings,
  };

  return {
    ...merged,

    autoSaveInterval: clamp(Number(merged.autoSaveInterval) || 60, 15, 600),

    maxVersions: clamp(Math.floor(Number(merged.maxVersions) || 30), 5, 100),

    maxUndoSteps: clamp(Math.floor(Number(merged.maxUndoSteps) || 50), 5, 100),
  };
}

/* =========================================
   STABLE OBJECT IDENTIFIERS
========================================= */

export function assignHistoryIds(model, assetId = "model") {
  if (!model) return 0;

  let count = 0;

  function visit(object, path) {
    if (shouldExclude(object)) return;

    if (!object.userData.historyId) {
      object.userData.historyId = `${assetId}:${path}`;
    }

    count += 1;

    object.children.forEach((child, index) => {
      visit(child, `${path}.${index}`);
    });
  }

  visit(model, "0");

  return count;
}

/* =========================================
   MATERIAL SNAPSHOT
========================================= */

function captureMaterial(material) {
  if (!material) return null;

  return {
    name: material.name || "",

    color: material.color?.getHexString?.() || null,

    metalness:
      typeof material.metalness === "number" ? material.metalness : null,

    roughness:
      typeof material.roughness === "number" ? material.roughness : null,

    opacity: material.opacity,

    transparent: material.transparent,

    wireframe: Boolean(material.wireframe),

    emissive: material.emissive?.getHexString?.() || null,

    emissiveIntensity:
      typeof material.emissiveIntensity === "number"
        ? material.emissiveIntensity
        : null,

    visible: material.visible,

    side: material.side,

    depthWrite: material.depthWrite,

    depthTest: material.depthTest,

    textureId: material.map?.uuid || null,

    textureName: material.map?.name || null,
  };
}

function restoreMaterial(material, snapshot) {
  if (!material || !snapshot) return;

  if (material.color && /^[0-9a-f]{6}$/i.test(snapshot.color || "")) {
    material.color.set(`#${snapshot.color}`);
  }

  if (material.emissive && /^[0-9a-f]{6}$/i.test(snapshot.emissive || "")) {
    material.emissive.set(`#${snapshot.emissive}`);
  }

  const numericProperties = [
    "metalness",
    "roughness",
    "opacity",
    "emissiveIntensity",
  ];

  numericProperties.forEach((property) => {
    if (property in material && Number.isFinite(snapshot[property])) {
      material[property] =
        property === "emissiveIntensity"
          ? Math.max(0, snapshot[property])
          : clamp(snapshot[property], 0, 1);
    }
  });

  const booleanProperties = [
    "transparent",
    "wireframe",
    "visible",
    "depthWrite",
    "depthTest",
  ];

  booleanProperties.forEach((property) => {
    if (property in material && typeof snapshot[property] === "boolean") {
      material[property] = snapshot[property];
    }
  });

  if ([0, 1, 2].includes(snapshot.side)) {
    material.side = snapshot.side;
  }

  material.needsUpdate = true;
}

/* =========================================
   CAPTURE COMPLETE SCENE STATE
========================================= */

export function captureSceneSnapshot({
  model,
  camera,
  controls,
  lighting,
  annotations,
  viewerSettings,
  selectedObject,
  assetId = "model",
  settings = DEFAULT_HISTORY_SETTINGS,
} = {}) {
  if (!model) return null;

  const config = sanitizeSettings(settings);

  assignHistoryIds(model, assetId);

  const objects = [];

  const seenIds = new Set();

  traverseModel(model, (object) => {
    const id = getObjectId(object);

    if (seenIds.has(id)) {
      throw new Error(`Duplicate scene object ID: ${id}`);
    }

    seenIds.add(id);

    const materials = Array.isArray(object.material)
      ? object.material
      : object.material
        ? [object.material]
        : [];

    objects.push({
      id,

      name: object.name || "",

      type: object.type,

      parentId: object.parent ? getObjectId(object.parent) : null,

      visible: object.visible,

      position: object.position.toArray(),

      rotation: [object.rotation.x, object.rotation.y, object.rotation.z],

      rotationOrder: object.rotation.order,

      scale: object.scale.toArray(),

      materials:
        config.includeMaterials && object.isMesh
          ? materials.map(captureMaterial)
          : null,
    });
  });

  return {
    schemaVersion: 1,

    assetId: String(assetId),

    capturedAt: new Date().toISOString(),

    modelName: model.name || "MorphiX Model",

    objects,

    camera:
      config.includeCamera && camera
        ? {
            position: camera.position.toArray(),

            quaternion: camera.quaternion.toArray(),

            zoom: camera.zoom,

            type: camera.isOrthographicCamera ? "orthographic" : "perspective",

            target: controls?.target ? controls.target.toArray() : null,
          }
        : null,

    lighting: config.includeLighting && lighting ? cloneData(lighting) : null,

    annotations:
      config.includeAnnotations && Array.isArray(annotations)
        ? cloneData(annotations)
        : null,

    viewerSettings: viewerSettings ? cloneData(viewerSettings) : null,

    selectedObjectId: selectedObject ? getObjectId(selectedObject) : null,
  };
}

/* =========================================
   VALIDATE SNAPSHOT
========================================= */

export function validateSceneSnapshot(snapshot) {
  if (
    !snapshot ||
    snapshot.schemaVersion !== 1 ||
    typeof snapshot.assetId !== "string" ||
    !Array.isArray(snapshot.objects) ||
    snapshot.objects.length > 100000
  ) {
    return false;
  }

  const ids = new Set();

  for (const object of snapshot.objects) {
    if (
      !object ||
      typeof object.id !== "string" ||
      ids.has(object.id) ||
      !validVector(object.position) ||
      !validVector(object.rotation) ||
      !validVector(object.scale) ||
      typeof object.visible !== "boolean" ||
      (object.materials !== null && !Array.isArray(object.materials))
    ) {
      return false;
    }

    ids.add(object.id);
  }

  if (snapshot.camera) {
    const camera = snapshot.camera;

    if (
      !validVector(camera.position) ||
      !validVector(camera.quaternion, 4) ||
      !Number.isFinite(camera.zoom) ||
      camera.zoom <= 0 ||
      (camera.target !== null && !validVector(camera.target))
    ) {
      return false;
    }
  }

  return true;
}

/* =========================================
   RESTORE SCENE SNAPSHOT
========================================= */

export async function restoreSceneSnapshot(
  snapshot,
  {
    model,
    camera,
    controls,
    assetId = "model",
    onRestoreLighting,
    onRestoreAnnotations,
    onRestoreViewerSettings,
    onRestoreSelection,
  } = {},
) {
  if (!model || !validateSceneSnapshot(snapshot)) {
    return {
      success: false,
      error: "Invalid scene snapshot.",
    };
  }

  if (snapshot.assetId !== String(assetId)) {
    return {
      success: false,
      error: "This version belongs to another model.",
    };
  }

  assignHistoryIds(model, assetId);

  const objectMap = getObjectMap(model);

  const missingObjects = [];

  const warnings = [];

  let restoredObjects = 0;

  const rotationOrders = ["XYZ", "XZY", "YXZ", "YZX", "ZXY", "ZYX"];

  const snapshotIds = new Set(snapshot.objects.map((object) => object.id));

  const extraObjects = [...objectMap.keys()].filter(
    (id) => !snapshotIds.has(id),
  );

  for (const state of snapshot.objects) {
    const object = objectMap.get(state.id);

    if (!object) {
      missingObjects.push(state.id);
      continue;
    }

    if (
      object !== model &&
      getObjectId(object.parent || object) !== state.parentId
    ) {
      warnings.push(`Parent hierarchy changed: ${state.name || state.id}`);

      continue;
    }

    object.name = typeof state.name === "string" ? state.name : object.name;

    object.visible = state.visible;

    object.position.fromArray(state.position);

    object.rotation.set(
      ...state.rotation,
      rotationOrders.includes(state.rotationOrder)
        ? state.rotationOrder
        : object.rotation.order,
    );

    object.scale.fromArray(state.scale);

    if (object.isMesh && state.materials) {
      const materials = Array.isArray(object.material)
        ? object.material
        : [object.material];

      const restoredMaterials = materials.map((material, index) => {
        const saved = state.materials[index];

        if (!material || !saved) return material;

        const next = material.clone();

        restoreMaterial(next, saved);

        if (saved.textureId === null) {
          next.map = null;
        } else if (saved.textureId && next.map?.uuid !== saved.textureId) {
          warnings.push(
            `Original texture unavailable: ${state.name || state.id}`,
          );
        }

        next.needsUpdate = true;

        return next;
      });

      object.material = Array.isArray(object.material)
        ? restoredMaterials
        : restoredMaterials[0];
    }

    object.updateMatrix();

    restoredObjects += 1;
  }

  model.updateWorldMatrix(true, true);

  /* Restore camera */

  if (snapshot.camera && camera) {
    const savedCamera = snapshot.camera;

    const currentType = camera.isOrthographicCamera
      ? "orthographic"
      : "perspective";

    if (currentType === savedCamera.type) {
      camera.position.fromArray(savedCamera.position);

      camera.quaternion.fromArray(savedCamera.quaternion).normalize();

      camera.zoom = clamp(savedCamera.zoom, 0.01, 100);

      if (controls?.target && savedCamera.target) {
        controls.target.fromArray(savedCamera.target);
      }

      camera.updateProjectionMatrix();

      controls?.update?.();
    } else {
      warnings.push("Camera projection type differs.");
    }
  }

  /* Restore optional modules */

  async function restoreModule(name, value, callback) {
    if (value === null || value === undefined) return;

    if (typeof callback !== "function") {
      warnings.push(`${name} restore handler unavailable.`);
      return;
    }

    try {
      const result = await callback(cloneData(value));

      if (result === false) {
        warnings.push(`${name} restoration was rejected.`);
      }
    } catch (error) {
      warnings.push(`${name}: ${error.message || "Restoration failed"}`);
    }
  }

  await restoreModule("Lighting", snapshot.lighting, onRestoreLighting);

  await restoreModule(
    "Annotations",
    snapshot.annotations,
    onRestoreAnnotations,
  );

  await restoreModule(
    "Viewer settings",
    snapshot.viewerSettings,
    onRestoreViewerSettings,
  );

  if (typeof onRestoreSelection === "function") {
    try {
      await onRestoreSelection(
        snapshot.selectedObjectId
          ? objectMap.get(snapshot.selectedObjectId) || null
          : null,
      );
    } catch {
      warnings.push("Selection could not be restored.");
    }
  }

  return {
    success: true,

    partial:
      missingObjects.length > 0 ||
      extraObjects.length > 0 ||
      warnings.length > 0,

    restoredObjects,

    missingObjects,

    extraObjects,

    warnings,
  };
}

/* =========================================
   SNAPSHOT COMPARISON ENGINE
========================================= */

export function compareSceneSnapshots(first, second) {
  if (
    !validateSceneSnapshot(first) ||
    !validateSceneSnapshot(second) ||
    first.assetId !== second.assetId
  ) {
    return null;
  }

  const firstMap = new Map(first.objects.map((object) => [object.id, object]));

  const secondMap = new Map(
    second.objects.map((object) => [object.id, object]),
  );

  const added = [];

  const removed = [];

  const modified = [];

  let transformChanges = 0;

  let materialChanges = 0;

  let visibilityChanges = 0;

  let hierarchyChanges = 0;

  for (const [id, object] of secondMap) {
    const previous = firstMap.get(id);

    if (!previous) {
      added.push(object);
      continue;
    }

    const changes = [];

    const transformChanged =
      !sameData(previous.position, object.position) ||
      !sameData(previous.rotation, object.rotation) ||
      !sameData(previous.scale, object.scale) ||
      previous.rotationOrder !== object.rotationOrder;

    if (transformChanged) {
      changes.push("Transform");
      transformChanges += 1;
    }

    if (!sameData(previous.materials, object.materials)) {
      changes.push("Material");
      materialChanges += 1;
    }

    if (previous.visible !== object.visible) {
      changes.push("Visibility");
      visibilityChanges += 1;
    }

    if (previous.parentId !== object.parentId) {
      changes.push("Hierarchy");
      hierarchyChanges += 1;
    }

    if (previous.name !== object.name) {
      changes.push("Name");
    }

    if (changes.length) {
      modified.push({
        id,
        name: object.name || "Component",
        changes,
        before: previous,
        after: object,
      });
    }
  }

  for (const [id, object] of firstMap) {
    if (!secondMap.has(id)) {
      removed.push(object);
    }
  }

  const cameraChanged = !sameData(first.camera, second.camera);

  const lightingChanged = !sameData(first.lighting, second.lighting);

  const annotationsChanged = !sameData(first.annotations, second.annotations);

  const viewerSettingsChanged = !sameData(
    first.viewerSettings,
    second.viewerSettings,
  );

  const selectionChanged = first.selectedObjectId !== second.selectedObjectId;

  return {
    added,
    removed,
    modified,

    transformChanges,
    materialChanges,
    visibilityChanges,
    hierarchyChanges,

    cameraChanged,
    lightingChanged,
    annotationsChanged,
    viewerSettingsChanged,
    selectionChanged,

    totalChanges:
      added.length +
      removed.length +
      modified.length +
      Number(cameraChanged) +
      Number(lightingChanged) +
      Number(annotationsChanged) +
      Number(viewerSettingsChanged) +
      Number(selectionChanged),

    unchangedObjects: second.objects.length - added.length - modified.length,
  };
}

/* =========================================
   VERSION CREATION
========================================= */

function createVersion({
  snapshot,
  name,
  description = "",
  type = "manual",
  author = "Designer",
  parentId = null,
}) {
  return {
    id: createId(),

    name: String(name || "Untitled version")
      .trim()
      .slice(0, 100),

    description: String(description).trim().slice(0, 1000),

    type: VERSION_TYPES.some((item) => item.id === type) ? type : "manual",

    author: String(author).slice(0, 100),

    createdAt: new Date().toISOString(),

    parentId,

    pinned: false,

    snapshot,
  };
}

function trimVersions(versions, limit) {
  const pinned = versions.filter((version) => version.pinned);

  const normal = versions.filter((version) => !version.pinned);

  const allowed = Math.max(0, limit - pinned.length);

  const retained = new Set([
    ...pinned.map((version) => version.id),
    ...normal.slice(0, allowed).map((version) => version.id),
  ]);

  return versions.filter((version) => retained.has(version.id));
}

function snapshotFingerprint(snapshot) {
  if (!snapshot) return "";

  const { capturedAt, ...content } = snapshot;

  return JSON.stringify(content);
}

function readSavedHistory(projectId, assetId) {
  try {
    const raw = localStorage.getItem(getStorageKey(projectId));

    if (!raw) return [];

    const parsed = JSON.parse(raw);

    if (
      parsed.format !== "morphix-scene-history" ||
      parsed.version !== 1 ||
      !Array.isArray(parsed.versions)
    ) {
      return [];
    }

    return parsed.versions
      .filter(
        (version) =>
          version &&
          typeof version.id === "string" &&
          typeof version.name === "string" &&
          validateSceneSnapshot(version.snapshot) &&
          version.snapshot.assetId === String(assetId),
      )
      .slice(0, 100);
  } catch {
    return [];
  }
}

/* =========================================
   MAIN SCENE HISTORY HOOK
========================================= */

export function useSceneHistory({
  projectId = "default",
  assetId = "model",

  model = null,
  camera = null,
  controls = null,

  lighting = null,
  annotations = null,
  viewerSettings = null,
  selectedObject = null,

  author = "Designer",

  settings: customSettings = {},

  onRestoreLighting,
  onRestoreAnnotations,
  onRestoreViewerSettings,
  onRestoreSelection,
  onVersionCreated,
  onVersionRestored,
} = {}) {
  const [settings, setSettings] = useState(() =>
    sanitizeSettings(customSettings),
  );

  const [versions, setVersions] = useState(() =>
    readSavedHistory(projectId, assetId),
  );

  const [activeVersionId, setActiveVersionId] = useState(null);

  const [status, setStatus] = useState("ready");

  const [error, setError] = useState("");

  const [warnings, setWarnings] = useState([]);

  const [lastSavedAt, setLastSavedAt] = useState(null);

  const [lastAutoSaveAt, setLastAutoSaveAt] = useState(null);

  const [nextAutoSaveAt, setNextAutoSaveAt] = useState(null);

  const [storageAvailable, setStorageAvailable] = useState(true);

  const [undoCount, setUndoCount] = useState(0);

  const [redoCount, setRedoCount] = useState(0);

  const [comparison, setComparison] = useState(null);

  const [restoring, setRestoring] = useState(false);

  const versionsRef = useRef(versions);

  const settingsRef = useRef(settings);

  const activeVersionRef = useRef(null);

  const undoStackRef = useRef([]);

  const redoStackRef = useRef([]);

  const lastFingerprintRef = useRef("");

  const restoringRef = useRef(false);

  const mountedRef = useRef(true);

  const contextRef = useRef({});

  contextRef.current = {
    model,
    camera,
    controls,
    lighting,
    annotations,
    viewerSettings,
    selectedObject,
    assetId,
    author,
    projectId,
    onRestoreLighting,
    onRestoreAnnotations,
    onRestoreViewerSettings,
    onRestoreSelection,
    onVersionCreated,
    onVersionRestored,
  };

  settingsRef.current = settings;

  useEffect(() => {
    mountedRef.current = true;

    return () => {
      mountedRef.current = false;
    };
  }, []);

  /* =======================================
     INTERNAL STATE HELPERS
  ======================================= */

  const updateVersions = useCallback((next) => {
    versionsRef.current = next;
    setVersions(next);
  }, []);

  const selectVersion = useCallback((id) => {
    activeVersionRef.current = id;
    setActiveVersionId(id);
  }, []);

  const updateStackCounts = useCallback(() => {
    setUndoCount(undoStackRef.current.length);

    setRedoCount(redoStackRef.current.length);
  }, []);

  const captureCurrentScene = useCallback(() => {
    return captureSceneSnapshot({
      ...contextRef.current,
      settings: settingsRef.current,
    });
  }, []);

  const persistVersions = useCallback((items) => {
    if (!settingsRef.current.persistLocally) {
      return false;
    }

    try {
      localStorage.setItem(
        getStorageKey(contextRef.current.projectId),

        JSON.stringify({
          format: "morphix-scene-history",
          version: 1,
          versions: items,
        }),
      );

      setStorageAvailable(true);

      return true;
    } catch {
      setStorageAvailable(false);

      setError(
        "Local storage is full or unavailable. Export your versions to keep a backup.",
      );

      return false;
    }
  }, []);

  /* =======================================
     PROJECT / MODEL CHANGE
  ======================================= */

  useEffect(() => {
    const saved = readSavedHistory(projectId, assetId);

    updateVersions(saved);

    selectVersion(null);

    undoStackRef.current = [];

    redoStackRef.current = [];

    lastFingerprintRef.current = "";

    updateStackCounts();

    setComparison(null);

    setWarnings([]);

    setError("");

    setLastSavedAt(saved[0]?.createdAt || null);

    setLastAutoSaveAt(
      saved.find((version) => version.type === "automatic")?.createdAt || null,
    );

    setStatus("ready");
  }, [projectId, assetId, updateVersions, selectVersion, updateStackCounts]);

  /* =======================================
     SAVE VERSION
  ======================================= */

  const saveVersion = useCallback(
    ({ name, description = "", type = "manual", force = false } = {}) => {
      const config = settingsRef.current;

      if (!config.enabled || restoringRef.current) {
        return null;
      }

      try {
        const snapshot = captureCurrentScene();

        if (!snapshot) {
          setError("Load a model before saving a version.");
          return null;
        }

        const fingerprint = snapshotFingerprint(snapshot);

        if (
          !force &&
          type === "automatic" &&
          fingerprint === lastFingerprintRef.current
        ) {
          return null;
        }

        const version = createVersion({
          snapshot,

          name:
            name ||
            (type === "automatic"
              ? "Auto checkpoint"
              : `Version ${new Date().toLocaleTimeString()}`),

          description,

          type,

          author: contextRef.current.author,

          parentId: activeVersionRef.current,
        });

        const next = trimVersions(
          [version, ...versionsRef.current],
          config.maxVersions,
        );

        if (!next.some((item) => item.id === version.id)) {
          setError("Version capacity reached. Unpin an existing version.");

          return null;
        }

        updateVersions(next);

        selectVersion(version.id);

        lastFingerprintRef.current = fingerprint;

        setLastSavedAt(version.createdAt);

        setError("");

        if (type === "automatic") {
          setLastAutoSaveAt(version.createdAt);
        }

        persistVersions(next);
        // Save the actual scene snapshot to the Neon database
        const token = getToken();

        if (token) {
           fetch("/api/scene-history/", {
            method: "POST",
            headers: {
               "Content-Type": "application/json",
                Authorization: `Bearer ${token}`,
              },
             body: JSON.stringify({
              project_id: contextRef.current.projectId,
              asset_id: contextRef.current.assetId,
              name: version.name,
              description: version.description,
              version_type: version.type,
              author: version.author,
              snapshot: version.snapshot,
            }),
           })
           .then(async (response) => {
              if (!response.ok) {
                 const data = await response.json();
                 throw new Error(data.detail || "Cloud save failed.");
          }

      return response.json();
    })
    .then(() => {
      setStatus("saved");
      setError("");
      console.log("Scene version saved to Neon successfully.");
    })
    .catch((error) => {
      setError(`Cloud save failed: ${error.message}`);
      console.error(error);
    });
} else {
  setError("Please log in to save scene versions to the cloud.");
}

        setStatus(type === "automatic" ? "auto-saved" : "saved");

        try {
          contextRef.current.onVersionCreated?.(version);
        } catch {
          setWarnings(["Version saved, but the creation callback failed."]);
        }

        return version;
      } catch (exception) {
        setError(exception.message || "Unable to save version.");

        return null;
      }
    },
    [captureCurrentScene, updateVersions, selectVersion, persistVersions],
  );

  /* =======================================
     AUTOMATIC CHECKPOINTS
  ======================================= */

  useEffect(() => {
    if (!settings.enabled || !settings.autoSave || !model) {
      setNextAutoSaveAt(null);
      return;
    }

    const interval = settings.autoSaveInterval * 1000;

    setNextAutoSaveAt(Date.now() + interval);

    const timer = setInterval(() => {
      if (!restoringRef.current) {
        saveVersion({
          type: "automatic",

          name: "Auto checkpoint",

          description: "Automatically captured scene state.",
        });
      }

      setNextAutoSaveAt(Date.now() + interval);
    }, interval);

    return () => clearInterval(timer);
  }, [
    model,
    projectId,
    assetId,
    settings.enabled,
    settings.autoSave,
    settings.autoSaveInterval,
    saveVersion,
  ]);

  /* =======================================
     RECORD UNDO CHECKPOINT

     Call before a model editing operation.
  ======================================= */

  const recordCheckpoint = useCallback(
    (label = "Scene change") => {
      if (!settingsRef.current.enabled || restoringRef.current) {
        return false;
      }

      try {
        const snapshot = captureCurrentScene();

        if (!snapshot) return false;

        const previous = undoStackRef.current.at(-1);

        if (
          previous &&
          snapshotFingerprint(previous.snapshot) ===
            snapshotFingerprint(snapshot)
        ) {
          return false;
        }

        undoStackRef.current.push({
          id: createId(),
          label,
          snapshot,
          timestamp: Date.now(),
        });

        undoStackRef.current = undoStackRef.current.slice(
          -settingsRef.current.maxUndoSteps,
        );

        redoStackRef.current = [];

        updateStackCounts();

        return true;
      } catch (exception) {
        setError(exception.message);
        return false;
      }
    },
    [captureCurrentScene, updateStackCounts],
  );

  /* =======================================
     INTERNAL RESTORE OPERATION
  ======================================= */

  const applySnapshot = useCallback(async (snapshot) => {
    if (restoringRef.current) {
      return {
        success: false,
        error: "Another restoration is in progress.",
      };
    }

    restoringRef.current = true;

    setRestoring(true);

    setStatus("restoring");

    setError("");

    setWarnings([]);

    try {
      const result = await restoreSceneSnapshot(snapshot, contextRef.current);

      if (!result.success) {
        setError(result.error);

        setStatus("error");

        return result;
      }

      if (result.partial) {
        setWarnings([
          ...result.warnings,

          ...(result.missingObjects.length
            ? [
                `${result.missingObjects.length} missing components could not be recreated.`,
              ]
            : []),

          ...(result.extraObjects.length
            ? [
                `${result.extraObjects.length} additional components were retained.`,
              ]
            : []),
        ]);
      }

      setStatus(result.partial ? "partially-restored" : "restored");

      return result;
    } catch (exception) {
      const message = exception.message || "Scene restoration failed.";

      setError(message);

      setStatus("error");

      return {
        success: false,
        error: message,
      };
    } finally {
      restoringRef.current = false;

      if (mountedRef.current) {
        setRestoring(false);
      }
    }
  }, []);

  /* =======================================
     RESTORE SAVED VERSION
  ======================================= */

  const restoreVersion = useCallback(
    async (versionId) => {
      if (!settingsRef.current.enabled || restoringRef.current) {
        return false;
      }

      const version = versionsRef.current.find((item) => item.id === versionId);

      if (!version) {
        setError("Version not found.");
        return false;
      }

      let current;

      try {
        current = captureCurrentScene();
      } catch (exception) {
        setError(exception.message);
        return false;
      }

      const result = await applySnapshot(version.snapshot);

      if (!result.success) {
        return false;
      }

      if (current) {
        undoStackRef.current.push({
          id: createId(),

          label: `Before restoring ${version.name}`,

          snapshot: current,

          timestamp: Date.now(),
        });

        undoStackRef.current = undoStackRef.current.slice(
          -settingsRef.current.maxUndoSteps,
        );
      }

      redoStackRef.current = [];

      selectVersion(result.partial ? null : version.id);

      updateStackCounts();

      try {
        contextRef.current.onVersionRestored?.(version, result);
      } catch {
        setWarnings((previous) => [
          ...previous,
          "Restore notification callback failed.",
        ]);
      }

      return result;
    },
    [captureCurrentScene, applySnapshot, selectVersion, updateStackCounts],
  );
  
  const restoreCloudVersion = useCallback(
    async (version) => {
      if (
        !settingsRef.current.enabled ||
        restoringRef.current ||
        !version?.snapshot ||
        !validateSceneSnapshot(version.snapshot)
      ) {
        setError("Invalid or unavailable cloud version.");
        return false;
      }

      let current;

      try {
        current = captureCurrentScene();
      } catch (exception) {
        setError(exception.message);
        return false;
      }

      const result = await applySnapshot(version.snapshot);

      if (!result.success) return false;

      if (current) {
        undoStackRef.current.push({
          id: createId(),
          label: `Before restoring ${version.name || "cloud version"}`,
          snapshot: current,
          timestamp: Date.now(),
        });

        undoStackRef.current = undoStackRef.current.slice(
          -settingsRef.current.maxUndoSteps,
        );
      }

      redoStackRef.current = [];
      selectVersion(null);
      updateStackCounts();

      try {
        contextRef.current.onVersionRestored?.(version, result);
      } catch {
        setWarnings((previous) => [
          ...previous,
          "Restore notification callback failed.",
        ]);
      }

      return result;
    },
    [captureCurrentScene, applySnapshot, selectVersion, updateStackCounts],
  );


  /* =======================================
     UNDO
  ======================================= */

  const undo = useCallback(async () => {
    if (
      restoringRef.current ||
      !settingsRef.current.enabled ||
      !undoStackRef.current.length
    ) {
      return false;
    }

    const previous = undoStackRef.current.at(-1);

    let current;

    try {
      current = captureCurrentScene();
    } catch (exception) {
      setError(exception.message);
      return false;
    }

    if (!current) return false;

    const result = await applySnapshot(previous.snapshot);

    if (!result.success) return false;

    undoStackRef.current.pop();

    redoStackRef.current.push({
      id: createId(),

      label: previous.label,

      snapshot: current,

      timestamp: Date.now(),
    });

    selectVersion(null);

    updateStackCounts();

    setStatus(result.partial ? "partial-undo" : "undone");

    return result;
  }, [captureCurrentScene, applySnapshot, selectVersion, updateStackCounts]);

  /* =======================================
     REDO
  ======================================= */

  const redo = useCallback(async () => {
    if (
      restoringRef.current ||
      !settingsRef.current.enabled ||
      !redoStackRef.current.length
    ) {
      return false;
    }

    const next = redoStackRef.current.at(-1);

    let current;

    try {
      current = captureCurrentScene();
    } catch (exception) {
      setError(exception.message);
      return false;
    }

    if (!current) return false;

    const result = await applySnapshot(next.snapshot);

    if (!result.success) return false;

    redoStackRef.current.pop();

    undoStackRef.current.push({
      id: createId(),

      label: next.label,

      snapshot: current,

      timestamp: Date.now(),
    });

    undoStackRef.current = undoStackRef.current.slice(
      -settingsRef.current.maxUndoSteps,
    );

    selectVersion(null);

    updateStackCounts();

    setStatus(result.partial ? "partial-redo" : "redone");

    return result;
  }, [captureCurrentScene, applySnapshot, selectVersion, updateStackCounts]);

  /* =======================================
     RENAME VERSION
  ======================================= */

  const renameVersion = useCallback(
    (versionId, name) => {
      const cleanName = String(name || "")
        .trim()
        .slice(0, 100);

      if (!cleanName) return false;

      if (!versionsRef.current.some((version) => version.id === versionId)) {
        return false;
      }

      const next = versionsRef.current.map((version) =>
        version.id === versionId
          ? {
              ...version,
              name: cleanName,
            }
          : version,
      );

      updateVersions(next);

      persistVersions(next);

      setStatus("renamed");

      return true;
    },
    [updateVersions, persistVersions],
  );

  /* =======================================
     UPDATE VERSION DESCRIPTION
  ======================================= */

  const updateDescription = useCallback(
    (versionId, description) => {
      if (!versionsRef.current.some((version) => version.id === versionId)) {
        return false;
      }

      const next = versionsRef.current.map((version) =>
        version.id === versionId
          ? {
              ...version,

              description: String(description || "")
                .trim()
                .slice(0, 1000),
            }
          : version,
      );

      updateVersions(next);

      persistVersions(next);

      return true;
    },
    [updateVersions, persistVersions],
  );

  /* =======================================
     PIN IMPORTANT VERSION
  ======================================= */

  const togglePin = useCallback(
    (versionId) => {
      const target = versionsRef.current.find(
        (version) => version.id === versionId,
      );

      if (!target) return false;

      const next = versionsRef.current.map((version) =>
        version.id === versionId
          ? {
              ...version,
              pinned: !version.pinned,
            }
          : version,
      );

      updateVersions(next);

      persistVersions(next);

      setStatus(target.pinned ? "unpinned" : "pinned");

      return true;
    },
    [updateVersions, persistVersions],
  );

  /* =======================================
     DELETE VERSION
  ======================================= */

  const deleteVersion = useCallback(
    (versionId) => {
      if (restoringRef.current) return false;

      const target = versionsRef.current.find(
        (version) => version.id === versionId,
      );

      if (!target) return false;

      if (target.pinned) {
        setError("Unpin this version before deleting it.");

        return false;
      }

      const next = versionsRef.current
        .filter((version) => version.id !== versionId)
        .map((version) =>
          version.parentId === versionId
            ? {
                ...version,
                parentId: target.parentId,
              }
            : version,
        );

      updateVersions(next);

      persistVersions(next);

      if (activeVersionRef.current === versionId) {
        selectVersion(null);
      }

      setComparison(null);

      setStatus("deleted");

      return true;
    },
    [updateVersions, persistVersions, selectVersion],
  );

  /* =======================================
     DUPLICATE SAVED VERSION
  ======================================= */

  const duplicateVersion = useCallback(
    (versionId) => {
      const original = versionsRef.current.find(
        (version) => version.id === versionId,
      );

      if (!original) return null;

      const copy = createVersion({
        snapshot: cloneData(original.snapshot),

        name: `${original.name} — Copy`,

        description: original.description,

        type: "manual",

        author: contextRef.current.author,

        parentId: original.id,
      });

      const next = trimVersions(
        [copy, ...versionsRef.current],
        settingsRef.current.maxVersions,
      );

      if (!next.some((item) => item.id === copy.id)) {
        setError("Version capacity reached.");
        return null;
      }

      updateVersions(next);

      persistVersions(next);

      setStatus("duplicated");

      return copy;
    },
    [updateVersions, persistVersions],
  );

  /* =======================================
     COMPARE TWO SAVED VERSIONS
  ======================================= */

  const compareVersions = useCallback((firstId, secondId) => {
    const first = versionsRef.current.find((version) => version.id === firstId);

    const second = versionsRef.current.find(
      (version) => version.id === secondId,
    );

    if (!first || !second) {
      setError("Select two valid versions.");
      return null;
    }

    const result = compareSceneSnapshots(first.snapshot, second.snapshot);

    if (!result) {
      setError("These versions cannot be compared.");
      return null;
    }

    const data = {
      first: {
        id: first.id,
        name: first.name,
        createdAt: first.createdAt,
      },

      second: {
        id: second.id,
        name: second.name,
        createdAt: second.createdAt,
      },

      ...result,
    };

    setComparison(data);

    setStatus("compared");

    return data;
  }, []);

  /* =======================================
     COMPARE CURRENT SCENE WITH VERSION
  ======================================= */

  const compareWithCurrent = useCallback(
    (versionId) => {
      const version = versionsRef.current.find((item) => item.id === versionId);

      if (!version) return null;

      try {
        const current = captureCurrentScene();

        if (!current) return null;

        const result = compareSceneSnapshots(version.snapshot, current);

        if (!result) return null;

        const data = {
          first: {
            id: version.id,
            name: version.name,
            createdAt: version.createdAt,
          },

          second: {
            id: "current",
            name: "Current scene",
            createdAt: current.capturedAt,
          },

          ...result,
        };

        setComparison(data);

        setStatus("compared");

        return data;
      } catch (exception) {
        setError(exception.message);
        return null;
      }
    },
    [captureCurrentScene],
  );

  /* =======================================
     EXPORT VERSION HISTORY
  ======================================= */

  const exportHistory = useCallback((versionId = null) => {
    const selected = versionId
      ? versionsRef.current.filter((version) => version.id === versionId)
      : versionsRef.current;

    if (!selected.length) {
      setError("No versions available to export.");
      return false;
    }

    try {
      const payload = {
        format: "morphix-scene-history",

        version: 1,

        projectId: contextRef.current.projectId,

        assetId: contextRef.current.assetId,

        exportedAt: new Date().toISOString(),

        versions: selected,
      };

      const blob = new Blob([JSON.stringify(payload, null, 2)], {
        type: "application/json",
      });

      const url = URL.createObjectURL(blob);

      const anchor = document.createElement("a");

      anchor.href = url;

      anchor.download = `morphix-history-${Date.now()}.json`;

      document.body.appendChild(anchor);

      anchor.click();

      anchor.remove();

      setTimeout(() => URL.revokeObjectURL(url), 1000);

      setStatus("exported");

      return true;
    } catch (exception) {
      setError(exception.message || "Export failed.");

      return false;
    }
  }, []);

  /* =======================================
     IMPORT VERSION HISTORY
  ======================================= */

  const importHistory = useCallback(
    async (file) => {
      if (!file) return false;

      if (file.size > MAX_IMPORT_SIZE) {
        setError("History file must be below 20 MB.");
        return false;
      }

      const projectAtStart = contextRef.current.projectId;

      const assetAtStart = contextRef.current.assetId;

      try {
        const parsed = JSON.parse(await file.text());

        if (
          parsed.format !== "morphix-scene-history" ||
          parsed.version !== 1 ||
          !Array.isArray(parsed.versions)
        ) {
          throw new Error("Unsupported history file format.");
        }

        if (
          projectAtStart !== contextRef.current.projectId ||
          assetAtStart !== contextRef.current.assetId
        ) {
          throw new Error("The active project changed during import.");
        }

        const imported = parsed.versions
          .filter(
            (version) =>
              version &&
              validateSceneSnapshot(version.snapshot) &&
              version.snapshot.assetId === String(assetAtStart),
          )
          .slice(0, 100)
          .map((version) =>
            createVersion({
              snapshot: cloneData(version.snapshot),

              name: version.name || "Imported version",

              description: version.description || "",

              type: "imported",

              author: version.author || "Designer",
            }),
          );

        if (!imported.length) {
          throw new Error("No compatible scene versions were found.");
        }

        const next = trimVersions(
          [...imported, ...versionsRef.current],
          settingsRef.current.maxVersions,
        );

        const importedIds = new Set(imported.map((version) => version.id));

        const retainedCount = next.filter((version) =>
          importedIds.has(version.id),
        ).length;

        if (!retainedCount) {
          throw new Error("Version capacity reached.");
        }

        updateVersions(next);

        setError("");

        persistVersions(next);

        setStatus("imported");

        return {
          success: true,
          count: retainedCount,
        };
      } catch (exception) {
        setError(exception.message || "Import failed.");

        return false;
      }
    },
    [updateVersions, persistVersions],
  );

  /* =======================================
     SESSION RECOVERY
  ======================================= */

  const recoverLatestSession = useCallback(async () => {
    const latest = versionsRef.current[0];

    if (!latest) {
      setError("No saved session is available.");
      return false;
    }

    return restoreVersion(latest.id);
  }, [restoreVersion]);

  /* =======================================
     CLEAR HISTORY
  ======================================= */

  const clearUndoHistory = useCallback(() => {
    if (restoringRef.current) return false;

    undoStackRef.current = [];

    redoStackRef.current = [];

    updateStackCounts();

    setStatus("undo-history-cleared");

    return true;
  }, [updateStackCounts]);

  const clearVersions = useCallback(
    ({ keepPinned = true } = {}) => {
      if (restoringRef.current) return false;

      const next = keepPinned
        ? versionsRef.current.filter((version) => version.pinned)
        : [];

      updateVersions(next);

      persistVersions(next);

      selectVersion(null);

      setComparison(null);

      lastFingerprintRef.current = "";

      setStatus("versions-cleared");

      return true;
    },
    [updateVersions, persistVersions, selectVersion],
  );

  /* =======================================
     SETTINGS MANAGEMENT
  ======================================= */

  const updateSettings = useCallback(
    (changes) => {
      const next = sanitizeSettings({
        ...settingsRef.current,
        ...changes,
      });

      settingsRef.current = next;

      setSettings(next);

      const trimmed = trimVersions(versionsRef.current, next.maxVersions);

      updateVersions(trimmed);

      undoStackRef.current = undoStackRef.current.slice(-next.maxUndoSteps);

      redoStackRef.current = redoStackRef.current.slice(-next.maxUndoSteps);

      updateStackCounts();

      if (next.persistLocally) {
        persistVersions(trimmed);
      }

      return true;
    },
    [updateVersions, updateStackCounts, persistVersions],
  );

  const resetSettings = useCallback(() => {
    return updateSettings(DEFAULT_HISTORY_SETTINGS);
  }, [updateSettings]);

  const clearLocalStorage = useCallback(() => {
    try {
      localStorage.removeItem(getStorageKey(contextRef.current.projectId));

      setStatus("local-storage-cleared");

      return true;
    } catch {
      setError("Unable to clear local storage.");
      return false;
    }
  }, []);

  /* =======================================
     LIVE VERSION STATISTICS
  ======================================= */

  const statistics = useMemo(() => {
    const automatic = versions.filter(
      (version) => version.type === "automatic",
    ).length;

    const pinned = versions.filter((version) => version.pinned).length;

    const bytes = new Blob([JSON.stringify(versions)]).size;

    return {
      totalVersions: versions.length,

      automaticVersions: automatic,

      manualVersions: versions.filter((version) => version.type === "manual")
        .length,

      pinnedVersions: pinned,

      importedVersions: versions.filter(
        (version) => version.type === "imported",
      ).length,

      storageBytes: bytes,

      storageKB: Number((bytes / 1024).toFixed(2)),

      storageMB: Number((bytes / (1024 * 1024)).toFixed(2)),

      capacity: settings.maxVersions,

      capacityPercentage: Math.min(
        100,
        Math.round((versions.length / settings.maxVersions) * 100),
      ),

      undoSteps: undoCount,

      redoSteps: redoCount,

      latestVersion: versions[0]?.name || null,

      oldestVersion: versions.at(-1)?.createdAt || null,
    };
  }, [versions, settings.maxVersions, undoCount, redoCount]);

  const activeVersion = useMemo(
    () => versions.find((version) => version.id === activeVersionId) || null,
    [versions, activeVersionId],
  );

  /* =======================================
     PUBLIC HOOK API
  ======================================= */

  return {
    enabled: settings.enabled,

    settings,

    versions,

    activeVersion,

    activeVersionId,

    status,

    error,

    warnings,

    statistics,

    comparison,

    lastSavedAt,

    lastAutoSaveAt,

    nextAutoSaveAt,

    storageAvailable,

    restoring,

    undoCount,

    redoCount,

    canUndo: undoCount > 0 && !restoring,

    canRedo: redoCount > 0 && !restoring,

    hasVersions: versions.length > 0,

    hasRecoverySession: versions.length > 0,

    captureCurrentScene,

    saveVersion,

    restoreVersion,

    restoreCloudVersion,

    recordCheckpoint,

    undo,

    redo,

    renameVersion,

    updateDescription,

    togglePin,

    deleteVersion,

    duplicateVersion,

    compareVersions,

    compareWithCurrent,

    exportHistory,

    importHistory,

    recoverLatestSession,

    clearUndoHistory,

    clearVersions,

    clearLocalStorage,

    updateSettings,

    resetSettings,

    clearComparison() {
      setComparison(null);
    },

    clearError() {
      setError("");
    },

    clearWarnings() {
      setWarnings([]);
    },
  };
}

export default useSceneHistory;
