/* =========================================
   MORPHIX — VOICE INTELLIGENCE ENGINE
========================================= */

export const DEFAULT_VOICE_SETTINGS = {
  language: "en-IN",
  continuous: true,
  interimResults: true,
  voiceFeedback: true,
  wakeWordEnabled: false,
  wakeWord: "morphix",
  minConfidence: 0.55,
  cooldown: 700,
  speechRate: 1,
  speechPitch: 1,
  speechVolume: 0.8,
};

/* =========================================
   COMMAND LIBRARY
========================================= */

export const VOICE_COMMANDS = [
  {
    id: "rotate-left",
    category: "Navigation",
    command: "rotate left",
    aliases: [
      "turn left",
      "spin left",
      "move camera left",
      "rotate anticlockwise",
      "rotate counterclockwise",
    ],
    response: "Rotating left.",
    icon: "rotate-ccw",
  },

  {
    id: "rotate-right",
    category: "Navigation",
    command: "rotate right",
    aliases: [
      "turn right",
      "spin right",
      "move camera right",
      "rotate clockwise",
    ],
    response: "Rotating right.",
    icon: "rotate-cw",
  },

  {
    id: "zoom-in",
    category: "Navigation",
    command: "zoom in",
    aliases: [
      "zoom closer",
      "move closer",
      "magnify",
      "increase zoom",
      "enlarge view",
    ],
    response: "Zooming in.",
    icon: "zoom-in",
  },

  {
    id: "zoom-out",
    category: "Navigation",
    command: "zoom out",
    aliases: ["zoom away", "move back", "decrease zoom", "reduce zoom"],
    response: "Zooming out.",
    icon: "zoom-out",
  },

  {
    id: "reset-view",
    category: "Navigation",
    command: "reset view",
    aliases: [
      "reset camera",
      "reset model view",
      "default view",
      "original view",
      "center model",
      "centre model",
    ],
    response: "Resetting camera.",
    icon: "refresh-cw",
  },

  {
    id: "start-rotation",
    category: "Navigation",
    command: "start rotation",
    aliases: [
      "rotate model",
      "auto rotate",
      "start spinning",
      "spin model",
      "enable rotation",
    ],
    response: "Automatic rotation enabled.",
    icon: "play",
  },

  {
    id: "stop-rotation",
    category: "Navigation",
    command: "stop rotation",
    aliases: [
      "stop",
      "pause rotation",
      "stop spinning",
      "freeze model",
      "disable rotation",
    ],
    response: "Rotation stopped.",
    icon: "pause",
  },

  /* =======================================
     VISUALIZATION
  ======================================= */

  {
    id: "wireframe",
    category: "Visualization",
    command: "show wireframe",
    aliases: [
      "wireframe",
      "wire frame",
      "enable wireframe",
      "wireframe mode",
      "show mesh",
    ],
    response: "Wireframe mode enabled.",
    icon: "grid",
  },

  {
    id: "texture",
    category: "Visualization",
    command: "show texture",
    aliases: [
      "texture mode",
      "textured mode",
      "show materials",
      "disable wireframe",
      "normal mode",
      "restore texture",
      "disable x ray",
      "exit x ray",
    ],
    response: "Textured mode enabled.",
    icon: "layers",
  },

  {
    id: "xray",
    category: "Visualization",
    command: "enable x-ray",
    aliases: [
      "x ray",
      "xray",
      "show x ray",
      "enable xray",
      "x ray mode",
      "transparent mode",
    ],
    response: "X-ray mode enabled.",
    icon: "scan",
  },

  {
    id: "topology",
    category: "Visualization",
    command: "show topology",
    aliases: ["enable topology", "show geometry edges", "topology mode"],
    response: "Displaying model topology.",
    icon: "network",
  },

  {
    id: "normals",
    category: "Visualization",
    command: "show normals",
    aliases: [
      "enable normals",
      "surface normals",
      "show vertex normals",
      "display normals",
    ],
    response: "Displaying vertex normals.",
    icon: "move-up-right",
  },

  {
    id: "bounding-box",
    category: "Visualization",
    command: "show bounding box",
    aliases: [
      "bounding box",
      "show bounds",
      "enable bounding box",
      "model boundaries",
    ],
    response: "Displaying bounding box.",
    icon: "box",
  },

  /* =======================================
     INSPECTION
  ======================================= */

  {
    id: "inspect-model",
    category: "Inspection",
    command: "inspect model",
    aliases: [
      "inspect",
      "analyze model",
      "analyse model",
      "model information",
      "show statistics",
      "model statistics",
      "show mesh count",
    ],
    response: "Displaying model information.",
    icon: "scan-search",
  },

  {
    id: "dimensions",
    category: "Inspection",
    command: "show dimensions",
    aliases: [
      "model dimensions",
      "show model size",
      "model size",
      "show measurements",
      "show width and height",
    ],
    response: "Displaying model dimensions.",
    icon: "ruler",
  },

  /* =======================================
     EDITING
  ======================================= */

  {
    id: "undo",
    category: "Editing",
    command: "undo",
    aliases: ["undo style", "undo change", "previous style"],
    response: "Undo requested.",
    icon: "undo",
  },

  {
    id: "redo",
    category: "Editing",
    command: "redo",
    aliases: ["redo style", "redo change", "repeat change"],
    response: "Redo requested.",
    icon: "redo",
  },

  /* =======================================
     MODEL GENERATION
  ======================================= */

  {
    id: "generate-model",
    category: "Generation",
    command: "generate model",
    aliases: [
      "generate 3d model",
      "generate three d model",
      "create model",
      "create 3d model",
      "start generation",
      "reconstruct model",
    ],
    response: "Model generation requested.",
    icon: "sparkles",
  },

  /* =======================================
     EXPORT
  ======================================= */

  {
    id: "download-glb",
    category: "Export",
    command: "download glb",
    aliases: [
      "export glb",
      "save glb",
      "download g l b",
      "export g l b",
      "download model",
    ],
    response: "GLB export requested.",
    icon: "download",
  },

  {
    id: "download-obj",
    category: "Export",
    command: "download obj",
    aliases: [
      "export obj",
      "save obj",
      "download o b j",
      "export o b j",
      "export object file",
    ],
    response: "OBJ export requested.",
    icon: "download",
  },

  {
    id: "download-stl",
    category: "Export",
    command: "download stl",
    aliases: [
      "export stl",
      "save stl",
      "download s t l",
      "export s t l",
      "export for 3d printing",
    ],
    response: "STL export requested.",
    icon: "download",
  },
];

