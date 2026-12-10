import { useState, useCallback, useMemo, useRef } from "react";

import {
  ACESFilmicToneMapping,
  ReinhardToneMapping,
  LinearToneMapping,
  CineonToneMapping,
  NoToneMapping,
} from "three";

/* =========================================
   MORPHIX — SMART LIGHTING ENGINE
========================================= */

export const TONE_MAPPING_OPTIONS = [
  {
    id: "aces",
    name: "ACES Filmic",
    value: ACESFilmicToneMapping,
  },
  {
    id: "reinhard",
    name: "Reinhard",
    value: ReinhardToneMapping,
  },
  {
    id: "linear",
    name: "Linear",
    value: LinearToneMapping,
  },
  {
    id: "cineon",
    name: "Cineon",
    value: CineonToneMapping,
  },
  {
    id: "none",
    name: "None",
    value: NoToneMapping,
  },
];

export const DEFAULT_LIGHTING_SETTINGS = {
  enabled: true,

  preset: "studio",

  ambientEnabled: true,
  ambientColor: "#ffffff",
  ambientIntensity: 0.30,

  hemisphereEnabled: true,
  hemisphereSkyColor: "#ffffff",
  hemisphereGroundColor: "#777777",
  hemisphereIntensity: 0.30,

  keyEnabled: true,
  keyColor: "#ffffff",
  keyIntensity: 1.40,
  keyPosition: [4, 6, 5],

  fillEnabled: true,
  fillColor: "#ffffff",
  fillIntensity: 0.45,
  fillPosition: [-5, 3, 2],

  rimEnabled: true,
  rimColor: "#ffffff",
  rimIntensity: 0.35,
  rimPosition: [0, 4, -5],

  pointEnabled: false,
  pointColor: "#ff6508",
  pointIntensity: 15,
  pointPosition: [0, 3, 3],
  pointDistance: 20,
  pointDecay: 2,

  environmentEnabled: true,
  environmentPreset: "studio",
  environmentIntensity: 0.45,
  environmentRotation: 0,
  environmentBackground: false,
  environmentBlur: 0.25,

  shadowsEnabled: true,
  shadowQuality: 1024,
  shadowBias: -0.0001,
  shadowNormalBias: 0.02,
  shadowRadius: 3,

  groundEnabled: true,
  groundColor: "#777777",
  groundOpacity: 0.15,
  groundSize: 20,
  groundHeight: -0.01,

  backgroundMode: "solid",
  backgroundColor: "#181818",
  backgroundGradientStart: "#ffffff",
  backgroundGradientEnd: "#dce3ed",

  exposure: 0.85,
  toneMapping: "aces",

  animatedLighting: false,
  animationSpeed: 0.35,
  animationRadius: 6,

  showLightHelpers: false,
};

/* =========================================
   PROFESSIONAL LIGHTING PRESETS
========================================= */

