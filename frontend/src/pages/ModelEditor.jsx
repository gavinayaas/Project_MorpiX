import ModelViewer from "../viewer/ModelViewer";
import { useSearchParams } from "react-router-dom";
import "../styles/ModelEditor.css";

export default function ModelEditor() {
  const [params] = useSearchParams();

  return (
    <section
      className="mx-editor-page"
      aria-label="Model editor"
    >
      <ModelViewer
        modelUrl={
          params.get("model") ||
          "/models/household/Telescope.glb"
        }
      />
    </section>
  );
}