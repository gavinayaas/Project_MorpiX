import { useState, useEffect, useRef, useCallback } from "react";

import {
  DEFAULT_VOICE_SETTINGS,
  getSpeechRecognition,
  isSpeechRecognitionSupported,
  resolveVoiceCommand,
  speakResponse,
  stopSpeaking,
  getVoiceError,
} from "./voiceCommands";

const MAX_HISTORY = 30;

const FATAL_ERRORS = new Set([
  "not-allowed",
  "service-not-allowed",
  "audio-capture",
  "language-not-supported",
  "bad-grammar",
]);

export function useVoiceRecognition(enabled, onCommand, customSettings = {}) {
  const recognitionRef = useRef(null);
  const callbackRef = useRef(onCommand);
  const restartRef = useRef(null);
  const sessionRef = useRef(null);
  const speakingRef = useRef(false);

  const settingsRef = useRef({
    ...DEFAULT_VOICE_SETTINGS,
    ...customSettings,
  });

  const [supported] = useState(isSpeechRecognitionSupported);

  const [status, setStatus] = useState("idle");

  const [listening, setListening] = useState(false);

  const [speaking, setSpeaking] = useState(false);

  const [transcript, setTranscript] = useState("");

  const [interimTranscript, setInterimTranscript] = useState("");

  const [lastCommand, setLastCommand] = useState(null);

  const [confidence, setConfidence] = useState(0);

  const [history, setHistory] = useState([]);

  const [error, setError] = useState("");

  const [suggestions, setSuggestions] = useState([]);

  const [speechDetected, setSpeechDetected] = useState(false);

  const [audioActive, setAudioActive] = useState(false);

  const [commandCount, setCommandCount] = useState(0);

  const [failedCount, setFailedCount] = useState(0);

  const [latency, setLatency] = useState(0);

  const [retryKey, setRetryKey] = useState(0);

  const lastExecutionRef = useRef({
    command: "",
    timestamp: -Infinity,
  });

  const language = customSettings.language || DEFAULT_VOICE_SETTINGS.language;

  const continuous =
    customSettings.continuous ?? DEFAULT_VOICE_SETTINGS.continuous;

  const interimResults =
    customSettings.interimResults ?? DEFAULT_VOICE_SETTINGS.interimResults;

  /* =========================================
     KEEP CALLBACKS AND SETTINGS CURRENT
  ========================================= */

  useEffect(() => {
    callbackRef.current = onCommand;
  }, [onCommand]);

  useEffect(() => {
    settingsRef.current = {
      ...DEFAULT_VOICE_SETTINGS,
      ...customSettings,
    };
  }, [customSettings]);

  /* =========================================
     COMMAND HISTORY
  ========================================= */

  const addHistory = useCallback((entry) => {
    const item = {
      id: globalThis.crypto?.randomUUID?.() || `${Date.now()}-${Math.random()}`,

      timestamp: new Date().toISOString(),

      ...entry,
    };

    setHistory((previous) => [item, ...previous].slice(0, MAX_HISTORY));

    return item;
  }, []);

  const clearHistory = useCallback(() => {
    setHistory([]);
    setCommandCount(0);
    setFailedCount(0);
  }, []);

  const clearTranscript = useCallback(() => {
    setTranscript("");
    setInterimTranscript("");
    setSuggestions([]);
    setLastCommand(null);
    setConfidence(0);
    setError("");
  }, []);

  /* =========================================
     VOICE FEEDBACK
  ========================================= */

  const playFeedback = useCallback((message) => {
    const session = sessionRef.current;

    if (!session?.active || !settingsRef.current.voiceFeedback) {
      return;
    }

    speakingRef.current = true;

    setSpeaking(true);
    setStatus("speaking");

    try {
      recognitionRef.current?.abort();
    } catch {
      // Recognition may already be stopped.
    }

    let finished = false;

    function finish() {
      if (finished) return;

      finished = true;

      if (!session.active) return;

      speakingRef.current = false;

      setSpeaking(false);

      setStatus("ready");

      session.scheduleRestart?.(250);
    }

    try {
      const utterance = speakResponse(message, settingsRef.current, {
        onStart: () => {
          if (!session.active) return;

          setSpeaking(true);
          setStatus("speaking");
        },

        onEnd: finish,

        onError: finish,
      });

      if (!utterance) {
        finish();
      }
    } catch {
      finish();
    }
  }, []);

  /* =========================================
     COMMAND EXECUTION
  ========================================= */

  const executeCommand = useCallback(
    async (text, recognitionConfidence = null, source = "voice") => {
      const startTime = performance.now();

      const config = settingsRef.current;

      const rawText = String(text || "").trim();

      if (!rawText) return false;

      setTranscript(rawText);
      setInterimTranscript("");
      setSuggestions([]);
      setError("");

      const hasConfidence =
        typeof recognitionConfidence === "number" &&
        Number.isFinite(recognitionConfidence) &&
        recognitionConfidence > 0;

      setConfidence(hasConfidence ? recognitionConfidence : 0);

      if (
        source === "voice" &&
        hasConfidence &&
        recognitionConfidence < config.minConfidence
      ) {
        setError("Speech confidence is too low. Please repeat.");

        setFailedCount((previous) => previous + 1);

        addHistory({
          transcript: rawText,
          command: null,
          success: false,
          source,
          confidence: recognitionConfidence,
          reason: "low-confidence",
        });

        return false;
      }

      const result = resolveVoiceCommand(rawText, {
        wakeWordEnabled: source === "voice" && config.wakeWordEnabled,

        wakeWord: config.wakeWord,
        fuzzyThreshold: 0.86,
      });

      if (!result.matched) {
        if (
          result.reason === "wake-word-required" ||
          result.reason === "empty-command"
        ) {
          return false;
        }

        setSuggestions(result.suggestions || []);

        setError("Command not recognized. Try a supported command.");

        setFailedCount((previous) => previous + 1);

        addHistory({
          transcript: rawText,
          command: null,
          success: false,
          source,
          confidence: recognitionConfidence,
          reason: result.reason,
        });

        return false;
      }

      /* Prevent duplicate execution */

      const now = performance.now();

      const previous = lastExecutionRef.current;

      if (
        previous.command === result.command &&
        now - previous.timestamp < config.cooldown
      ) {
        return false;
      }

      lastExecutionRef.current = {
        command: result.command,
        timestamp: now,
      };

      setStatus("processing");

      try {
        if (typeof callbackRef.current !== "function") {
          throw new Error("Voice command handler is unavailable.");
        }

        const executionResult = await callbackRef.current(result.command, {
          id: result.id,
          category: result.category,
          transcript: rawText,
          source,
          matchType: result.matchType,
          matchScore: result.score,
          confidence: recognitionConfidence,
        });

        if (executionResult === false) {
          throw new Error("The command could not be executed.");
        }

        const elapsed = Math.round(performance.now() - startTime);

        setLatency(elapsed);

        const entry = addHistory({
          transcript: rawText,
          command: result.command,
          commandId: result.id,
          category: result.category,
          success: true,
          source,
          confidence: recognitionConfidence,
          matchType: result.matchType,
          matchScore: result.score,
          latency: elapsed,
        });

        setLastCommand({
          ...result,
          historyId: entry.id,
          latency: elapsed,
        });

        setCommandCount((previous) => previous + 1);

        setStatus(sessionRef.current?.active ? "listening" : "idle");

        if (source === "voice" && config.voiceFeedback) {
          playFeedback(result.response);
        }

        return true;
      } catch (err) {
        setError(err.message || "Unable to execute voice command.");

        setFailedCount((previous) => previous + 1);

        addHistory({
          transcript: rawText,
          command: result.command,
          success: false,
          source,
          confidence: recognitionConfidence,
          reason: "execution-error",
        });

        setStatus(sessionRef.current?.active ? "listening" : "idle");

        return false;
      }
    },
    [addHistory, playFeedback],
  );

  const runManualCommand = useCallback(
    (command) => {
      return executeCommand(command, null, "manual");
    },
    [executeCommand],
  );

  /* =========================================
     SPEECH RECOGNITION LIFECYCLE
  ========================================= */

  useEffect(() => {
    if (!enabled) {
      setStatus("idle");
      setListening(false);
      setSpeaking(false);
      setSpeechDetected(false);
      setAudioActive(false);
      setInterimTranscript("");
      setError("");

      speakingRef.current = false;

      return;
    }

    const SpeechRecognition = getSpeechRecognition();

    if (!SpeechRecognition) {
      setStatus("unsupported");

      setError(
        "Speech recognition is unavailable in this browser. Try Chrome or Edge.",
      );

      return;
    }

    const recognition = new SpeechRecognition();

    recognition.lang = language;

    recognition.continuous = continuous;

    recognition.interimResults = interimResults;

    recognition.maxAlternatives = 3;

    recognitionRef.current = recognition;

    const session = {
      active: true,
      running: false,
      starting: false,
      fatal: false,
      retries: 0,
      scheduleRestart: null,
    };

    sessionRef.current = session;

    setError("");
    setStatus("starting");

    function clearRestart() {
      if (restartRef.current !== null) {
        clearTimeout(restartRef.current);

        restartRef.current = null;
      }
    }

    function startRecognition() {
      if (
        !session.active ||
        session.fatal ||
        session.running ||
        session.starting ||
        speakingRef.current
      ) {
        return;
      }

      try {
        session.starting = true;

        setStatus("starting");

        recognition.start();
      } catch (err) {
        session.starting = false;

        if (err.name === "InvalidStateError") {
          scheduleRestart(500);

          return;
        }

        session.fatal = true;

        setStatus("error");

        setError(err.message || "Unable to start microphone.");
      }
    }

    function scheduleRestart(delay = 350) {
      clearRestart();

      if (!session.active || session.fatal || speakingRef.current) {
        return;
      }

      restartRef.current = setTimeout(() => {
        restartRef.current = null;

        startRecognition();
      }, delay);
    }

    session.scheduleRestart = scheduleRestart;

    /* =====================================
       RECOGNITION EVENTS
    ===================================== */

    recognition.onstart = () => {
      if (!session.active) return;

      session.starting = false;
      session.running = true;

      setListening(true);
      setError("");
      setStatus("listening");
    };

    recognition.onaudiostart = () => {
      if (!session.active) return;

      setAudioActive(true);
    };

    recognition.onaudioend = () => {
      if (!session.active) return;

      setAudioActive(false);
    };

    recognition.onspeechstart = () => {
      if (!session.active) return;

      setSpeechDetected(true);
      setStatus("recognizing");
    };

    recognition.onspeechend = () => {
      if (!session.active) return;

      setSpeechDetected(false);

      if (!speakingRef.current) {
        setStatus("processing");
      }
    };

    recognition.onresult = (event) => {
      if (!session.active || speakingRef.current) {
        return;
      }

      session.retries = 0;

      let interim = "";

      const finalResults = [];

      for (
        let index = event.resultIndex;
        index < event.results.length;
        index++
      ) {
        const result = event.results[index];

        const primary = result[0];

        if (!primary) continue;

        if (!result.isFinal) {
          interim += primary.transcript + " ";

          continue;
        }

        let selected = primary;

        // Prefer a recognized alternative
        // when the primary transcript is unknown.

        const options = {
          wakeWordEnabled: settingsRef.current.wakeWordEnabled,

          wakeWord: settingsRef.current.wakeWord,
        };

        const primaryMatch = resolveVoiceCommand(primary.transcript, options);

        if (!primaryMatch.matched) {
          for (
            let alternative = 1;
            alternative < result.length;
            alternative++
          ) {
            const candidate = result[alternative];

            const match = resolveVoiceCommand(candidate.transcript, options);

            if (match.matched) {
              selected = candidate;
              break;
            }
          }
        }

        finalResults.push({
          text: selected.transcript,
          confidence: selected.confidence,
        });
      }

      setInterimTranscript(interim.trim());

      // Execute one final command at a time.
      // Avoid overlapping voice feedback.

      if (finalResults.length) {
        const latest = finalResults[finalResults.length - 1];

        executeCommand(latest.text, latest.confidence, "voice");
      }
    };

    recognition.onnomatch = () => {
      if (!session.active) return;

      setError("No matching speech result. Please repeat.");

      setStatus("listening");
    };

    recognition.onerror = (event) => {
      if (!session.active) return;

      session.starting = false;

      const code = event.error;

      if (code === "aborted" && speakingRef.current) {
        return;
      }

      if (code === "no-speech") {
        setSpeechDetected(false);
        setStatus("waiting");

        return;
      }

      if (code === "aborted") {
        return;
      }

      setError(getVoiceError(code));

      if (FATAL_ERRORS.has(code)) {
        session.fatal = true;

        clearRestart();

        setListening(false);
        setStatus("error");

        return;
      }

      session.retries++;

      if (session.retries >= 4) {
        session.fatal = true;

        setListening(false);
        setStatus("error");
      } else {
        setStatus("reconnecting");
      }
    };

    recognition.onend = () => {
      if (!session.active) return;

      session.running = false;
      session.starting = false;

      setListening(false);
      setSpeechDetected(false);
      setAudioActive(false);

      if (session.fatal || speakingRef.current) {
        return;
      }

      if (!continuous) {
        setStatus("ready");

        return;
      }

      setStatus("reconnecting");

      const delay = Math.min(400 * Math.pow(2, session.retries), 5000);

      scheduleRestart(delay);
    };

    startRecognition();

    /* =====================================
       RESOURCE CLEANUP
    ===================================== */

    return () => {
      session.active = false;

      clearRestart();

      recognition.onstart = null;
      recognition.onend = null;
      recognition.onresult = null;
      recognition.onerror = null;
      recognition.onnomatch = null;
      recognition.onaudiostart = null;
      recognition.onaudioend = null;
      recognition.onspeechstart = null;
      recognition.onspeechend = null;

      try {
        recognition.abort();
      } catch {
        // Recognition already closed.
      }

      stopSpeaking();

      speakingRef.current = false;

      if (recognitionRef.current === recognition) {
        recognitionRef.current = null;
      }

      if (sessionRef.current === session) {
        sessionRef.current = null;
      }
    };
  }, [enabled, language, continuous, interimResults, retryKey, executeCommand]);

  /* =========================================
     MANUAL CONTROLS
  ========================================= */

  const retry = useCallback(() => {
    setError("");

    setRetryKey((previous) => previous + 1);
  }, []);

  const cancelSpeech = useCallback(() => {
    stopSpeaking();

    speakingRef.current = false;

    setSpeaking(false);

    const session = sessionRef.current;

    if (session?.active) {
      setStatus("ready");

      session.scheduleRestart?.(250);
    }
  }, []);

  const exportHistory = useCallback(() => {
    const data = JSON.stringify(
      {
        application: "MorphiX",
        module: "Voice Intelligence",
        exportedAt: new Date().toISOString(),
        totalCommands: commandCount,
        failedCommands: failedCount,
        history,
      },
      null,
      2,
    );

    const blob = new Blob([data], {
      type: "application/json",
    });

    const url = URL.createObjectURL(blob);

    const link = document.createElement("a");

    link.href = url;

    link.download = "morphix-voice-history.json";

    document.body.appendChild(link);

    link.click();

    link.remove();

    setTimeout(() => {
      URL.revokeObjectURL(url);
    }, 1000);
  }, [history, commandCount, failedCount]);

  /* =========================================
     DERIVED STATISTICS
  ========================================= */

  const totalAttempts = commandCount + failedCount;

  const successRate =
    totalAttempts > 0 ? Math.round((commandCount / totalAttempts) * 100) : 0;

  return {
    supported,
    status,

    listening,
    speaking,
    speechDetected,
    audioActive,

    transcript,
    interimTranscript,

    lastCommand,
    confidence,
    suggestions,

    history,
    error,

    commandCount,
    failedCount,
    totalAttempts,
    successRate,
    latency,

    isListening: listening,
    isSpeaking: speaking,

    isProcessing: status === "processing",

    isRecognizing: status === "recognizing",

    isLoading: status === "starting" || status === "reconnecting",

    isActive:
      enabled && supported && status !== "error" && status !== "unsupported",

    runManualCommand,
    clearHistory,
    clearTranscript,
    exportHistory,
    cancelSpeech,
    retry,
  };
}

export default useVoiceRecognition;