export const LIGHTING_PRESETS = [
  {
    id: "studio",
    name: "Professional Studio",
    description: "Balanced three-point product lighting",
    icon: "studio",
    colors: ["#ffffff", "#dceaff", "#ffb578"],

    settings: {
      ambientIntensity: 0.30,
      keyIntensity: 1.40,
      fillIntensity: 0.45,
      rimIntensity: 0.35,
      environmentPreset: "studio",
      environmentIntensity: 0.45,
      backgroundColor: "#181818",
      exposure: 0.85,
    },
  },

  {
    id: "cinematic",
    name: "Cinematic",
    description: "Dramatic warm and cool contrast",
    icon: "film",
    colors: ["#ffad66", "#477cff", "#141824"],

    settings: {
      ambientIntensity: 0.15,
      hemisphereIntensity: 0.15,

      keyColor: "#ffad66",
      keyIntensity: 4.5,
      keyPosition: [5, 5, 3],

      fillColor: "#477cff",
      fillIntensity: 1.5,
      fillPosition: [-5, 2, 2],

      rimColor: "#ff6508",
      rimIntensity: 4,

      environmentIntensity: 0.3,
      backgroundColor: "#141824",
      groundColor: "#242936",
      exposure: 1.1,
    },
  },

  {
    id: "sunset",
    name: "Golden Hour",
    description: "Warm sunset-inspired illumination",
    icon: "sunset",
    colors: ["#ffb36b", "#ff7849", "#ffe0b8"],

    settings: {
      ambientColor: "#ffe1bd",
      ambientIntensity: 0.35,

      keyColor: "#ffb36b",
      keyIntensity: 4,
      keyPosition: [6, 3, 2],

      fillColor: "#ffe0b8",
      fillIntensity: 0.9,

      rimColor: "#ff7849",
      rimIntensity: 3,

      environmentPreset: "sunset",
      environmentIntensity: 0.65,

      backgroundColor: "#fff0df",
      exposure: 1,
    },
  },

  {
    id: "night",
    name: "Midnight",
    description: "Cool futuristic nighttime lighting",
    icon: "moon",
    colors: ["#7595ff", "#16c7ff", "#080c18"],

    settings: {
      ambientColor: "#6376bd",
      ambientIntensity: 0.15,
      hemisphereIntensity: 0.1,

      keyColor: "#7595ff",
      keyIntensity: 2.8,

      fillColor: "#16c7ff",
      fillIntensity: 1.5,

      rimColor: "#a855f7",
      rimIntensity: 3.5,

      environmentPreset: "night",
      environmentIntensity: 0.25,

      backgroundColor: "#080c18",
      groundColor: "#141b2d",
      exposure: 1.1,
    },
  },

  {
    id: "outdoor",
    name: "Natural Daylight",
    description: "Bright outdoor-inspired lighting",
    icon: "sun",
    colors: ["#fff9e9", "#b8d9ff", "#dceaff"],

    settings: {
      ambientIntensity: 0.55,

      hemisphereSkyColor: "#b8d9ff",
      hemisphereGroundColor: "#9a927f",
      hemisphereIntensity: 0.8,

      keyColor: "#fff9e9",
      keyIntensity: 3.5,
      keyPosition: [5, 10, 5],

      fillIntensity: 0.8,
      rimIntensity: 0.6,

      environmentPreset: "park",
      environmentIntensity: 1,

      backgroundColor: "#dceaff",
      exposure: 1,
    },
  },

  {
    id: "product",
    name: "Product Photography",
    description: "Clean commercial product presentation",
    icon: "camera",
    colors: ["#ffffff", "#f5f5f5", "#dfe5ed"],

    settings: {
      ambientIntensity: 0.65,

      keyColor: "#ffffff",
      keyIntensity: 3.8,

      fillColor: "#ffffff",
      fillIntensity: 2.5,

      rimColor: "#ffffff",
      rimIntensity: 2,

      environmentPreset: "warehouse",
      environmentIntensity: 1.2,

      backgroundColor: "#ffffff",
      groundColor: "#ffffff",
      groundOpacity: 0.25,
      exposure: 1,
    },
  },

  {
    id: "neon",
    name: "Neon Cyber",
    description: "Vibrant futuristic colored lighting",
    icon: "zap",
    colors: ["#ff6508", "#00d9ff", "#a855f7"],

    settings: {
      ambientIntensity: 0.1,
      hemisphereIntensity: 0.1,

      keyColor: "#ff6508",
      keyIntensity: 4,

      fillColor: "#00d9ff",
      fillIntensity: 3,

      rimColor: "#a855f7",
      rimIntensity: 4,

      pointEnabled: true,
      pointColor: "#ff6508",
      pointIntensity: 12,

      environmentEnabled: false,

      backgroundColor: "#0a0c14",
      groundColor: "#171b29",
      exposure: 1.15,
    },
  },

  {
    id: "clay",
    name: "Clay Inspection",
    description: "Neutral illumination for geometry inspection",
    icon: "box",
    colors: ["#ffffff", "#d1d5db", "#94a3b8"],

    settings: {
      ambientIntensity: 0.7,

      keyColor: "#ffffff",
      keyIntensity: 2.5,

      fillColor: "#ffffff",
      fillIntensity: 1.8,

      rimColor: "#ffffff",
      rimIntensity: 1,

      environmentIntensity: 0.35,
      backgroundColor: "#d1d5db",
      exposure: 1,
    },
  },

  {
    id: "dramatic",
    name: "Dramatic Spotlight",
    description: "Strong directional light with deep shadows",
    icon: "focus",
    colors: ["#ffffff", "#ffcc99", "#111827"],

    settings: {
      ambientIntensity: 0.08,
      hemisphereIntensity: 0.05,

      keyColor: "#fff2df",
      keyIntensity: 5,
      keyPosition: [2, 7, 4],

      fillEnabled: false,

      rimColor: "#ffcc99",
      rimIntensity: 1.5,

      environmentEnabled: false,

      backgroundColor: "#111827",
      groundColor: "#1f2937",
      exposure: 1.05,
    },
  },

  {
    id: "morphix",
    name: "MorphiX Signature",
    description: "Premium orange and white brand lighting",
    icon: "sparkles",
    colors: ["#ff6508", "#ffffff", "#ffba85"],

    settings: {
      ambientIntensity: 0.4,

      keyColor: "#ffffff",
      keyIntensity: 3.5,

      fillColor: "#fff0e5",
      fillIntensity: 1.8,

      rimColor: "#ff6508",
      rimIntensity: 4,

      pointEnabled: true,
      pointColor: "#ffba85",
      pointIntensity: 8,

      environmentPreset: "studio",
      environmentIntensity: 0.7,

      backgroundMode: "gradient",
      backgroundColor: "#fff4ec",
      backgroundGradientStart: "#ffffff",
      backgroundGradientEnd: "#ffd8bc",

      exposure: 1.05,
    },
  },
];

