 
import { useState, useEffect, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { getActiveModel } from "../services/activeModel";
import {
  History, Layers3, Clock3, GitBranch, ShieldCheck,
  Box, RefreshCw, AlertCircle, CheckCircle2
} from "lucide-react";

import Frame from "../components/modules/ModuleFrame";
import { getToken } from "../services/auth";
import "../styles/PersonalWorkspace.css";

const API_URL = "/api/scene-history/";

export default function SceneHistory() {
  const navigate = useNavigate();
  const [versions, setVersions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [connected, setConnected] = useState(false);

  const loadHistory = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const token = getToken();

      if (!token) {
        throw new Error("Please log in to view your scene history.");
      }

      const response = await fetch(API_URL, {
        method: "GET",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.detail || "Unable to load scene history."
        );
      }

      setVersions(data.versions || []);
      setConnected(true);
    } catch (err) {
      setConnected(false);
      setError(err.message || "Something went wrong.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadHistory();
  }, [loadHistory]);

  const formatDate = (date) => {
    if (!date) return "Unknown date";

    return new Date(date).toLocaleString();
  };

  return (
    <Frame
      title="Scene History"
      description="Explore the evolution of your creations"
    >
      <div className="mxpw-page">
        <section className="mxpw-hero">
          <div className="mxpw-hero-copy">
            <span className="mxpw-kicker">
              <History size={15} /> VERSION WORKSPACE
            </span>

            <h1>
              Every creation.<br />
              <em>Every evolution.</em>
            </h1>

            <p>
              Your saved scene versions are securely retrieved
              from your MorphiX account.
            </p>

            <span className="mxpw-status">
              <span />
              {connected
                ? "Connected to cloud history"
                : "Connecting to history"}
            </span>
          </div>

          <div className="mxpw-art" aria-hidden="true">
            <div className="mxpw-ring ring-one" />
            <div className="mxpw-ring ring-two" />
            <div className="mxpw-ring ring-three" />
            <History size={78} strokeWidth={0.9} />
          </div>
        </section>

        <div className="mxpw-metrics">
          {[
            [Layers3, "Scene versions", versions.length],
            [
              Clock3,
              "Latest activity",
              versions.length
                ? formatDate(versions[0].created_at)
                : "—",
            ],
            [GitBranch, "Revision history", connected ? "Connected" : "Pending"],
            [ShieldCheck, "Cloud storage", connected ? "Active" : "Pending"],
          ].map(([Icon, label, value]) => (
            <article className="mxpw-metric" key={label}>
              <Icon size={21} />
              <strong>{value}</strong>
              <span>{label}</span>
            </article>
          ))}
        </div>

        <div className="mxpw-section-title">
          <div>
            <span className="mxpw-kicker">YOUR SAVED WORK</span>
            <h2>Version timeline</h2>
          </div>

          <button
            type="button"
            onClick={loadHistory}
            disabled={loading}
            className="mxpw-tool"
          >
            <RefreshCw size={16} />
            {loading ? "Refreshing..." : "Refresh"}
          </button>
        </div>

        {error && (
          <div className="mxpw-panel" role="alert">
            <AlertCircle size={20} />
            <p>{error}</p>
          </div>
        )}

        {loading ? (
          <div className="mxpw-panel mxpw-empty">
            <RefreshCw size={30} />
            <h3>Loading your scene history...</h3>
            <p>Connecting to your account.</p>
          </div>
        ) : !error && versions.length === 0 ? (
          <div className="mxpw-panel mxpw-empty">
            <Box size={36} />
            <h3>No saved versions yet</h3>
            <p>
              Your future scene checkpoints will appear here.
            </p>
          </div>
        ) : (
          <div className="mxpw-split">
            {versions.map((version) => (
              <article
                className="mxpw-panel"
                key={version.id}
              >
                <div className="mxpw-panel-heading">
                  <History size={20} />
                  <h2>{version.name}</h2>
                </div>

                <p>{version.description || "No description"}</p>

                <p>
                  <strong>Project:</strong> {version.project_id}
                </p>

                <p>
                  <strong>Asset:</strong> {version.asset_id}
                </p>

                <p>
                  <strong>Type:</strong> {version.version_type}
                </p>

                <p>
                  <strong>Author:</strong> {version.author || "Designer"}
                </p>

                <p>
                  <strong>Saved:</strong> {formatDate(version.created_at)}
                </p>

                <span className="mxpw-status">
                  <CheckCircle2 size={14} />
                  Saved to Neon
                </span>

<button
  type="button"
  className="mxpw-tool"
  onClick={() => {
    const savedModel =
      version.asset_id && !version.asset_id.startsWith("blob:")
        ? version.asset_id
        : getActiveModel();

    if (!savedModel) {
      setError(
        "Original model URL is unavailable. This version cannot be reopened."
      );
      return;
    }

    navigate(
      `/app/editor?model=${encodeURIComponent(savedModel)}&restoreVersion=${encodeURIComponent(version.id)}`
    );
  }}
>
  Restore Version
</button>

              </article>
            ))}
          </div>
        )}

        <div className="mxpw-note">
          <ShieldCheck size={19} />
          <span>
            Your scene history is associated with your logged-in
            account and stored in the cloud database.
          </span>
        </div>
      </div>
    </Frame>
  );
}
