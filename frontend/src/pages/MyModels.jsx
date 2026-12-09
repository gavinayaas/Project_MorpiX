import { useState } from "react";
import {
  Box, Layers3, Sparkles, FolderOpen,
  Search, Grid2X2, List, Upload,
  Bookmark, ArrowUpRight, Package
} from "lucide-react";
import Frame from "../components/modules/ModuleFrame";
import "../styles/PersonalWorkspace.css";

const categories = [
  { name: "Generated", icon: Sparkles, desc: "AI-generated creations" },
  { name: "Imported", icon: Upload, desc: "Imported 3D assets" },
  { name: "Saved", icon: Bookmark, desc: "Your saved creations" }
];

export default function MyModels() {
  const [active, setActive] = useState("Generated");
  const [search, setSearch] = useState("");
  const [view, setView] = useState("grid");
  const selected = categories.find(item => item.name === active);
  const ActiveIcon = selected.icon;

  return (
    <Frame title="My Models" description="Your personal collection of 3D creations">
      <div className="mxpw-page">
        <section className="mxpw-hero">
          <div className="mxpw-hero-copy">
            <span className="mxpw-kicker">
              <Package size={15}/> PERSONAL COLLECTION
            </span>
            <h1>Your imagination.<br/><em>Your collection.</em></h1>
            <p>A dedicated space for generated models, imported assets and saved creations. Keep your creative projects organized in one place.</p>
            <span className="mxpw-status">
              <span/> Awaiting collection connection
            </span>
          </div>
          <div className="mxpw-art" aria-hidden="true">
            <div className="mxpw-ring ring-one"/>
            <div className="mxpw-ring ring-two"/>
            <div className="mxpw-ring ring-three"/>
            <Box size={90} strokeWidth={0.8}/>
          </div>
        </section>

        <div className="mxpw-tool-grid three">
          {categories.map(({name, icon: Icon, desc}) => (
            <button
              key={name}
              className={"mxpw-tool " + (active === name ? "selected" : "")}
              aria-pressed={active === name}
              onClick={() => setActive(name)}
            >
              <span className="mxpw-icon"><Icon size={23}/></span>
              <strong>{name}</strong>
              <small>{desc}</small>
              <ArrowUpRight className="mxpw-tool-arrow" size={17}/>
            </button>
          ))}
        </div>

        <div className="mxpw-section-title">
          <div>
            <span className="mxpw-kicker">ASSET LIBRARY</span>
            <h2>{active} models</h2>
          </div>
          <span className="mxpw-status">Collection unavailable</span>
        </div>

        <section className="mxpw-panel">
          <div className="mxpw-toolbar">
            <label className="mxpw-search">
              <Search size={19}/>
              <input
                value={search}
                onChange={e => setSearch(e.target.value)}
                placeholder="Search your models..."
                aria-label="Search models"
                disabled
              />
            </label>
            <div className="mxpw-view-switch">
              <button
                aria-label="Grid view"
                aria-pressed={view === "grid"}
                onClick={() => setView("grid")}
              ><Grid2X2 size={18}/></button>
              <button
                aria-label="List view"
                aria-pressed={view === "list"}
                onClick={() => setView("list")}
              ><List size={20}/></button>
            </div>
          </div>

          <div className={"mxpw-empty collection " + view}>
            <div className="mxpw-empty-icon"><ActiveIcon size={44}/></div>
            <h3>{active} collection</h3>
            <p>{selected.desc} will appear here when persistent model storage is connected.</p>
            <span className="mxpw-status">
              <FolderOpen size={15}/> Collection API pending
            </span>
          </div>
        </section>

        <div className="mxpw-note">
          <Layers3 size={19}/>
          <span>Model search and collection management require the persistent model listing API.</span>
        </div>
      </div>
    </Frame>
  );
}
