export const DEFAULT_MODULE_STATE = {
  gesture: false,
  voice: false,
  grab: false,
  drawing: false,
  editing: false,
  collaboration: false,
};

export const STUDIO_MODULES = [
  "viewer",
  "inspection",
  "gesture",
  "voice",
  "grab",
  "drawing",
  "editing",
  "lighting",
  "collaboration",
  "history",
];

export const DEFAULT_VIEWER_SETTINGS = {
  mode: "texture",
  rotate: false,
  light: 2,
  color: "",
  section: 0,
  explode: 0,
  isolate: false,
  transform: "none",
  box: false,
  topology: false,
  normals: false,
  orthographic: false,
};

export const PERFORMANCE_PROFILES = {
  performance: {
    dpr: 1,
    shadows: false,
    antialias: false,
  },

  balanced: {
    dpr: [1, 1.5],
    shadows: true,
    antialias: true,
  },

  quality: {
    dpr: [1, 2],
    shadows: true,
    antialias: true,
  },
};

export const SUPPORTED_EXPORTS = ["glb", "obj", "stl"];

export const CAMERA_PRESETS = {
  front: [0, 0, 5],
  back: [0, 0, -5],
  left: [-5, 0, 0],
  right: [5, 0, 0],
  top: [0, 5, 0.001],
  bottom: [0, -5, 0.001],
  perspective: [4, 3, 5],
};
