
import { useState } from "react";

import { Link } from "react-router-dom";

import {
  Bot,
  Box,
  WandSparkles,
  Scan,
  ArrowUpRight,
  Info,
} from "lucide-react";

import "../styles/AIAssistant.css";

const modes = [
  {
    name: "Create",
    icon: Box,
    description:
      "Generate a new 3D asset from an image.",
    route: "/app/creation",
  },
  {
    name: "Edit",
    icon: WandSparkles,
    description:
      "Modify transforms and materials in the editor.",
    route: "/app/editor",
  },
  {
    name: "Inspect",
    icon: Scan,
    description:
      "Explore geometry and model properties.",
    route: "/app/studio",
  },
];

export default function AIAssistant() {
  const [active, setActive] = useState(0);

  const [prompt, setPrompt] = useState("");

  const mode = modes[active];

  return (
    <section className="ma-page">

      <header>
        <div className="ma-icon">
          <Bot size={25} />
        </div>

        <div>
          <h1>MorphiX AI</h1>

          <p>
            Your creative 3D workspace assistant
          </p>
        </div>
      </header>

      <div className="ma-body">

        <div className="ma-intro">

          <div className="ma-orb">
            <Bot size={44} />
          </div>

          <h2>
            What would you like to create?
          </h2>

          <p>
            Choose a workflow to get started.
          </p>

        </div>

        <div className="ma-grid">

          {modes.map((item, index) => (
            <button
              key={item.name}
              aria-pressed={active === index}
              onClick={() => setActive(index)}
            >
              <item.icon size={25} />

              <strong>{item.name}</strong>

              <span>
                {item.description}
              </span>
            </button>
          ))}

        </div>

        <Link
          className="ma-link"
          to={mode.route}
        >
          Open {mode.name} workspace
          <ArrowUpRight size={17} />
        </Link>

      </div>

      <footer>

        <label htmlFor="ma-prompt">
          Draft your request
        </label>

        <textarea
          id="ma-prompt"
          value={prompt}
          onChange={(event) =>
            setPrompt(event.target.value)
          }
          placeholder="Describe your 3D idea..."
        />

        <button disabled>
          Send — AI not connected
        </button>

        <p>
          <Info size={15} />

          AI provider and shared editor
          controller required.
          Your draft is not sent.
        </p>

      </footer>

    </section>
  );
}
