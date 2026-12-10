import {
  Sparkles,
  Zap,
  Box,
  Layers,
  Check,
  Cpu,
} from "lucide-react";

import "../styles/GenerationModes.css";

const engines = [
  {
    id: "auto",
    name: "Automatic",
    description: "Intelligent engine selection",
    icon: Sparkles,
    detail: "Adaptive reconstruction",
    info: "Detects objects and selects a suitable engine.",
  },
  {
    id: "fast",
    name: "Fast",
    description: "Quick single-object reconstruction",
    icon: Zap,
    detail: "Stable Fast 3D",
    info: "Recommended for simple individual objects.",
  },
  {
    id: "quality",
    name: "High Quality",
    description: "Detailed geometry and materials",
    icon: Box,
    detail: "Hunyuan3D 2.1",
    info: "Requires a configured GPU endpoint.",
  },
  {
    id: "scene",
    name: "Full Scene",
    description: "Multiple-object reconstruction",
    icon: Layers,
    detail: "SAM + TripoSR",
    info: "Separates objects and reconstructs a combined scene. Processing may take longer.",
  },
];

export default function GenerationModes({
  value = "fast",
  onChange,
  disabled = false,
}) {
  const selected =
    engines.find((engine) => engine.id === value) ||
    engines[1];

  return (
    <section className="mxgm">
      <div className="mxgm-heading">
        <div className="mxgm-heading-icon">
          <Cpu size={22} />
        </div>

        <div>
          <span>INTELLIGENT RECONSTRUCTION</span>
          <h3>Generation engine</h3>
        </div>
      </div>

      <div
        className="mxgm-grid"
        role="group"
        aria-label="Generation engine"
      >
        {engines.map((engine) => {
          const Icon = engine.icon;
          const active = value === engine.id;

          return (
            <button
              key={engine.id}
              type="button"
              disabled={disabled}
              aria-pressed={active}
              className={
                "mxgm-option " +
                (active ? "active" : "")
              }
              onClick={() => onChange(engine.id)}
            >
              <div className="mxgm-top">
                <span className="mxgm-icon">
                  <Icon size={22} strokeWidth={1.5} />
                </span>

                <span className="mxgm-radio">
                  {active && <Check size={12} />}
                </span>
              </div>

              <strong>{engine.name}</strong>

              <p>{engine.description}</p>

              <small>{engine.detail}</small>
            </button>
          );
        })}
      </div>

      <div className="mxgm-info">
        <Sparkles size={16} />
        <span>{selected.info}</span>
      </div>
    </section>
  );
}
