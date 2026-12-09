import { useState } from "react";
import {
  History, Undo2, Redo2, RotateCcw,
  Layers3, Clock3, GitBranch, ShieldCheck,
  ArrowLeftRight, Box, Sparkles
} from "lucide-react";
import Frame from "../components/modules/ModuleFrame";
import "../styles/PersonalWorkspace.css";

const tools = [
  { name: "Undo", icon: Undo2, desc: "Return to an earlier scene action." },
  { name: "Redo", icon: Redo2, desc: "Reapply a previous scene action." },
  { name: "Restore", icon: RotateCcw, desc: "Recover a saved scene version." },
  { name: "Before / After", icon: ArrowLeftRight, desc: "Compare changes between versions." }
];

export default function SceneHistory() {
  const [active, setActive] = useState("Undo");
  const selected = tools.find(item => item.name === active);
  const ActiveIcon = selected.icon;

  return (
    <Frame title="Scene History" description="Explore the evolution of your creations">
      <div className="mxpw-page">
        <section className="mxpw-hero">
          <div className="mxpw-hero-copy">
            <span className="mxpw-kicker">
              <History size={15}/> VERSION WORKSPACE
            </span>
            <h1>Every creation.<br/><em>Every evolution.</em></h1>
            <p>Explore your creative journey, review scene changes and manage previous versions from a dedicated workspace.</p>
            <span className="mxpw-status">
              <span/> Awaiting history connection
            </span>
          </div>
          <div className="mxpw-art" aria-hidden="true">
            <div className="mxpw-ring ring-one"/>
            <div className="mxpw-ring ring-two"/>
            <div className="mxpw-ring ring-three"/>
            <History size={78} strokeWidth={0.9}/>
          </div>
        </section>

        <div className="mxpw-metrics">
          {[
            [Layers3, "Scene versions", "—"],
            [Clock3, "Recent activity", "—"],
            [GitBranch, "Revision history", "Pending"],
            [ShieldCheck, "Recovery service", "Pending"]
          ].map(([Icon, label, value]) => (
            <article className="mxpw-metric" key={label}>
              <Icon size={21}/>
              <strong>{value}</strong>
              <span>{label}</span>
            </article>
          ))}
        </div>

        <div className="mxpw-section-title">
          <div>
            <span className="mxpw-kicker">VERSION CONTROL</span>
            <h2>History operations</h2>
          </div>
        </div>

        <div className="mxpw-tool-grid">
          {tools.map(({name, icon: Icon, desc}) => (
            <button
              key={name}
              className={"mxpw-tool " + (active === name ? "selected" : "")}
              aria-pressed={active === name}
              onClick={() => setActive(name)}
            >
              <span className="mxpw-icon"><Icon size={22}/></span>
              <strong>{name}</strong>
              <small>{desc}</small>
            </button>
          ))}
        </div>

        <div className="mxpw-split">
          <section className="mxpw-panel">
            <div className="mxpw-panel-heading">
              <History size={20}/>
              <h2>Version timeline</h2>
            </div>
            <div className="mxpw-empty">
              <div className="mxpw-empty-icon"><Box size={36}/></div>
              <h3>History unavailable</h3>
              <p>Saved scene versions will appear here once shared history is connected.</p>
            </div>
          </section>

          <section className="mxpw-panel">
            <div className="mxpw-panel-heading">
              <ActiveIcon size={20}/>
              <h2>{active}</h2>
            </div>
            <div className="mxpw-empty">
              <div className="mxpw-empty-icon"><ActiveIcon size={36}/></div>
              <h3>{active} workspace</h3>
              <p>{selected.desc}</p>
              <span className="mxpw-status">Integration pending</span>
            </div>
          </section>
        </div>

        <div className="mxpw-note">
          <Sparkles size={19}/>
          <span>Scene history controls will become available when the shared history service is integrated.</span>
        </div>
      </div>
    </Frame>
  );
}
