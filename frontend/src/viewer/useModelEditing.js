import { useState, useRef, useEffect, useCallback } from "react";

import {
  Box3,
  Vector3,
  Color,
  MathUtils,
  TextureLoader,
  SRGBColorSpace,
} from "three";

import { clone as cloneSkeleton } from "three/addons/utils/SkeletonUtils.js";

/* =========================================
   MORPHIX — ADVANCED MODEL EDITING ENGINE
========================================= */

export const DEFAULT_EDITING_SETTINGS = {
  transformMode: "translate",
  transformSpace: "local",

  snapEnabled: false,

  translationSnap: 0.1,
  rotationSnap: 15,
  scaleSnap: 0.1,

  uniformScale: true,

  lockX: false,
  lockY: false,
  lockZ: false,

  historyLimit: 50,
};

export const MATERIAL_PRESETS = [
  {
    id: "plastic",
    name: "Premium Plastic",
    color: "#ff6508",
    metalness: 0,
    roughness: 0.3,
  },
  {
    id: "chrome",
    name: "Polished Chrome",
    color: "#d8dce3",
    metalness: 1,
    roughness: 0.08,
  },
  {
    id: "gold",
    name: "Luxury Gold",
    color: "#d4af37",
    metalness: 1,
    roughness: 0.2,
  },
  {
    id: "ceramic",
    name: "White Ceramic",
    color: "#f8fafc",
    metalness: 0,
    roughness: 0.15,
  },
  {
    id: "matte",
    name: "Matte Black",
    color: "#202124",
    metalness: 0.1,
    roughness: 0.95,
  },
  {
    id: "copper",
    name: "Brushed Copper",
    color: "#b87333",
    metalness: 0.9,
    roughness: 0.4,
  },
  {
    id: "steel",
    name: "Industrial Steel",
    color: "#8d99ae",
    metalness: 0.85,
    roughness: 0.35,
  },
  {
    id: "rubber",
    name: "Soft Rubber",
    color: "#343434",
    metalness: 0,
    roughness: 1,
  },
];

const AXES = ["x", "y", "z"];

const MATERIAL_KEYS = [
  "metalness",
  "roughness",
  "opacity",
  "transparent",
  "wireframe",
  "emissiveIntensity",
  "depthWrite",
  "map",
];

function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

function isFiniteNumber(value) {
  return typeof value === "number" && Number.isFinite(value);
}

function snapValue(value, step) {
  if (!isFiniteNumber(step) || step <= 0) {
    return value;
  }

  return Math.round(value / step) * step;
}

function getMaterials(object) {
  const materials = new Set();

  object?.traverse((child) => {
    if (!child.isMesh || !child.material) {
      return;
    }

    const list = Array.isArray(child.material)
      ? child.material
      : [child.material];

    list.forEach((material) => {
      if (material) {
        materials.add(material);
      }
    });
  });

  return [...materials];
}

function captureTransform(object) {
  return {
    position: object.position.toArray(),

    rotation: [
      object.rotation.x,
      object.rotation.y,
      object.rotation.z,
      object.rotation.order,
    ],

    scale: object.scale.toArray(),
  };
}

function restoreTransform(object, snapshot) {
  object.position.fromArray(snapshot.position);

  object.rotation.set(
    snapshot.rotation[0],
    snapshot.rotation[1],
    snapshot.rotation[2],
    snapshot.rotation[3],
  );

  object.scale.fromArray(snapshot.scale);

  object.updateMatrixWorld(true);
}

function captureMaterial(material) {
  const snapshot = {};

  MATERIAL_KEYS.forEach((key) => {
    if (key in material) {
      snapshot[key] = material[key];
    }
  });

  if (material.color) {
    snapshot.color = material.color.clone();
  }

  if (material.emissive) {
    snapshot.emissive = material.emissive.clone();
  }

  return snapshot;
}

function restoreMaterial(material, snapshot) {
  Object.entries(snapshot).forEach(([key, value]) => {
    if ((key === "color" || key === "emissive") && material[key]) {
      material[key].copy(value);
    } else {
      material[key] = value;
    }
  });

  material.needsUpdate = true;
}

function insertChild(parent, object, index) {
  parent.add(object);

  const currentIndex = parent.children.indexOf(object);

  if (currentIndex !== -1) {
    parent.children.splice(currentIndex, 1);

    parent.children.splice(clamp(index, 0, parent.children.length), 0, object);
  }

  parent.updateMatrixWorld(true);
}