/* =========================================
   ENVIRONMENT OPTIONS
========================================= */

export const ENVIRONMENT_PRESETS = [
  { id: "studio", name: "Studio" },
  { id: "warehouse", name: "Warehouse" },
  { id: "city", name: "City" },
  { id: "park", name: "Park" },
  { id: "forest", name: "Forest" },
  { id: "sunset", name: "Sunset" },
  { id: "night", name: "Night" },
  { id: "dawn", name: "Dawn" },
  { id: "apartment", name: "Apartment" },
  { id: "lobby", name: "Lobby" },
];

export const SHADOW_QUALITY_OPTIONS = [
  {
    value: 512,
    label: "Performance",
    description: "Low GPU usage",
  },
  {
    value: 1024,
    label: "Balanced",
    description: "Recommended",
  },
  {
    value: 2048,
    label: "High",
    description: "Sharper shadows",
  },
  {
    value: 4096,
    label: "Ultra",
    description: "Higher GPU usage",
  },
];

export const LIGHT_TYPES = [
  {
    id: "ambient",
    name: "Ambient Light",
    description: "Uniform scene illumination",
    color: "#f59e0b",
  },
  {
    id: "hemisphere",
    name: "Hemisphere Light",
    description: "Sky and ground illumination",
    color: "#38bdf8",
  },
  {
    id: "key",
    name: "Key Light",
    description: "Primary directional illumination",
    color: "#ff6508",
  },
  {
    id: "fill",
    name: "Fill Light",
    description: "Softens dark areas",
    color: "#3b82f6",
  },
  {
    id: "rim",
    name: "Rim Light",
    description: "Highlights model edges",
    color: "#a855f7",
  },
  {
    id: "point",
    name: "Point Light",
    description: "Localized illumination",
    color: "#10b981",
  },
];

export const BACKGROUND_COLORS = [
  "#ffffff",
  "#f4f6f9",
  "#dce3ed",
  "#fff0df",
  "#ffd8bc",
  "#dceaff",
  "#94a3b8",
  "#334155",
  "#171b26",
  "#080c18",
];