/* =========================================
   SUPPORTED RECOGNITION LANGUAGES
========================================= */

export const VOICE_LANGUAGES = [
  {
    value: "en-IN",
    label: "English — India",
  },
  {
    value: "en-US",
    label: "English — United States",
  },
  {
    value: "en-GB",
    label: "English — United Kingdom",
  },
  {
    value: "en-AU",
    label: "English — Australia",
  },
];

/* =========================================
   COMMAND NORMALIZATION
========================================= */

export function normalizeTranscript(text) {
  return String(text || "")
    .toLowerCase()
    .normalize("NFKC")
    .replace(/[-_]/g, " ")
    .replace(/[^\p{L}\p{N}\s]/gu, " ")
    .replace(/\s+/g, " ")
    .trim();
}

/* =========================================
   REMOVE POLITE PREFIXES AND SUFFIXES
========================================= */

export function cleanTranscript(text) {
  let result = normalizeTranscript(text);

  let previous;

  do {
    previous = result;

    result = result
      .replace(
        /^(hey morphix|hey morfix|morphix|morfix|please|can you|could you|would you)\s+/,
        "",
      )
      .trim();
  } while (result !== previous);

  return result.replace(/\s+(please|now|for me)$/, "").trim();
}

/* =========================================
   WAKE WORD DETECTION
========================================= */