/* =========================================
   COMPONENT INSPECTION
========================================= */

export function inspectEditableObject(object) {
  if (!object) return null;

  object.updateWorldMatrix(true, true);

  const bounds = new Box3().setFromObject(object);

  const size = new Vector3();

  if (!bounds.isEmpty()) {
    bounds.getSize(size);
  }

  let meshCount = 0;
  let vertices = 0;
  let triangles = 0;

  object.traverse((child) => {
    if (!child.isMesh || !child.geometry) {
      return;
    }

    meshCount++;

    const position = child.geometry.attributes.position;

    const index = child.geometry.index;

    vertices += position?.count || 0;

    triangles += Math.floor((index?.count || position?.count || 0) / 3);
  });

  const materials = getMaterials(object);
  const material = materials[0];

  return {
    id: object.uuid,

    name: object.name || "Unnamed Component",

    type: object.type,

    visible: object.visible,

    position: object.position.toArray(),

    rotation: [
      MathUtils.radToDeg(object.rotation.x),
      MathUtils.radToDeg(object.rotation.y),
      MathUtils.radToDeg(object.rotation.z),
    ],

    scale: object.scale.toArray(),

    dimensions: {
      width: size.x,
      height: size.y,
      depth: size.z,
    },

    meshCount,
    vertices,
    triangles,

    materialCount: materials.length,

    material: material
      ? {
          color: material.color ? `#${material.color.getHexString()}` : null,

          metalness: material.metalness ?? null,

          roughness: material.roughness ?? null,

          opacity: material.opacity ?? 1,

          transparent: material.transparent ?? false,

          wireframe: material.wireframe ?? false,

          emissive: material.emissive
            ? `#${material.emissive.getHexString()}`
            : null,

          emissiveIntensity: material.emissiveIntensity ?? null,

          hasTexture: Boolean(material.map),
        }
      : null,
  };
}

/* =========================================
   MAIN EDITING HOOK
========================================= */