/* =========================================
   VALIDATION UTILITIES
========================================= */

const NUMBER_LIMITS = {
  ambientIntensity: [0, 5],
  hemisphereIntensity: [0, 5],

  keyIntensity: [0, 20],
  fillIntensity: [0, 20],
  rimIntensity: [0, 20],

  pointIntensity: [0, 100],
  pointDistance: [0, 100],
  pointDecay: [0, 2],

  environmentIntensity: [0, 5],
  environmentRotation: [-360, 360],
  environmentBlur: [0, 1],

  shadowBias: [-0.01, 0.01],
  shadowNormalBias: [0, 0.5],
  shadowRadius: [0, 10],

  groundOpacity: [0, 1],
  groundSize: [1, 100],
  groundHeight: [-100, 100],

  exposure: [0.1, 5],

  animationSpeed: [0.05, 3],
  animationRadius: [1, 30],
};

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

function cloneSettings(settings) {
  return JSON.parse(JSON.stringify(settings));
}

function isValidColor(value) {
  return typeof value === "string" && /^#[0-9a-fA-F]{6}$/.test(value);
}

function validatePosition(value, fallback) {
  if (
    !Array.isArray(value) ||
    value.length !== 3 ||
    !value.every(Number.isFinite)
  ) {
    return [...fallback];
  }

  return value.map((number) => clamp(number, -100, 100));
}

export function sanitizeLightingSettings(input = {}) {
  const defaults = DEFAULT_LIGHTING_SETTINGS;

  const result = cloneSettings(defaults);

  if (!input || typeof input !== "object") {
    return result;
  }

  Object.keys(defaults).forEach((key) => {
    if (!(key in input)) return;

    const value = input[key];
    const fallback = defaults[key];

    if (key in NUMBER_LIMITS) {
      const number = Number(value);

      if (Number.isFinite(number)) {
        const [min, max] = NUMBER_LIMITS[key];

        result[key] = clamp(number, min, max);
      }

      return;
    }

    if (Array.isArray(fallback)) {
      result[key] = validatePosition(value, fallback);

      return;
    }

    if (typeof fallback === "boolean") {
      if (typeof value === "boolean") {
        result[key] = value;
      }

      return;
    }

    if (typeof fallback === "string" && fallback.startsWith("#")) {
      if (isValidColor(value)) {
        result[key] = value;
      }

      return;
    }

    if (key === "shadowQuality") {
      if (SHADOW_QUALITY_OPTIONS.some((item) => item.value === Number(value))) {
        result[key] = Number(value);
      }

      return;
    }

    if (key === "toneMapping") {
      if (TONE_MAPPING_OPTIONS.some((item) => item.id === value)) {
        result[key] = value;
      }

      return;
    }

    if (key === "environmentPreset") {
      if (ENVIRONMENT_PRESETS.some((item) => item.id === value)) {
        result[key] = value;
      }

      return;
    }

    if (key === "backgroundMode") {
      if (["solid", "gradient", "transparent"].includes(value)) {
        result[key] = value;
      }

      return;
    }

    if (key === "preset") {
      if (
        value === "custom" ||
        LIGHTING_PRESETS.some((item) => item.id === value)
      ) {
        result[key] = value;
      }
    }
  });

  return result;
}

/* =========================================
   MAIN LIGHTING HOOK
========================================= */