export function extractWakeWord(transcript, wakeWord = "morphix") {
  const normalized = normalizeTranscript(transcript);

  const target = normalizeTranscript(wakeWord);

  const variants =
    target === "morphix" ? ["morphix", "morfix", "morph x"] : [target];

  for (const variant of variants) {
    for (const prefix of [
      `hey ${variant}`,
      `okay ${variant}`,
      `ok ${variant}`,
      variant,
    ]) {
      if (normalized === prefix || normalized.startsWith(prefix + " ")) {
        return {
          detected: true,

          command: normalized.slice(prefix.length).trim(),
        };
      }
    }
  }

  return {
    detected: false,
    command: normalized,
  };
}

/* =========================================
   LEVENSHTEIN DISTANCE
========================================= */

export function levenshteinDistance(a, b) {
  const first = String(a);
  const second = String(b);

  let previous = Array.from({ length: second.length + 1 }, (_, index) => index);

  for (let i = 1; i <= first.length; i++) {
    const current = [i];

    for (let j = 1; j <= second.length; j++) {
      const cost = first[i - 1] === second[j - 1] ? 0 : 1;

      current[j] = Math.min(
        current[j - 1] + 1,
        previous[j] + 1,
        previous[j - 1] + cost,
      );
    }

    previous = current;
  }

  return previous[second.length];
}

export function similarity(a, b) {
  const length = Math.max(a.length, b.length);

  if (!length) return 1;

  return 1 - levenshteinDistance(a, b) / length;
}

/* =========================================
   SEARCHABLE COMMAND INDEX
========================================= */

const COMMAND_INDEX = VOICE_COMMANDS.flatMap((item) =>
  [item.command, ...item.aliases].map((phrase) => ({
    phrase: normalizeTranscript(phrase),
    item,
  })),
);

/* =========================================
   COMMAND RESOLUTION
========================================= */

export function resolveVoiceCommand(transcript, options = {}) {
  const {
    wakeWordEnabled = false,
    wakeWord = "morphix",
    fuzzyThreshold = 0.86,
  } = options;

  const wake = extractWakeWord(transcript, wakeWord);

  if (wakeWordEnabled && !wake.detected) {
    return {
      matched: false,
      reason: "wake-word-required",
      transcript,
    };
  }

  const cleaned = cleanTranscript(wake.detected ? wake.command : transcript);

  if (!cleaned) {
    return {
      matched: false,
      reason: "empty-command",
      transcript,
    };
  }

  /* Exact command or alias */

  const exact = COMMAND_INDEX.find((entry) => entry.phrase === cleaned);

  if (exact) {
    return {
      matched: true,
      matchType: "exact",
      score: 1,
      transcript,
      normalized: cleaned,
      ...exact.item,
    };
  }

  /* Prevent fuzzy matching of ambiguous
     short commands and export requests. */

  if (
    cleaned.length < 6 ||
    /\b(download|export|save|generate|create)\b/.test(cleaned)
  ) {
    return {
      matched: false,
      reason: "unsupported-command",
      transcript,
      normalized: cleaned,
    };
  }

  /* Find best match per canonical command */

  const candidates = new Map();

  for (const entry of COMMAND_INDEX) {
    if (["Export", "Generation"].includes(entry.item.category)) {
      continue;
    }

    // Avoid fuzzy confusion between opposites.
    const directions = [
      "left",
      "right",
      "in",
      "out",
      "start",
      "stop",
      "undo",
      "redo",
    ];

    const inputWords = cleaned.split(" ");

    const phraseWords = entry.phrase.split(" ");

    const conflict = directions.some(
      (word) => inputWords.includes(word) && !phraseWords.includes(word),
    );

    if (conflict) continue;

    const score = similarity(cleaned, entry.phrase);

    const existing = candidates.get(entry.item.id);

    if (!existing || score > existing.score) {
      candidates.set(entry.item.id, {
        item: entry.item,
        score,
      });
    }
  }

  const ranked = [...candidates.values()].sort((a, b) => b.score - a.score);

  const best = ranked[0];
  const second = ranked[1];

  const unambiguous = !second || best.score - second.score >= 0.08;

  if (best && best.score >= fuzzyThreshold && unambiguous) {
    return {
      matched: true,
      matchType: "fuzzy",
      score: best.score,
      transcript,
      normalized: cleaned,
      ...best.item,
    };
  }

  return {
    matched: false,
    reason: "unsupported-command",
    transcript,
    normalized: cleaned,

    suggestions: ranked
      .slice(0, 3)
      .filter((candidate) => candidate.score >= 0.45)
      .map((candidate) => candidate.item.command),
  };
}

