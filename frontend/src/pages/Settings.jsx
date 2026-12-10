import { useState } from "react";
import {
  Settings2, Globe2, Palette, Monitor,
  ShieldCheck, Check, Sparkles, Languages,
  Database, Info, SlidersHorizontal
} from "lucide-react";
import Frame from "../components/modules/ModuleFrame";
import "../styles/PersonalWorkspace.css";

export default function Settings() {
  const [lang, setLang] = useState(
    () => localStorage.getItem("mx-language") || "en"
  );
  const [saved, setSaved] = useState(false);

  function updateLanguage(value) {
    localStorage.setItem("mx-language", value);
    setLang(value);
    setSaved(true);
  }

  return (
    <Frame title="Settings" description="Personalize your creative workspace">
      <div className="mxpw-page">
        <section className="mxpw-hero">
          <div className="mxpw-hero-copy">
            <span className="mxpw-kicker">
              <SlidersHorizontal size={15}/> WORKSPACE PREFERENCES
            </span>
            <h1>Designed for you.<br/><em>Defined by you.</em></h1>
            <p>Manage your workspace preferences and personalize your MorphiX creative experience.</p>
            <span className="mxpw-status">
              <span/> Local preferences available
            </span>
          </div>
          <div className="mxpw-art" aria-hidden="true">
            <div className="mxpw-ring ring-one"/>
            <div className="mxpw-ring ring-two"/>
            <div className="mxpw-ring ring-three"/>
            <Settings2 size={84} strokeWidth={0.9}/>
          </div>
        </section>

        <div className="mxpw-section-title">
          <div>
            <span className="mxpw-kicker">PERSONALIZATION</span>
            <h2>Workspace configuration</h2>
          </div>
        </div>

        <div className="mxpw-settings-grid">
          <section className="mxpw-panel">
            <div className="mxpw-panel-heading">
              <Globe2 size={22}/>
              <h2>Language & region</h2>
            </div>
            <p className="mxpw-description">
              Choose your preferred application language.
            </p>

            <label className="mxpw-field">
              <span><Languages size={17}/> Preferred language</span>
              <select
                value={lang}
                onChange={e => updateLanguage(e.target.value)}
              >
                <option value="en">English</option>
                <option value="ta">தமிழ் — Tamil</option>
              </select>
            </label>

            <div className="mxpw-note" role="status">
              {saved ? <Check size={18}/> : <Info size={18}/>}
              <span>{saved
                ? "Language preference saved locally."
                : "Your preference is stored on this device."}
              </span>
            </div>
            <p className="mxpw-description">
              Full application translation requires integration.
            </p>
          </section>

          <section className="mxpw-panel">
            <div className="mxpw-panel-heading">
              <Palette size={22}/>
              <h2>Appearance</h2>
            </div>
            <p className="mxpw-description">
              Current MorphiX workspace appearance.
            </p>
            <div className="mxpw-theme-preview">
              <div className="mxpw-theme-glow"/>
              <BoxPreview/>
              <span>MORPHIX</span>
            </div>
            <div className="mxpw-setting-row">
              <div>
                <strong>Obsidian Gold</strong>
                <small>Cinematic workspace theme</small>
              </div>
              <span className="mxpw-status"><Check size={14}/> Current</span>
            </div>
          </section>

          <section className="mxpw-panel">
            <div className="mxpw-panel-heading">
              <Monitor size={22}/>
              <h2>Workspace environment</h2>
            </div>
            <div className="mxpw-setting-row">
              <div>
                <strong>Interface</strong>
                <small>MorphiX creative workspace</small>
              </div>
              <Sparkles size={20}/>
            </div>
            <div className="mxpw-setting-row">
              <div>
                <strong>Advanced preferences</strong>
                <small>Additional controls require integration</small>
              </div>
            </div>
          </section>

          <section className="mxpw-panel">
            <div className="mxpw-panel-heading">
              <ShieldCheck size={22}/>
              <h2>Preference storage</h2>
            </div>
            <div className="mxpw-setting-row">
              <div>
                <strong>Local storage</strong>
                <small>Language preference on this browser</small>
              </div>
              <Database size={20}/>
            </div>
            <div className="mxpw-setting-row">
              <div>
                <strong>Account synchronization</strong>
                <small>Not connected on this page</small>
              </div>
            </div>
          </section>
        </div>
      </div>
    </Frame>
  );
}

function BoxPreview() {
  return (
    <svg width="78" height="78" viewBox="0 0 100 100" fill="none" aria-hidden="true">
      <path d="M50 8L88 29V71L50 92L12 71V29L50 8Z"
        stroke="currentColor" strokeWidth="1.5"/>
      <path d="M12 29L50 50L88 29M50 50V92M50 8V50"
        stroke="currentColor" strokeWidth="1.5"/>
    </svg>
  );
}