export function useStudioLighting(initialSettings = {}) {
  const [settings, setSettings] = useState(() =>
    sanitizeLightingSettings(initialSettings),
  );

  const settingsRef = useRef(settings);

  const historyRef = useRef({
    past: [],
    future: [],
  });

  const [historyVersion, setHistoryVersion] = useState(0);

  const [status, setStatus] = useState("ready");

  const [error, setError] = useState(null);

  const [customPresets, setCustomPresets] = useState(() => {
    try {
      const saved = localStorage.getItem("morphix-lighting-presets");

      const parsed = saved ? JSON.parse(saved) : [];

      if (!Array.isArray(parsed)) return [];

      return parsed
        .filter(
          (item) =>
            item &&
            typeof item.id === "string" &&
            typeof item.name === "string",
        )
        .slice(0, 20)
        .map((item) => ({
          ...item,
          settings: sanitizeLightingSettings(item.settings),
        }));
    } catch {
      return [];
    }
  });

  /* =======================================
     COMMIT SETTINGS
  ======================================= */

  const commitSettings = useCallback(
    (nextSettings, { recordHistory = true, nextStatus = "updated" } = {}) => {
      const previous = settingsRef.current;

      const resolved =
        typeof nextSettings === "function"
          ? nextSettings(previous)
          : nextSettings;

      const next = sanitizeLightingSettings(resolved);

      if (JSON.stringify(previous) === JSON.stringify(next)) {
        return false;
      }

      if (recordHistory) {
        historyRef.current.past.push(cloneSettings(previous));

        if (historyRef.current.past.length > 50) {
          historyRef.current.past.shift();
        }

        historyRef.current.future = [];
      }

      settingsRef.current = next;

      setSettings(next);
      setStatus(nextStatus);
      setError(null);

      setHistoryVersion((previous) => previous + 1);

      return true;
    },
    [],
  );

  /* =======================================
     INDIVIDUAL SETTINGS
  ======================================= */

  const updateSetting = useCallback(
    (key, value) => {
      if (
        !Object.prototype.hasOwnProperty.call(DEFAULT_LIGHTING_SETTINGS, key)
      ) {
        return false;
      }

      return commitSettings((previous) => ({
        ...previous,
        [key]: value,
        preset:
          key === "enabled" || key === "showLightHelpers"
            ? previous.preset
            : "custom",
      }));
    },
    [commitSettings],
  );

  const updateSettings = useCallback(
    (changes) => {
      if (!changes || typeof changes !== "object") {
        return false;
      }

      return commitSettings((previous) => ({
        ...previous,
        ...changes,
        preset: "custom",
      }));
    },
    [commitSettings],
  );

  const setEnabled = useCallback(
    (enabled) => updateSetting("enabled", Boolean(enabled)),
    [updateSetting],
  );

  /* =======================================
     APPLY LIGHTING PRESET
  ======================================= */

  const applyPreset = useCallback(
    (presetId) => {
      const preset = LIGHTING_PRESETS.find((item) => item.id === presetId);

      if (!preset) {
        setError("Lighting preset not found.");
        return false;
      }

      return commitSettings(
        {
          ...cloneSettings(DEFAULT_LIGHTING_SETTINGS),

          ...cloneSettings(preset.settings),

          enabled: true,
          preset: preset.id,
        },
        {
          nextStatus: "preset-applied",
        },
      );
    },
    [commitSettings],
  );

  /* =======================================
     INDIVIDUAL LIGHT MANAGEMENT
  ======================================= */

  const toggleLight = useCallback(
    (lightId) => {
      if (!LIGHT_TYPES.some((light) => light.id === lightId)) {
        return false;
      }

      const key = `${lightId}Enabled`;

      return commitSettings((previous) => ({
        ...previous,
        [key]: !previous[key],
        preset: "custom",
      }));
    },
    [commitSettings],
  );

  const setLightIntensity = useCallback(
    (lightId, intensity) => {
      if (!LIGHT_TYPES.some((light) => light.id === lightId)) {
        return false;
      }

      return updateSetting(`${lightId}Intensity`, intensity);
    },
    [updateSetting],
  );

  const setLightColor = useCallback(
    (lightId, color) => {
      if (!["ambient", "key", "fill", "rim", "point"].includes(lightId)) {
        return false;
      }

      if (!isValidColor(color)) {
        return false;
      }

      return updateSetting(`${lightId}Color`, color);
    },
    [updateSetting],
  );

  const setLightPosition = useCallback(
    (lightId, position) => {
      if (!["key", "fill", "rim", "point"].includes(lightId)) {
        return false;
      }

      return updateSetting(`${lightId}Position`, position);
    },
    [updateSetting],
  );

  const updateLightAxis = useCallback(
    (lightId, axis, value) => {
      if (!["key", "fill", "rim", "point"].includes(lightId)) {
        return false;
      }

      const axisIndex = {
        x: 0,
        y: 1,
        z: 2,
      }[axis];

      const number = Number(value);

      if (axisIndex === undefined || !Number.isFinite(number)) {
        return false;
      }

      const key = `${lightId}Position`;

      return commitSettings((previous) => {
        const position = [...previous[key]];

        position[axisIndex] = clamp(number, -100, 100);

        return {
          ...previous,
          [key]: position,
          preset: "custom",
        };
      });
    },
    [commitSettings],
  );

  const resetLight = useCallback(
    (lightId) => {
      if (!LIGHT_TYPES.some((light) => light.id === lightId)) {
        return false;
      }

      const defaults = {};

      Object.keys(DEFAULT_LIGHTING_SETTINGS).forEach((key) => {
        if (key.startsWith(lightId)) {
          defaults[key] = DEFAULT_LIGHTING_SETTINGS[key];
        }
      });

      return updateSettings(defaults);
    },
    [updateSettings],
  );

  /* =======================================
     ENVIRONMENT AND BACKGROUND
  ======================================= */

  const setEnvironment = useCallback(
    (presetId) => {
      if (!ENVIRONMENT_PRESETS.some((item) => item.id === presetId)) {
        return false;
      }

      return updateSettings({
        environmentEnabled: true,
        environmentPreset: presetId,
      });
    },
    [updateSettings],
  );

  const setBackground = useCallback(
    (mode, color) => {
      if (!["solid", "gradient", "transparent"].includes(mode)) {
        return false;
      }

      const changes = {
        backgroundMode: mode,
        environmentBackground: false,
      };

      if (isValidColor(color)) {
        changes.backgroundColor = color;
      }

      return updateSettings(changes);
    },
    [updateSettings],
  );

  const setGradient = useCallback(
    (start, end) => {
      if (!isValidColor(start) || !isValidColor(end)) {
        return false;
      }

      return updateSettings({
        backgroundMode: "gradient",
        backgroundGradientStart: start,
        backgroundGradientEnd: end,
        environmentBackground: false,
      });
    },
    [updateSettings],
  );

  const setExposure = useCallback(
    (exposure) => updateSetting("exposure", exposure),
    [updateSetting],
  );

  const setToneMapping = useCallback(
    (mode) => updateSetting("toneMapping", mode),
    [updateSetting],
  );

  /* =======================================
     PERFORMANCE PROFILES
  ======================================= */

  const applyPerformanceProfile = useCallback(
    (profile) => {
      const profiles = {
        performance: {
          shadowQuality: 512,
          shadowsEnabled: false,
          environmentEnabled: false,
          animatedLighting: false,
          showLightHelpers: false,
        },

        balanced: {
          shadowQuality: 1024,
          shadowsEnabled: true,
          environmentEnabled: true,
          animatedLighting: false,
        },

        quality: {
          shadowQuality: 2048,
          shadowsEnabled: true,
          environmentEnabled: true,
          environmentIntensity: 1,
        },

        ultra: {
          shadowQuality: 4096,
          shadowsEnabled: true,
          environmentEnabled: true,
          environmentIntensity: 1.2,
        },
      };

      if (!profiles[profile]) {
        return false;
      }

      return updateSettings(profiles[profile]);
    },
    [updateSettings],
  );

  /* =======================================
     LIGHTING HISTORY
  ======================================= */

  const undo = useCallback(() => {
    const history = historyRef.current;

    if (!history.past.length) {
      return false;
    }

    history.future.push(cloneSettings(settingsRef.current));

    const previous = history.past.pop();

    return commitSettings(previous, {
      recordHistory: false,
      nextStatus: "undone",
    });
  }, [commitSettings]);

  const redo = useCallback(() => {
    const history = historyRef.current;

    if (!history.future.length) {
      return false;
    }

    history.past.push(cloneSettings(settingsRef.current));

    const next = history.future.pop();

    return commitSettings(next, {
      recordHistory: false,
      nextStatus: "redone",
    });
  }, [commitSettings]);

  const clearHistory = useCallback(() => {
    historyRef.current = {
      past: [],
      future: [],
    };

    setHistoryVersion((previous) => previous + 1);

    setStatus("history-cleared");

    return true;
  }, []);

  const resetLighting = useCallback(
    () =>
      commitSettings(cloneSettings(DEFAULT_LIGHTING_SETTINGS), {
        nextStatus: "reset",
      }),
    [commitSettings],
  );

  /* =======================================
     CUSTOM LIGHTING PRESETS
  ======================================= */

  const customPresetsRef = useRef(customPresets);

  const persistCustomPresets = useCallback((presets) => {
    try {
      localStorage.setItem("morphix-lighting-presets", JSON.stringify(presets));

      customPresetsRef.current = presets;

      setCustomPresets(presets);
      setError(null);

      return true;
    } catch {
      setError("Unable to save presets to local storage.");

      return false;
    }
  }, []);

  const saveCustomPreset = useCallback(
    (name) => {
      const cleanName = String(name || "")
        .trim()
        .slice(0, 60);

      if (!cleanName) {
        setError("Enter a preset name.");
        return false;
      }

      const existing = customPresetsRef.current;

      if (existing.length >= 20) {
        setError("Maximum 20 custom presets allowed.");

        return false;
      }

      if (
        existing.some(
          (item) => item.name.toLowerCase() === cleanName.toLowerCase(),
        )
      ) {
        setError("A preset with this name already exists.");

        return false;
      }

      const preset = {
        id:
          globalThis.crypto?.randomUUID?.() ||
          `lighting-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,

        name: cleanName,

        createdAt: new Date().toISOString(),

        settings: cloneSettings(settingsRef.current),
      };

      const success = persistCustomPresets([...existing, preset]);

      if (success) {
        setStatus("custom-preset-saved");
      }

      return success ? preset : false;
    },
    [persistCustomPresets],
  );

  const applyCustomPreset = useCallback(
    (presetId) => {
      const preset = customPresetsRef.current.find(
        (item) => item.id === presetId,
      );

      if (!preset) {
        setError("Custom preset not found.");
        return false;
      }

      return commitSettings(
        {
          ...cloneSettings(preset.settings),
          preset: "custom",
        },
        {
          nextStatus: "custom-preset-applied",
        },
      );
    },
    [commitSettings],
  );

  const deleteCustomPreset = useCallback(
    (presetId) => {
      const existing = customPresetsRef.current;

      const next = existing.filter((item) => item.id !== presetId);

      if (next.length === existing.length) {
        return false;
      }

      const success = persistCustomPresets(next);

      if (success) {
        setStatus("custom-preset-deleted");
      }

      return success;
    },
    [persistCustomPresets],
  );

  /* =======================================
     EXPORT LIGHTING CONFIGURATION
  ======================================= */

  const exportLighting = useCallback(() => {
    try {
      const data = {
        format: "morphix-lighting",
        version: 1,
        exportedAt: new Date().toISOString(),

        settings: cloneSettings(settingsRef.current),
      };

      const blob = new Blob([JSON.stringify(data, null, 2)], {
        type: "application/json",
      });

      const url = URL.createObjectURL(blob);

      const link = document.createElement("a");

      link.href = url;
      link.download = "morphix-lighting.json";

      document.body.appendChild(link);

      link.click();
      link.remove();

      setTimeout(() => {
        URL.revokeObjectURL(url);
      }, 1000);

      setStatus("exported");

      return true;
    } catch {
      setError("Lighting configuration export failed.");

      return false;
    }
  }, []);

  /* =======================================
     IMPORT LIGHTING CONFIGURATION
  ======================================= */

  const importLighting = useCallback(
    async (file) => {
      if (!file) {
        return false;
      }

      if (file.size > 1024 * 1024) {
        setError("Lighting file must be smaller than 1 MB.");

        return false;
      }

      try {
        const content = await file.text();

        const parsed = JSON.parse(content);

        if (
          parsed.format !== "morphix-lighting" ||
          parsed.version !== 1 ||
          !parsed.settings ||
          typeof parsed.settings !== "object" ||
          Array.isArray(parsed.settings)
        ) {
          throw new Error("Invalid MorphiX lighting configuration.");
        }

        const imported = sanitizeLightingSettings(parsed.settings);

        commitSettings(imported, {
          nextStatus: "imported",
        });

        setError(null);
        setStatus("imported");

        return true;
      } catch (err) {
        setError(err.message || "Lighting configuration import failed.");

        return false;
      }
    },
    [commitSettings],
  );

  /* =======================================
     LIGHTING STATISTICS
  ======================================= */

  const statistics = useMemo(() => {
    const activeLights = settings.enabled
      ? LIGHT_TYPES.filter((light) => settings[`${light.id}Enabled`])
      : [];

    return {
      totalLights: LIGHT_TYPES.length,

      activeLights: activeLights.length,

      directionalLights: settings.enabled
        ? ["key", "fill", "rim"].filter((id) => settings[`${id}Enabled`]).length
        : 0,

      pointLights: settings.enabled && settings.pointEnabled ? 1 : 0,

      environmentActive: settings.enabled && settings.environmentEnabled,

      shadowsActive: settings.enabled && settings.shadowsEnabled,

      shadowResolution: `${settings.shadowQuality} × ${settings.shadowQuality}`,

      exposure: settings.exposure,

      animated: settings.enabled && settings.animatedLighting,
    };
  }, [settings]);

  const activePreset = useMemo(
    () =>
      LIGHTING_PRESETS.find((preset) => preset.id === settings.preset) || null,
    [settings.preset],
  );

  const toneMappingValue = useMemo(
    () =>
      TONE_MAPPING_OPTIONS.find((item) => item.id === settings.toneMapping)
        ?.value ?? ACESFilmicToneMapping,
    [settings.toneMapping],
  );

  const backgroundStyle = useMemo(() => {
    if (settings.environmentEnabled && settings.environmentBackground) {
      return {};
    }

    if (settings.backgroundMode === "transparent") {
      return {
        background: "transparent",
      };
    }

    if (settings.backgroundMode === "gradient") {
      return {
        background: `linear-gradient(
          145deg,
          ${settings.backgroundGradientStart},
          ${settings.backgroundGradientEnd}
        )`,
      };
    }

    return {
      background: settings.backgroundColor,
    };
  }, [settings]);

  const historyInfo = useMemo(
    () => ({
      canUndo: historyRef.current.past.length > 0,

      canRedo: historyRef.current.future.length > 0,

      undoCount: historyRef.current.past.length,

      redoCount: historyRef.current.future.length,
    }),
    [historyVersion],
  );

  const clearError = useCallback(() => {
    setError(null);
  }, []);

  /* =======================================
     PUBLIC LIGHTING ENGINE API
  ======================================= */

  return {
    settings,
    status,
    error,

    statistics,
    activePreset,
    customPresets,

    toneMappingValue,
    backgroundStyle,

    enabled: settings.enabled,

    ...historyInfo,

    updateSetting,
    updateSettings,
    setEnabled,

    applyPreset,

    toggleLight,
    setLightIntensity,
    setLightColor,
    setLightPosition,
    updateLightAxis,
    resetLight,

    setEnvironment,
    setBackground,
    setGradient,

    setExposure,
    setToneMapping,

    applyPerformanceProfile,

    saveCustomPreset,
    applyCustomPreset,
    deleteCustomPreset,

    undo,
    redo,
    clearHistory,
    resetLighting,

    exportLighting,
    importLighting,

    clearError,
  };
}

export default useStudioLighting;
