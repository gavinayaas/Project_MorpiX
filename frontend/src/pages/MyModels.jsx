import { Box, Package } from "lucide-react";

import Frame from "../components/modules/ModuleFrame";
import ProjectGallery from "../components/ProjectGallery";

import "../styles/PersonalWorkspace.css";

export default function MyModels() {
  return (
    <Frame
      title="My Models"
      description="Your personal collection of 3D creations"
    >
      <div className="mxpw-page">

        <section className="mxpw-hero">
          <div className="mxpw-hero-copy">
            <span className="mxpw-kicker">
              <Package size={15} />
              PERSONAL COLLECTION
            </span>

            <h1>
              Your imagination.
              <br />
              <em>Your collection.</em>
            </h1>

            <p>
              Explore your generated 3D models
              and continue developing your creations
              in the MorphiX workspace.
            </p>
          </div>

          <div
            className="mxpw-art"
            aria-hidden="true"
          >
            <div className="mxpw-ring ring-one" />
            <div className="mxpw-ring ring-two" />
            <div className="mxpw-ring ring-three" />
            <Box size={90} strokeWidth={0.8} />
          </div>
        </section>

        <div className="mxpw-section-title">
          <div>
            <span className="mxpw-kicker">
              ASSET LIBRARY
            </span>

            <h2>Generated models</h2>
          </div>
        </div>

        <ProjectGallery layout="grid" />

      </div>
    </Frame>
  );
}