export function useModelEditing({
  model = null,
  enabled = true,
  settings = {},
  onChange,
  onSelect,
} = {}) {
  const [selectedId, setSelectedId] = useState(null);

  const [selectedInfo, setSelectedInfo] = useState(null);

  const [components, setComponents] = useState([]);

  const [history, setHistory] = useState([]);

  const [historyIndex, setHistoryIndex] = useState(-1);

  const [status, setStatus] = useState("idle");

  const [error, setError] = useState(null);

  const [isolated, setIsolated] = useState(false);

  const [loadingTexture, setLoadingTexture] = useState(false);

  const selectedRef = useRef(null);

  const modelRef = useRef(model);

  const enabledRef = useRef(enabled);

  const historyRef = useRef([]);

  const historyIndexRef = useRef(-1);

  const originalTransformsRef = useRef(new WeakMap());

  const isolatedVisibilityRef = useRef(null);

  const transformSessionRef = useRef(null);

  const textureRequestRef = useRef(0);

  const ownedTexturesRef = useRef(new Set());

  const callbackRef = useRef({
    onChange,
    onSelect,
  });

  const settingsRef = useRef({
    ...DEFAULT_EDITING_SETTINGS,
    ...settings,
  });

  modelRef.current = model;
  enabledRef.current = enabled;

  callbackRef.current = {
    onChange,
    onSelect,
  };

  settingsRef.current = {
    ...DEFAULT_EDITING_SETTINGS,
    ...settings,
  };

  /* =======================================
     COMPONENT HIERARCHY
  ======================================= */

  const refreshComponents = useCallback(() => {
    const root = modelRef.current;

    if (!root) {
      setComponents([]);
      return [];
    }

    const result = [];

    function walk(object, depth = 0) {
      if (object.userData?.isAnnotation || object.userData?.isAnnotationLayer) {
        return;
      }

      if (object !== root) {
        result.push({
          id: object.uuid,

          name: object.name || `${object.type} ${result.length + 1}`,

          type: object.type,

          depth,

          parentId: object.parent?.uuid || null,

          visible: object.visible,

          isMesh: Boolean(object.isMesh),

          childCount: object.children.length,
        });
      }

      object.children.forEach((child) => {
        walk(child, object === root ? depth : depth + 1);
      });
    }

    walk(root);

    setComponents(result);

    return result;
  }, []);

  const belongsToModel = useCallback((object) => {
    let current = object;

    while (current) {
      if (current === modelRef.current) {
        return true;
      }

      current = current.parent;
    }

    return false;
  }, []);

  const refreshSelection = useCallback(() => {
    const object = selectedRef.current;

    if (!object || !belongsToModel(object)) {
      selectedRef.current = null;

      setSelectedId(null);
      setSelectedInfo(null);

      return null;
    }

    const info = inspectEditableObject(object);

    setSelectedInfo(info);

    return info;
  }, [belongsToModel]);

  const notifyChange = useCallback(
    (action) => {
      refreshComponents();
      refreshSelection();

      callbackRef.current.onChange?.({
        action,
        model: modelRef.current,
        selectedObject: selectedRef.current,
      });
    },
    [refreshComponents, refreshSelection],
  );

  /* =======================================
     MODEL INITIALIZATION
  ======================================= */

  useEffect(() => {
    selectedRef.current = null;

    setSelectedId(null);
    setSelectedInfo(null);

    historyRef.current = [];
    historyIndexRef.current = -1;

    setHistory([]);
    setHistoryIndex(-1);

    setStatus("idle");
    setError(null);
    setIsolated(false);
    setLoadingTexture(false);

    transformSessionRef.current = null;

    originalTransformsRef.current = new WeakMap();

    model?.traverse((object) => {
      originalTransformsRef.current.set(object, captureTransform(object));
    });

    refreshComponents();

    return () => {
      textureRequestRef.current++;

      const visibility = isolatedVisibilityRef.current;

      visibility?.forEach((visible, object) => {
        object.visible = visible;
      });

      isolatedVisibilityRef.current = null;

      const session = transformSessionRef.current;

      if (session) {
        restoreTransform(session.object, session.before);
      }

      transformSessionRef.current = null;

      /*
        Textures are intentionally retained
        while edited materials may reference
        them. The scene owner must dispose
        unused resources when unloading.
      */
    };
  }, [model, refreshComponents]);

  /* =======================================
     SELECTION
  ======================================= */

  const selectObject = useCallback(
    (objectOrId) => {
      const root = modelRef.current;

      if (!root) return false;

      const object =
        typeof objectOrId === "string"
          ? root.getObjectByProperty("uuid", objectOrId)
          : objectOrId;

      if (!object || !belongsToModel(object) || object.userData?.isAnnotation) {
        return false;
      }

      selectedRef.current = object;

      setSelectedId(object.uuid);

      const info = inspectEditableObject(object);

      setSelectedInfo(info);

      setStatus("selected");

      callbackRef.current.onSelect?.(object.uuid, object, info);

      return true;
    },
    [belongsToModel],
  );

  const deselectObject = useCallback(() => {
    selectedRef.current = null;

    setSelectedId(null);
    setSelectedInfo(null);

    setStatus("idle");

    callbackRef.current.onSelect?.(null, null, null);
  }, []);

  /* =======================================
     HISTORY ENGINE
  ======================================= */

  const syncHistory = useCallback(() => {
    setHistory(
      historyRef.current.map(({ id, label, type, timestamp }) => ({
        id,
        label,
        type,
        timestamp,
      })),
    );

    setHistoryIndex(historyIndexRef.current);
  }, []);

  const pushHistory = useCallback(
    ({ label, type, undo, redo }) => {
      const next = historyRef.current.slice(0, historyIndexRef.current + 1);

      next.push({
        id: crypto.randomUUID(),
        label,
        type,
        timestamp: new Date().toISOString(),
        undo,
        redo,
      });

      const limit = clamp(
        Math.floor(Number(settingsRef.current.historyLimit) || 50),
        1,
        200,
      );

      historyRef.current = next.slice(-limit);

      historyIndexRef.current = historyRef.current.length - 1;

      syncHistory();
    },
    [syncHistory],
  );

  const undo = useCallback(() => {
    if (
      !enabledRef.current ||
      transformSessionRef.current ||
      isolatedVisibilityRef.current
    ) {
      return false;
    }

    const index = historyIndexRef.current;

    if (index < 0) return false;

    const action = historyRef.current[index];

    try {
      action.undo();

      historyIndexRef.current--;

      syncHistory();

      setStatus("undone");

      notifyChange("undo");

      return true;
    } catch (err) {
      setError(err.message);

      return false;
    }
  }, [syncHistory, notifyChange]);

  const redo = useCallback(() => {
    if (
      !enabledRef.current ||
      transformSessionRef.current ||
      isolatedVisibilityRef.current
    ) {
      return false;
    }

    const index = historyIndexRef.current + 1;

    if (index >= historyRef.current.length) {
      return false;
    }

    try {
      historyRef.current[index].redo();

      historyIndexRef.current = index;

      syncHistory();

      setStatus("redone");

      notifyChange("redo");

      return true;
    } catch (err) {
      setError(err.message);

      return false;
    }
  }, [syncHistory, notifyChange]);

  const clearHistory = useCallback(() => {
    if (transformSessionRef.current) {
      return false;
    }

    historyRef.current = [];
    historyIndexRef.current = -1;

    syncHistory();

    return true;
  }, [syncHistory]);

  /* =======================================
     PRECISION TRANSFORMATION
  ======================================= */

  const applyTransform = useCallback(
    (type, values) => {
      const object = selectedRef.current;

      if (
        !enabledRef.current ||
        !object ||
        !belongsToModel(object) ||
        transformSessionRef.current
      ) {
        return false;
      }

      if (!["position", "rotation", "scale"].includes(type)) {
        return false;
      }

      if (
        !Array.isArray(values) ||
        values.length !== 3 ||
        !values.every(isFiniteNumber)
      ) {
        return false;
      }

      const config = settingsRef.current;

      const before = captureTransform(object);

      const current =
        type === "rotation"
          ? [
              MathUtils.radToDeg(object.rotation.x),

              MathUtils.radToDeg(object.rotation.y),

              MathUtils.radToDeg(object.rotation.z),
            ]
          : object[type].toArray();

      const snap =
        type === "position"
          ? config.translationSnap
          : type === "rotation"
            ? config.rotationSnap
            : config.scaleSnap;

      const next = values.map((value, index) => {
        const lockKey = `lock${AXES[index].toUpperCase()}`;

        if (config[lockKey]) {
          return current[index];
        }

        let result = config.snapEnabled ? snapValue(value, snap) : value;

        if (type === "scale") {
          result = clamp(result, 0.001, 1000);
        }

        return result;
      });

      if (type === "rotation") {
        object.rotation.set(
          ...next.map(MathUtils.degToRad),
          object.rotation.order,
        );
      } else {
        object[type].fromArray(next);
      }

      object.updateMatrixWorld(true);

      const after = captureTransform(object);

      if (JSON.stringify(before) === JSON.stringify(after)) {
        return false;
      }

      pushHistory({
        label: `Update ${type}`,
        type: "transform",

        undo: () => restoreTransform(object, before),

        redo: () => restoreTransform(object, after),
      });

      setStatus("transformed");

      notifyChange(type);

      return true;
    },
    [belongsToModel, pushHistory, notifyChange],
  );

  const setPosition = useCallback(
    (x, y, z) => applyTransform("position", [x, y, z]),
    [applyTransform],
  );

  const setRotation = useCallback(
    (x, y, z) => applyTransform("rotation", [x, y, z]),
    [applyTransform],
  );

  const setScale = useCallback(
    (x, y, z) => applyTransform("scale", [x, y, z]),
    [applyTransform],
  );

  const updateAxis = useCallback(
    (type, axis, value) => {
      const object = selectedRef.current;

      const index = AXES.indexOf(axis);

      if (
        !object ||
        index < 0 ||
        !isFiniteNumber(value) ||
        !["position", "rotation", "scale"].includes(type)
      ) {
        return false;
      }

      let values =
        type === "rotation"
          ? [
              MathUtils.radToDeg(object.rotation.x),

              MathUtils.radToDeg(object.rotation.y),

              MathUtils.radToDeg(object.rotation.z),
            ]
          : object[type].toArray();

      if (type === "scale" && settingsRef.current.uniformScale) {
        const previous = values[index];

        const ratio = value / Math.max(previous, 0.001);

        values = values.map((item) => item * ratio);
      } else {
        values[index] = value;
      }

      return applyTransform(type, values);
    },
    [applyTransform],
  );

  /* =======================================
     INTERACTIVE TRANSFORM SESSIONS

     Connect to TransformControls:
     mouseDown -> beginTransform
     objectChange -> refreshSelection
     mouseUp -> commitTransform
  ======================================= */

  const beginTransform = useCallback(() => {
    const object = selectedRef.current;

    if (
      !enabledRef.current ||
      !object ||
      !belongsToModel(object) ||
      transformSessionRef.current
    ) {
      return false;
    }

    transformSessionRef.current = {
      object,
      before: captureTransform(object),
    };

    setStatus("transforming");

    return true;
  }, [belongsToModel]);

  const commitTransform = useCallback(() => {
    const session = transformSessionRef.current;

    if (!session) return false;

    transformSessionRef.current = null;

    const { object, before } = session;

    if (!belongsToModel(object)) {
      return false;
    }

    const after = captureTransform(object);

    if (JSON.stringify(before) === JSON.stringify(after)) {
      setStatus("selected");

      return false;
    }

    pushHistory({
      label: "Interactive transformation",
      type: "transform",

      undo: () => restoreTransform(object, before),

      redo: () => restoreTransform(object, after),
    });

    setStatus("transformed");

    notifyChange("transform");

    return true;
  }, [belongsToModel, pushHistory, notifyChange]);

  const cancelTransform = useCallback(() => {
    const session = transformSessionRef.current;

    if (!session) return false;

    restoreTransform(session.object, session.before);

    transformSessionRef.current = null;

    setStatus("cancelled");

    notifyChange("cancel-transform");

    return true;
  }, [notifyChange]);

  /* =======================================
     RESET COMPONENT TRANSFORMATION
  ======================================= */

  const resetTransform = useCallback(() => {
    const object = selectedRef.current;

    if (
      !enabledRef.current ||
      !object ||
      !belongsToModel(object) ||
      transformSessionRef.current
    ) {
      return false;
    }

    const original = originalTransformsRef.current.get(object);

    if (!original) return false;

    const before = captureTransform(object);

    restoreTransform(object, original);

    const after = captureTransform(object);

    pushHistory({
      label: "Reset transformation",
      type: "transform",

      undo: () => restoreTransform(object, before),

      redo: () => restoreTransform(object, after),
    });

    setStatus("reset");

    notifyChange("reset-transform");

    return true;
  }, [belongsToModel, pushHistory, notifyChange]);

  /* =======================================
     MATERIAL CUSTOMIZATION

     Clone materials before editing so
     unrelated meshes remain unchanged.
  ======================================= */

  const updateMaterial = useCallback(
    (properties = {}, target = null) => {
      const object = target || selectedRef.current;

      if (!enabledRef.current || !object || !belongsToModel(object)) {
        return false;
      }

      const changes = [];

      const clonedMaterials = new Map();

      function editMaterial(original) {
        if (!original) return original;

        if (clonedMaterials.has(original)) {
          return clonedMaterials.get(original);
        }

        const material = original.clone();

        if (properties.color !== undefined && material.color) {
          material.color.set(properties.color);
        }

        if (properties.emissive !== undefined && material.emissive) {
          material.emissive.set(properties.emissive);
        }

        ["metalness", "roughness", "opacity"].forEach((key) => {
          if (key in material && isFiniteNumber(properties[key])) {
            material[key] = clamp(properties[key], 0, 1);
          }
        });

        if (
          isFiniteNumber(properties.emissiveIntensity) &&
          "emissiveIntensity" in material
        ) {
          material.emissiveIntensity = clamp(
            properties.emissiveIntensity,
            0,
            10,
          );
        }

        if (
          typeof properties.wireframe === "boolean" &&
          "wireframe" in material
        ) {
          material.wireframe = properties.wireframe;
        }

        if ("map" in properties && "map" in material) {
          material.map = properties.map;
        }

        if (isFiniteNumber(properties.opacity)) {
          material.transparent = material.opacity < 1;

          material.depthWrite = material.opacity >= 1;
        }

        if (typeof properties.transparent === "boolean") {
          material.transparent = properties.transparent;
        }

        material.needsUpdate = true;

        clonedMaterials.set(original, material);

        return material;
      }

      object.traverse((child) => {
        if (!child.isMesh || !child.material) {
          return;
        }

        const before = child.material;

        const after = Array.isArray(before)
          ? before.map(editMaterial)
          : editMaterial(before);

        changes.push({
          object: child,
          before,
          after,
        });

        child.material = after;
      });

      if (!changes.length) return false;

      pushHistory({
        label: "Customize material",
        type: "material",

        undo: () => {
          changes.forEach((change) => {
            change.object.material = change.before;
          });
        },

        redo: () => {
          changes.forEach((change) => {
            change.object.material = change.after;
          });
        },
      });

      setStatus("material-updated");

      notifyChange("material");

      return true;
    },
    [belongsToModel, pushHistory, notifyChange],
  );

  const setMaterialColor = useCallback(
    (color) => {
      if (typeof color !== "string" || !/^#[0-9a-f]{6}$/i.test(color)) {
        return false;
      }

      return updateMaterial({
        color: new Color(color),
      });
    },
    [updateMaterial],
  );

  const applyMaterialPreset = useCallback(
    (presetId) => {
      const preset = MATERIAL_PRESETS.find((item) => item.id === presetId);

      if (!preset) return false;

      return updateMaterial({
        color: preset.color,

        metalness: preset.metalness,

        roughness: preset.roughness,

        opacity: 1,

        transparent: false,

        wireframe: false,
      });
    },
    [updateMaterial],
  );

  /* =======================================
     LOCAL TEXTURE UPLOAD
  ======================================= */

  const uploadTexture = useCallback(
    async (file) => {
      const object = selectedRef.current;

      if (!enabledRef.current || !object || !belongsToModel(object) || !file) {
        return false;
      }

      const allowedTypes = ["image/png", "image/jpeg", "image/webp"];

      if (!allowedTypes.includes(file.type)) {
        setError("Select a PNG, JPEG or WebP image.");

        return false;
      }

      if (file.size > 15 * 1024 * 1024) {
        setError("Texture must be smaller than 15 MB.");

        return false;
      }

      const requestId = ++textureRequestRef.current;

      const root = modelRef.current;

      const url = URL.createObjectURL(file);

      setLoadingTexture(true);
      setError(null);

      let texture = null;

      try {
        const loader = new TextureLoader();

        texture = await loader.loadAsync(url);

        if (
          requestId !== textureRequestRef.current ||
          root !== modelRef.current ||
          !enabledRef.current ||
          !belongsToModel(object)
        ) {
          texture.dispose();

          return false;
        }

        texture.colorSpace = SRGBColorSpace;

        // GLTF-compatible UV orientation.
        texture.flipY = false;

        texture.needsUpdate = true;

        const applied = updateMaterial({ map: texture }, object);

        if (!applied) {
          texture.dispose();

          return false;
        }

        ownedTexturesRef.current.add(texture);

        setStatus("texture-applied");

        return true;
      } catch (err) {
        texture?.dispose();

        if (requestId === textureRequestRef.current) {
          setError(err.message || "Unable to load texture.");
        }

        return false;
      } finally {
        URL.revokeObjectURL(url);

        if (requestId === textureRequestRef.current) {
          setLoadingTexture(false);
        }
      }
    },
    [belongsToModel, updateMaterial],
  );

  const removeTexture = useCallback(() => {
    return updateMaterial({
      map: null,
    });
  }, [updateMaterial]);

  /* =======================================
     COMPONENT DUPLICATION
  ======================================= */

  const duplicateObject = useCallback(
    (offset = [0.25, 0, 0]) => {
      const object = selectedRef.current;

      if (
        !enabledRef.current ||
        !object ||
        !object.parent ||
        object === modelRef.current ||
        !belongsToModel(object) ||
        isolatedVisibilityRef.current ||
        transformSessionRef.current
      ) {
        return null;
      }

      if (
        !Array.isArray(offset) ||
        offset.length !== 3 ||
        !offset.every(isFiniteNumber)
      ) {
        return null;
      }

      const parent = object.parent;

      const duplicate = cloneSkeleton(object);

      duplicate.name = `${object.name || "Component"} Copy`;

      duplicate.traverse((child) => {
        if (!child.isMesh) return;

        if (Array.isArray(child.material)) {
          child.material = child.material.map(
            (material) => material?.clone() || material,
          );
        } else if (child.material) {
          child.material = child.material.clone();
        }
      });

      duplicate.position.add(new Vector3(...offset));

      const index = parent.children.indexOf(object) + 1;

      insertChild(parent, duplicate, index);

      duplicate.traverse((child) => {
        originalTransformsRef.current.set(child, captureTransform(child));
      });

      pushHistory({
        label: `Duplicate ${object.name || "component"}`,

        type: "duplicate",

        undo: () => {
          duplicate.removeFromParent();

          if (selectedRef.current === duplicate) {
            deselectObject();
          }
        },

        redo: () => {
          insertChild(parent, duplicate, index);
        },
      });

      selectObject(duplicate);

      setStatus("duplicated");

      notifyChange("duplicate");

      return duplicate.uuid;
    },
    [belongsToModel, pushHistory, selectObject, deselectObject, notifyChange],
  );

  /* =======================================
     COMPONENT DELETION
========================================= */

  const deleteObject = useCallback(() => {
    const object = selectedRef.current;

    if (
      !enabledRef.current ||
      !object ||
      !object.parent ||
      object === modelRef.current ||
      !belongsToModel(object) ||
      isolatedVisibilityRef.current ||
      transformSessionRef.current
    ) {
      return false;
    }

    const parent = object.parent;

    const index = parent.children.indexOf(object);

    object.removeFromParent();

    deselectObject();

    pushHistory({
      label: `Delete ${object.name || "component"}`,

      type: "delete",

      undo: () => {
        insertChild(parent, object, index);
      },

      redo: () => {
        object.removeFromParent();
      },
    });

    setStatus("deleted");

    notifyChange("delete");

    return true;
  }, [belongsToModel, deselectObject, pushHistory, notifyChange]);

  /* =======================================
     RENAME COMPONENT
  ======================================= */

  const renameObject = useCallback(
    (name) => {
      const object = selectedRef.current;

      if (
        !enabledRef.current ||
        !object ||
        !belongsToModel(object) ||
        typeof name !== "string"
      ) {
        return false;
      }

      const next = name.trim().slice(0, 100);

      if (!next || next === object.name) {
        return false;
      }

      const previous = object.name;

      object.name = next;

      pushHistory({
        label: "Rename component",

        type: "rename",

        undo: () => {
          object.name = previous;
        },

        redo: () => {
          object.name = next;
        },
      });

      setStatus("renamed");

      notifyChange("rename");

      return true;
    },
    [belongsToModel, pushHistory, notifyChange],
  );

  /* =======================================
     COMPONENT VISIBILITY
  ======================================= */

  const setObjectVisibility = useCallback(
    (visible, objectId = null) => {
      const root = modelRef.current;

      const object = objectId
        ? root?.getObjectByProperty("uuid", objectId)
        : selectedRef.current;

      if (
        !enabledRef.current ||
        !object ||
        !belongsToModel(object) ||
        isolatedVisibilityRef.current
      ) {
        return false;
      }

      const before = object.visible;

      const after = Boolean(visible);

      if (before === after) return false;

      object.visible = after;

      pushHistory({
        label: after ? "Show component" : "Hide component",

        type: "visibility",

        undo: () => {
          object.visible = before;
        },

        redo: () => {
          object.visible = after;
        },
      });

      setStatus(after ? "visible" : "hidden");

      notifyChange("visibility");

      return true;
    },
    [belongsToModel, pushHistory, notifyChange],
  );

  const toggleVisibility = useCallback(
    (objectId = null) => {
      const object = objectId
        ? modelRef.current?.getObjectByProperty("uuid", objectId)
        : selectedRef.current;

      if (!object) return false;

      return setObjectVisibility(!object.visible, object.uuid);
    },
    [setObjectVisibility],
  );

  /* =======================================
     COMPONENT ISOLATION
  ======================================= */

  const restoreVisibility = useCallback(() => {
    const visibility = isolatedVisibilityRef.current;

    if (!visibility) return false;

    visibility.forEach((visible, object) => {
      object.visible = visible;
    });

    isolatedVisibilityRef.current = null;

    setIsolated(false);
    setStatus("visibility-restored");

    notifyChange("restore-visibility");

    return true;
  }, [notifyChange]);

  const isolateObject = useCallback(() => {
    const root = modelRef.current;

    const selected = selectedRef.current;

    if (
      !enabledRef.current ||
      !root ||
      !selected ||
      !belongsToModel(selected)
    ) {
      return false;
    }

    if (isolatedVisibilityRef.current) {
      restoreVisibility();
    }

    const visibility = new Map();

    const allowed = new Set();

    selected.traverse((child) => {
      allowed.add(child);
    });

    let parent = selected.parent;

    while (parent) {
      allowed.add(parent);

      if (parent === root) break;

      parent = parent.parent;
    }

    root.traverse((object) => {
      visibility.set(object, object.visible);

      object.visible = allowed.has(object);
    });

    isolatedVisibilityRef.current = visibility;

    setIsolated(true);
    setStatus("isolated");

    notifyChange("isolate");

    return true;
  }, [belongsToModel, restoreVisibility, notifyChange]);

  /* =======================================
     SHOW ALL COMPONENTS
  ======================================= */

  const showAllObjects = useCallback(() => {
    const root = modelRef.current;

    if (!enabledRef.current || !root) {
      return false;
    }

    if (isolatedVisibilityRef.current) {
      restoreVisibility();
    }

    const changes = [];

    root.traverse((object) => {
      if (!object.visible) {
        changes.push(object);

        object.visible = true;
      }
    });

    if (!changes.length) return false;

    pushHistory({
      label: "Show all components",

      type: "visibility",

      undo: () => {
        changes.forEach((object) => {
          object.visible = false;
        });
      },

      redo: () => {
        changes.forEach((object) => {
          object.visible = true;
        });
      },
    });

    setStatus("all-visible");

    notifyChange("show-all");

    return true;
  }, [restoreVisibility, pushHistory, notifyChange]);

  /* =======================================
     CENTER COMPONENT AT MODEL ORIGIN
  ======================================= */

  const centerObject = useCallback(() => {
    const object = selectedRef.current;

    const root = modelRef.current;

    if (!object || !root || object === root || !object.parent) {
      return false;
    }

    root.updateWorldMatrix(true, true);

    const bounds = new Box3().setFromObject(object);

    if (bounds.isEmpty()) return false;

    const center = bounds.getCenter(new Vector3());

    const modelOrigin = root.getWorldPosition(new Vector3());

    const displacement = modelOrigin.sub(center);

    const worldPosition = object.getWorldPosition(new Vector3());

    worldPosition.add(displacement);

    const localPosition = object.parent.worldToLocal(worldPosition);

    return setPosition(localPosition.x, localPosition.y, localPosition.z);
  }, [setPosition]);

  /* =======================================
     DROP COMPONENT TO GROUND
  ======================================= */

  const placeOnGround = useCallback(
    (groundHeight = 0) => {
      const object = selectedRef.current;

      if (!object || !object.parent || !isFiniteNumber(groundHeight)) {
        return false;
      }

      object.updateWorldMatrix(true, true);

      const bounds = new Box3().setFromObject(object);

      if (bounds.isEmpty()) return false;

      const worldPosition = object.getWorldPosition(new Vector3());

      worldPosition.y += groundHeight - bounds.min.y;

      const localPosition = object.parent.worldToLocal(worldPosition);

      return setPosition(localPosition.x, localPosition.y, localPosition.z);
    },
    [setPosition],
  );

  /* =======================================
     DISABLE CLEANUP
  ======================================= */

  useEffect(() => {
    if (!enabled) {
      cancelTransform();

      restoreVisibility();

      textureRequestRef.current++;

      setLoadingTexture(false);
    }
  }, [enabled, cancelTransform, restoreVisibility]);

  /* =======================================
     PUBLIC EDITING API
  ======================================= */

  return {
    // State

    enabled,

    status,

    error,

    selectedId,

    selectedInfo,

    components,

    isolated,

    loadingTexture,

    history,

    historyIndex,

    canUndo: historyIndex >= 0 && !isolated,

    canRedo: historyIndex < history.length - 1 && !isolated,

    hasSelection: Boolean(selectedId),

    isTransforming: status === "transforming",

    // Selection

    selectObject,

    deselectObject,

    refreshSelection,

    refreshComponents,

    getSelectedObject: () => selectedRef.current,

    // Transformations

    setPosition,

    setRotation,

    setScale,

    updateAxis,

    applyTransform,

    beginTransform,

    commitTransform,

    cancelTransform,

    resetTransform,

    centerObject,

    placeOnGround,

    // Materials

    updateMaterial,

    setMaterialColor,

    applyMaterialPreset,

    uploadTexture,

    removeTexture,

    // Component operations

    duplicateObject,

    deleteObject,

    renameObject,

    // Visibility

    setObjectVisibility,

    toggleVisibility,

    isolateObject,

    restoreVisibility,

    showAllObjects,

    // Editing history

    undo,

    redo,

    clearHistory,

    // Error handling

    clearError: () => setError(null),
  };
}

export default useModelEditing;
