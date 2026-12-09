import { useSearchParams } from "react-router-dom";
import {
  ScanLine,
  Box,
  Layers3,
  Ruler,
  MousePointer2,
  Focus,
  ArrowUpRight,
  Rotate3D,
  Info,
} from "lucide-react";

import ModelViewer from "../viewer/ModelViewer";
import "../styles/StudioPage.css";
import "../styles/DeepInspector.css";

export default function DeepInspector() {
  const [p] = useSearchParams();

  const modelUrl =
    p.get("model") ||
    "/models/household/Telescope.glb";

  const modelName = decodeURIComponent(
    modelUrl.split("?")[0].split("/").pop() || "Model"
  ).replace(/\.[^.]+$/, "");

  const format =
    modelUrl.split("?")[0].split(".").pop()?.toUpperCase();

  const features = [
    {
      icon: Box,
      title: "Mesh analysis",
      description:
        "Explore the geometry and structure of your 3D model.",
    },
    {
      icon: Ruler,
      title: "Precision measurement",
      description:
        "Inspect distances between selected points.",
    },
    {
      icon: Layers3,
      title: "Structural inspection",
      description:
        "Understand the components of your model.",
    },
    {
      icon: Rotate3D,
      title: "Spatial exploration",
      description:
        "Examine your model from different perspectives.",
    },
  ];

  return (
    <section className="mdi-page">
      <header className="mdi-header">
        <div className="mdi-heading">
          <div className="mdi-brand-icon">
            <ScanLine size={30} />
          </div>

          <div>
            <span className="mdi-eyebrow">
              MORPHIX PRECISION LAB
            </span>

            <h1>Deep 3D Inspector</h1>

            <p>
              Go beyond the surface. Discover every detail.
            </p>
          </div>
        </div>

        <div className="mdi-status">
          <span />
          Inspection workspace
        </div>
      </header>

      <div className="mdi-overview">
        <div className="mdi-overview-content">
          <span className="mdi-eyebrow">
            PRECISION VISUALIZATION
          </span>

          <h2>
            Every detail.
            <br />
            <em>Every dimension.</em>
          </h2>

          <p>
            Explore three-dimensional geometry, inspect
            structural details and understand your models
            through interactive visualization.
          </p>

          <div className="mdi-overview-tags">
            <span>
              <ScanLine size={14} />
              Geometry
            </span>

            <span>
              <Ruler size={14} />
              Measurement
            </span>

            <span>
              <Focus size={14} />
              Inspection
            </span>
          </div>
        </div>

        <div className="mdi-overview-art">
          <div className="mdi-orbit mdi-orbit-one" />
          <div className="mdi-orbit mdi-orbit-two" />
          <div className="mdi-orbit mdi-orbit-three" />

          <div className="mdi-art-core">
            <Box size={76} strokeWidth={0.65} />
          </div>

          <div className="mdi-scan-line" />

          <span className="mdi-art-label">
            SPATIAL ANALYSIS
          </span>
        </div>
      </div>

      <div className="mdi-feature-grid">
        {features.map((feature) => (
          <article
            className="mdi-feature"
            key={feature.title}
          >
            <div className="mdi-feature-icon">
              <feature.icon size={23} strokeWidth={1.5} />
            </div>

            <h3>{feature.title}</h3>
            <p>{feature.description}</p>
          </article>
        ))}
      </div>

      <div className="mdi-section-heading">
        <div>
          <span className="mdi-eyebrow">
            INTERACTIVE WORKSPACE
          </span>

          <h2>Model inspection</h2>
        </div>

        <div className="mdi-format">
          <Box size={15} />
          {format}
        </div>
      </div>

      <div className="mdi-model-bar">
        <div className="mdi-model-icon">
          <Box size={23} />
        </div>

        <div className="mdi-model-name">
          <span>ACTIVE MODEL</span>
          <strong>{modelName}</strong>
        </div>

        <div className="mdi-model-type">
          <span>FILE FORMAT</span>
          <strong>{format}</strong>
        </div>

        <div className="mdi-model-indicator">
          <Focus size={18} />
          Inspection
        </div>
      </div>

      <div className="mdi-viewer mx-studio-page">
  <ModelViewer
    modelUrl={modelUrl}
    initialModule="inspector"
  />
</div>

      <div className="mdi-guide-grid">
        <article className="mdi-guide">
          <div className="mdi-guide-icon">
            <MousePointer2 size={23} />
          </div>

          <div>
            <h3>Explore your model</h3>
            <p>
              Use the viewer controls to navigate and
              examine your model from multiple angles.
            </p>
          </div>

          <ArrowUpRight size={18} />
        </article>

        <article className="mdi-guide">
          <div className="mdi-guide-icon">
            <Ruler size={23} />
          </div>

          <div>
            <h3>Inspect dimensions</h3>
            <p>
              Use the available measurement tools to
              examine spatial relationships.
            </p>
          </div>

          <ArrowUpRight size={18} />
        </article>
      </div>

      <footer className="mdi-footer">
        <Info size={15} />
        Measurements depend on the original model's
        coordinate system and scale.
      </footer>
    </section>
  );
}