/* =========================================
   COMMAND CATEGORIES
========================================= */

export function getCommandCategories() {
  return [...new Set(VOICE_COMMANDS.map((item) => item.category))];
}

export function getCommandsByCategory(category) {
  if (!category || category === "All") {
    return VOICE_COMMANDS;
  }

  return VOICE_COMMANDS.filter((item) => item.category === category);
}

/* =========================================
   COMMAND SEARCH
========================================= */

export function searchCommands(query) {
  const normalized = normalizeTranscript(query);

  if (!normalized) {
    return VOICE_COMMANDS;
  }

  return VOICE_COMMANDS.filter((item) => {
    const searchable = normalizeTranscript(
      [item.command, item.category, ...item.aliases].join(" "),
    );

    return searchable.includes(normalized);
  });
}

/* =========================================
   BROWSER SPEECH SUPPORT
========================================= */

export function getSpeechRecognition() {
  if (typeof window === "undefined") {
    return null;
  }

  return window.SpeechRecognition || window.webkitSpeechRecognition || null;
}

export function isSpeechRecognitionSupported() {
  return Boolean(getSpeechRecognition());
}

export function isSpeechSynthesisSupported() {
  return (
    typeof window !== "undefined" &&
    "speechSynthesis" in window &&
    "SpeechSynthesisUtterance" in window
  );
}

/* =========================================
   VOICE RESPONSE ENGINE
========================================= */

export function speakResponse(text, settings = {}, callbacks = {}) {
  if (!text || !isSpeechSynthesisSupported()) {
    return null;
  }

  const config = {
    ...DEFAULT_VOICE_SETTINGS,
    ...settings,
  };

  if (!config.voiceFeedback) {
    return null;
  }

  window.speechSynthesis.cancel();

  const utterance = new SpeechSynthesisUtterance(text);

  utterance.lang = config.language;
  utterance.rate = config.speechRate;
  utterance.pitch = config.speechPitch;
  utterance.volume = config.speechVolume;

  const voices = window.speechSynthesis.getVoices();

  const preferredVoice =
    voices.find((voice) => voice.lang === config.language) ||
    voices.find((voice) => voice.lang.startsWith("en"));

  if (preferredVoice) {
    utterance.voice = preferredVoice;
  }

  utterance.onstart = () => callbacks.onStart?.();

  utterance.onend = () => callbacks.onEnd?.();

  utterance.onerror = (error) => callbacks.onError?.(error);

  window.speechSynthesis.speak(utterance);

  return utterance;
}

export function stopSpeaking() {
  if (isSpeechSynthesisSupported()) {
    window.speechSynthesis.cancel();
  }
}

/* =========================================
   SPEECH RECOGNITION ERROR MESSAGES
========================================= */

export const VOICE_ERRORS = {
  "not-allowed": "Microphone permission denied.",

  "service-not-allowed": "Speech recognition service is blocked.",

  "audio-capture": "No available microphone was detected.",

  "no-speech": "No speech detected. Please try again.",

  network: "Speech recognition network error.",

  aborted: "Speech recognition was interrupted.",

  "language-not-supported": "The selected language is not supported.",

  "bad-grammar": "Speech recognition configuration error.",
};

export function getVoiceError(error) {
  return VOICE_ERRORS[error] || `Speech recognition error: ${error}`;
}
